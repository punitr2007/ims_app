'use client';

import React from 'react';
import { FileText, Link2, AlignLeft } from 'lucide-react';
import { Notice } from '@/lib/notices/types';
import { clockTime, displayName, shortDate } from '@/lib/notices/format';

interface NoticeListProps {
  notices: Notice[]; // the visible page
  loading: boolean;
  isNew: (n: Notice) => boolean;
  onOpen: (n: Notice) => void;
}

function Kind({ n }: { n: Notice }) {
  if (!n.attachmentUrl) {
    return (
      <span className="row-kind">
        <AlignLeft aria-hidden="true" />
        Text
      </span>
    );
  }
  return n.isExternalLink ? (
    <span className="row-kind">
      <Link2 aria-hidden="true" />
      Link
    </span>
  ) : (
    <span className="row-kind">
      <FileText aria-hidden="true" />
      PDF
    </span>
  );
}

export function NoticeList({ notices, loading, isNew, onOpen }: NoticeListProps) {
  if (loading) {
    return (
      <ul className="rows" aria-busy="true" aria-label="Loading circulars">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i}>
            <div className="row" style={{ cursor: 'default' }}>
              <span />
              <span>
                <span className="skeleton" style={{ height: 14, width: `${60 + ((i * 37) % 35)}%` }} />
                <span className="skeleton" style={{ height: 12, width: '38%', marginTop: 9 }} />
              </span>
              <span className="skeleton" style={{ height: 14, width: 52, justifySelf: 'end' }} />
              <span />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="rows">
      {notices.map((n) => {
        const fresh = isNew(n);
        const time = clockTime(n.scrapedAt);
        const meta = [displayName(n.department), displayName(n.publisher)].filter(Boolean).join(' · ');
        return (
          <li key={n.id}>
            <button type="button" className="row" onClick={() => onOpen(n)}>
              <span aria-hidden="true">{fresh && <span className="dot" title="New since your last visit" />}</span>
              <span className="min-w-0">
                <span className="row-title">
                  {fresh && <span className="sr-only">New: </span>}
                  {n.title}
                </span>
                <span className="row-meta">
                  <span className="m-date num">
                    {shortDate(n.publishedDate)}
                    {meta ? ' · ' : ''}
                  </span>
                  {meta}
                </span>
              </span>
              <span className="row-date num">
                {shortDate(n.publishedDate)}
                <small>{time ? `arrived ${time}` : '—'}</small>
              </span>
              <Kind n={n} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
