'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, RefreshCw, X } from 'lucide-react';
import { Notice } from '@/lib/notices/types';
import { createNoticeIndex } from '@/lib/search/fuse_indexer';
import {
  CATEGORIES,
  CategoryId,
  clockTime,
  dayLabel,
  displayName,
  inCategory,
  publishedMs,
  stampLabel,
} from '@/lib/notices/format';
import { BrandMark } from '@/components/brand/BrandMark';
import { SearchField } from '@/components/notices/SearchField';
import { CategoryCounts } from '@/components/notices/CategoryCounts';
import { NoticeList } from '@/components/notices/NoticeList';
import { ArrivalsChart, DayCount } from '@/components/notices/ArrivalsChart';
import { DepartmentList } from '@/components/notices/DepartmentList';
import { NoticeModal } from '@/components/notices/NoticeModal';

type SortOption = 'latest_time' | 'date_desc' | 'date_asc' | 'title_asc';

const PAGE_SIZE = 40;
const DAY_MS = 86_400_000;
const WINDOW_DAYS = 30;
const LIVE_KEY = 'ims_live_synced_notices_v1';
const VISIT_KEY = 'ims_last_visit_v1';
const BASELINE_KEY = 'ims_visit_baseline_v1';

type SyncState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'done'; added: number; at: number }
  | { status: 'error' };

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function scrapedMs(n: Notice): number {
  const t = n.scrapedAt ? Date.parse(n.scrapedAt) : NaN;
  return isNaN(t) ? 0 : t;
}

function plural(n: number, word: string) {
  return `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`;
}

export default function CircularsPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [year, setYear] = useState('all');
  const [sort, setSort] = useState<SortOption>('latest_time');
  const [onlyDocs, setOnlyDocs] = useState(false);
  const [department, setDepartment] = useState<string | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Notice | null>(null);
  const [sync, setSync] = useState<SyncState>({ status: 'idle' });
  const [liveIds, setLiveIds] = useState<Set<string>>(new Set());
  const [lastVisit, setLastVisit] = useState<number | null>(null);

  // Load: recent slice first for a fast paint, then the full archive in the background.
  useEffect(() => {
    let localLive: Notice[] = [];
    try {
      localLive = JSON.parse(localStorage.getItem(LIVE_KEY) || '[]');
      if (localLive.length) setLiveIds(new Set(localLive.map((n) => n.id)));
    } catch {
      localLive = [];
    }

    // "New" is relative to the previous visit; reloads within one tab keep the same baseline.
    try {
      const baseline = sessionStorage.getItem(BASELINE_KEY) ?? localStorage.getItem(VISIT_KEY);
      if (baseline) {
        sessionStorage.setItem(BASELINE_KEY, baseline);
        setLastVisit(Number(baseline));
      }
      localStorage.setItem(VISIT_KEY, String(Date.now()));
    } catch {
      // storage unavailable: no "new" markers
    }

    const merge = (list: Notice[]) => {
      const seen = new Set(localLive.map((n) => n.id));
      return [...localLive, ...list.filter((n) => !seen.has(n.id))];
    };

    (async () => {
      try {
        const res = await fetch('/data/notices-recent.json');
        if (res.ok) setNotices(merge(await res.json()));
      } catch (err) {
        console.error('Failed to load recent notices', err);
      } finally {
        setLoading(false);
      }
      try {
        const res = await fetch('/data/notices.json');
        if (res.ok) setNotices(merge(await res.json()));
      } catch (err) {
        console.warn('Full archive load failed', err);
      }
    })();
  }, []);

  const checkIms = useCallback(async () => {
    if (sync.status === 'checking') return;
    setSync({ status: 'checking' });
    try {
      const res = await fetch('/api/notices/live');
      const data = await res.json();
      if (!data.success || !Array.isArray(data.notices)) throw new Error(data.error || 'bad response');
      const live: Notice[] = data.notices;
      let added = 0;
      setNotices((current) => {
        const ids = new Set(current.map((n) => n.id));
        const keys = new Set(current.map((n) => `${n.publishedDate}|${n.title.toLowerCase().trim()}`));
        const fresh = live.filter(
          (n) => !ids.has(n.id) && !keys.has(`${n.publishedDate}|${n.title.toLowerCase().trim()}`)
        );
        added = fresh.length;
        if (!fresh.length) return current;
        const freshIds = new Set(fresh.map((n) => n.id));
        setLiveIds((prev) => new Set([...prev, ...freshIds]));
        try {
          const prev: Notice[] = JSON.parse(localStorage.getItem(LIVE_KEY) || '[]');
          localStorage.setItem(
            LIVE_KEY,
            JSON.stringify([...fresh, ...prev.filter((p) => !freshIds.has(p.id))].slice(0, 100))
          );
        } catch {
          // ignore
        }
        return [...fresh, ...current];
      });
      setSync({ status: 'done', added, at: Date.now() });
    } catch {
      setSync({ status: 'error' });
    }
  }, [sync.status]);

  const fuse = useMemo(() => createNoticeIndex(notices), [notices]);
  const searching = query.trim().length >= 2;

  const years = useMemo(() => {
    const s = new Set<string>();
    for (const n of notices) {
      const y = n.publishedDate.split('-')[2];
      if (y && y !== '0000') s.add(y);
    }
    return [...s].sort((a, b) => Number(b) - Number(a));
  }, [notices]);

  // Search, year and documents-only scope everything below; category, department and day narrow it further.
  const scoped = useMemo(() => {
    let r = searching ? fuse.search(query.trim()).map((x) => x.item) : notices;
    if (year !== 'all') r = r.filter((n) => n.publishedDate.endsWith(`-${year}`));
    if (onlyDocs) r = r.filter((n) => Boolean(n.attachmentUrl));
    return r;
  }, [notices, fuse, query, searching, year, onlyDocs]);

  const byCat = (n: Notice) => !category || inCategory(n, category);
  const byDept = (n: Notice) => !department || n.department === department;
  const byDay = (n: Notice) => day === null || publishedMs(n.publishedDate) === day;

  const categoryCounts = useMemo(() => {
    const base = scoped.filter((n) => byDept(n) && byDay(n));
    return Object.fromEntries(
      CATEGORIES.map((c) => [c.id, base.filter((n) => inCategory(n, c.id)).length])
    ) as Record<CategoryId, number>;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, department, day]);

  const departments = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of scoped) {
      if (!n.department || !byCat(n) || !byDay(n)) continue;
      counts.set(n.department, (counts.get(n.department) || 0) + 1);
    }
    return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, category, day]);

  const arrivals = useMemo<DayCount[]>(() => {
    const today = startOfToday();
    const first = today - (WINDOW_DAYS - 1) * DAY_MS;
    const counts = new Map<number, number>();
    for (const n of scoped) {
      if (!byCat(n) || !byDept(n)) continue;
      const ms = publishedMs(n.publishedDate);
      if (ms >= first && ms <= today) counts.set(ms, (counts.get(ms) || 0) + 1);
    }
    return Array.from({ length: WINDOW_DAYS }, (_, i) => {
      const d = new Date(first);
      d.setDate(d.getDate() + i); // calendar days, safe across DST
      const ms = d.getTime();
      return { ms, count: counts.get(ms) || 0 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, category, department]);

  const filtered = useMemo(() => {
    const r = scoped.filter((n) => byCat(n) && byDept(n) && byDay(n));
    if (searching) return r; // relevance order
    const cmp: Record<SortOption, (a: Notice, b: Notice) => number> = {
      latest_time: (a, b) =>
        scrapedMs(b) - scrapedMs(a) || publishedMs(b.publishedDate) - publishedMs(a.publishedDate),
      date_desc: (a, b) => publishedMs(b.publishedDate) - publishedMs(a.publishedDate),
      date_asc: (a, b) => publishedMs(a.publishedDate) - publishedMs(b.publishedDate),
      title_asc: (a, b) => a.title.localeCompare(b.title),
    };
    return [...r].sort(cmp[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, category, department, day, sort, searching]);

  useEffect(() => setPage(1), [query, category, year, onlyDocs, department, day, sort]);

  const visible = filtered.slice(0, page * PAGE_SIZE);

  const isNew = useCallback(
    (n: Notice) => liveIds.has(n.id) || (lastVisit !== null && scrapedMs(n) > lastVisit),
    [liveIds, lastVisit]
  );

  // The finding: what arrived since the last visit, and how busy the board was on its latest day.
  const summary = useMemo(() => {
    if (!notices.length) return null;
    let latestDay = 0;
    let newest = 0;
    let fresh = 0;
    for (const n of notices) {
      latestDay = Math.max(latestDay, publishedMs(n.publishedDate));
      newest = Math.max(newest, scrapedMs(n));
      if (isNew(n)) fresh++;
    }
    const onLatest = notices.filter((n) => publishedMs(n.publishedDate) === latestDay).length;
    const windowStart = startOfToday() - (WINDOW_DAYS - 1) * DAY_MS;
    const inWindow = notices.filter((n) => publishedMs(n.publishedDate) >= windowStart).length;
    const when = latestDay === startOfToday() ? 'today' : `on ${dayLabel(latestDay)}`;
    return { latestDay, onLatest, when, fresh, newest, inWindow };
  }, [notices, isNew]);

  const windowTotal = arrivals.reduce((s, d) => s + d.count, 0);
  const busiest = arrivals.reduce((b, d) => (d.count > b.count ? d : b), { ms: 0, count: 0 });

  const closeViewer = useCallback(() => setOpen(null), []);

  const clearAll = () => {
    setQuery('');
    setCategory(null);
    setYear('all');
    setOnlyDocs(false);
    setDepartment(null);
    setDay(null);
  };

  const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label;
  const narrowed = Boolean(category || department || day !== null || searching || year !== 'all' || onlyDocs);

  let stamp: React.ReactNode = null;
  if (sync.status === 'checking') stamp = 'Checking IMS…';
  else if (sync.status === 'error')
    stamp = <span className="stamp error">Couldn&apos;t reach IMS. Showing the archive as of {stampLabel(new Date(summary?.newest || 0).toISOString())}.</span>;
  else if (sync.status === 'done')
    stamp =
      sync.added > 0
        ? `${plural(sync.added, 'new circular')} from IMS at ${clockTime(new Date(sync.at).toISOString())}`
        : `Matches IMS as of ${clockTime(new Date(sync.at).toISOString())}`;
  else if (summary?.newest) stamp = `Archive updated ${stampLabel(new Date(summary.newest).toISOString())}`;

  return (
    <>
      <header className="topbar">
        <div className="column topbar-inner">
          <a href="/" className="wordmark" aria-label="NSUT Circulars, home">
            <BrandMark size={24} />
            <span>
              NSUT Circulars <span className="wordmark-sub">· unofficial</span>
            </span>
          </a>
          <SearchField query={query} onQueryChange={setQuery} shortcut />
          <a className="toplink" href="https://www.imsnsit.org/imsnsit/notifications.php" target="_blank" rel="noopener noreferrer">
            <span>IMS<span className="long"> notice board</span></span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </header>

      <main className="column">
        <div className="phone-search">
          <SearchField query={query} onQueryChange={setQuery} />
        </div>

        <div className="titlerow">
          <div>
            <h1>Circulars</h1>
            <p className="finding">
              {!summary ? (
                'Loading the notice board…'
              ) : summary.fresh > 0 && lastVisit ? (
                <>
                  <strong className="num">{summary.fresh.toLocaleString('en-IN')} new</strong> since your last visit on{' '}
                  {stampLabel(new Date(lastVisit).toISOString())} · {summary.onLatest} posted {summary.when}
                </>
              ) : (
                <>
                  <strong className="num">
                    {plural(summary.onLatest, 'circular')} posted {summary.when}
                  </strong>{' '}
                  · {summary.inWindow.toLocaleString('en-IN')} in the last {WINDOW_DAYS} days
                </>
              )}
            </p>
          </div>
          <div className="titlerow-actions">
            <span className="stamp num" role="status">
              {stamp}
            </span>
            <button type="button" className="btn btn-primary" onClick={checkIms} disabled={sync.status === 'checking'}>
              {sync.status === 'checking' ? (
                <RefreshCw className="animate-spin" aria-hidden="true" />
              ) : sync.status === 'done' ? (
                <Check aria-hidden="true" />
              ) : (
                <RefreshCw aria-hidden="true" />
              )}
              Check IMS now
            </button>
          </div>
        </div>

        <CategoryCounts counts={categoryCounts} selected={category} onSelect={setCategory} />

        <div className="body-grid">
          <section className="card" aria-labelledby="list-heading">
            <div className="list-head">
              <div className="list-total">
                <h2 id="list-heading" className="num">
                  {loading ? 'Circulars' : plural(filtered.length, 'circular')}
                </h2>
                {searching && (
                  <span className="chip">
                    <span>“{query.trim()}”</span>
                    <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                      <X aria-hidden="true" />
                    </button>
                  </span>
                )}
                {categoryLabel && (
                  <span className="chip">
                    <span>{categoryLabel}</span>
                    <button type="button" onClick={() => setCategory(null)} aria-label={`Remove ${categoryLabel}`}>
                      <X aria-hidden="true" />
                    </button>
                  </span>
                )}
                {department && (
                  <span className="chip">
                    <span>{displayName(department)}</span>
                    <button type="button" onClick={() => setDepartment(null)} aria-label="Remove department filter">
                      <X aria-hidden="true" />
                    </button>
                  </span>
                )}
                {day !== null && (
                  <span className="chip num">
                    <span>Posted {dayLabel(day)}</span>
                    <button type="button" onClick={() => setDay(null)} aria-label="Remove day filter">
                      <X aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>
              <div className="controls">
                <select className="select" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year">
                  <option value="all">All years</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  value={searching ? 'relevance' : sort}
                  onChange={(e) => setSort(e.target.value as SortOption)}
                  disabled={searching}
                  aria-label="Sort"
                >
                  {searching && <option value="relevance">Best match</option>}
                  <option value="latest_time">Newest arrivals</option>
                  <option value="date_desc">Posted, newest first</option>
                  <option value="date_asc">Posted, oldest first</option>
                  <option value="title_asc">Title, A to Z</option>
                </select>
                <button type="button" className="toggle" aria-pressed={onlyDocs} onClick={() => setOnlyDocs((v) => !v)}>
                  <span className="box">{onlyDocs && <Check className="w-3 h-3" strokeWidth={3} />}</span>
                  With document
                </button>
              </div>
            </div>

            {!loading && filtered.length === 0 ? (
              <div className="empty">
                <p>
                  {searching ? (
                    <>
                      Nothing matches <strong>“{query.trim()}”</strong>
                      {narrowed ? ' with these filters' : ''}.
                    </>
                  ) : (
                    'No circulars match these filters.'
                  )}{' '}
                  If it was posted in the last few minutes, IMS may have it before this archive does.
                </p>
                <div className="actions">
                  <button type="button" className="btn btn-primary" onClick={checkIms} disabled={sync.status === 'checking'}>
                    <RefreshCw className={sync.status === 'checking' ? 'animate-spin' : ''} aria-hidden="true" />
                    Check IMS now
                  </button>
                  {narrowed && (
                    <button type="button" className="btn btn-outline" onClick={clearAll}>
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <NoticeList notices={visible} loading={loading} isNew={isNew} onOpen={setOpen} />
            )}

            {!loading && filtered.length > 0 && (
              <div className="list-foot">
                <span className="num">
                  Showing {visible.length.toLocaleString('en-IN')} of {filtered.length.toLocaleString('en-IN')}
                </span>
                {visible.length < filtered.length && (
                  <button type="button" className="btn btn-outline" onClick={() => setPage((p) => p + 1)}>
                    Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more
                  </button>
                )}
              </div>
            )}
          </section>

          <aside className="rail" aria-label="Posting activity">
            <section className="card">
              <div className="card-head">
                <h2>Posted per day</h2>
                <span className="aside">last {WINDOW_DAYS} days</span>
              </div>
              <div className="card-body">
                <ArrivalsChart days={arrivals} selectedMs={day} onSelect={setDay} />
                <p className="chart-note num">
                  {windowTotal === 0 ? (
                    'Nothing posted in this view in the last 30 days.'
                  ) : (
                    <>
                      <strong>{windowTotal.toLocaleString('en-IN')}</strong> in {WINDOW_DAYS} days · busiest{' '}
                      {dayLabel(busiest.ms)} with {busiest.count}. Pick a day to see only its circulars.
                    </>
                  )}
                </p>
              </div>
            </section>
            <section className="card">
              <div className="card-head">
                <h2>Departments</h2>
                <span className="aside">in this view</span>
              </div>
              <div className="card-body">
                <DepartmentList rows={departments} selected={department} onSelect={setDepartment} />
              </div>
            </section>
          </aside>
        </div>
      </main>

      <NoticeModal notice={open} onClose={closeViewer} />
    </>
  );
}
