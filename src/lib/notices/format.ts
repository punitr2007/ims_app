import { Notice } from './types';

const SMALL_WORDS = new Set(['and', 'of', 'the', 'for', 'in', 'on', 'to', 'at', 'by']);
const ACRONYMS = new Set([
  'CIMS', 'FICT', 'IQAC', 'NSUT', 'NSIT', 'IIF', 'UG', 'PG', 'DSW', 'NSS', 'NCC', 'CDC', 'PRO', 'IT', 'T&P',
]);

/** "COMPUTER SCIENCE AND ENGINEERING(EAST)" -> "Computer Science and Engineering (East)" */
export function displayName(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\(/g, ' (')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word, i) => {
      const bare = word.replace(/[()]/g, '');
      if (ACRONYMS.has(bare.toUpperCase())) return word.toUpperCase();
      const lower = word.toLowerCase();
      if (i > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.replace(/(^|[(\-/.])([a-z])/g, (_, p, c) => p + c.toUpperCase());
    })
    .join(' ');
}

/** "19-12-2026" -> epoch ms at local midnight, or 0 when unparseable. */
export function publishedMs(publishedDate: string): number {
  const [d, m, y] = publishedDate.split('-').map((p) => parseInt(p, 10));
  if (!d || !m || !y) return 0;
  return new Date(y, m - 1, d).getTime();
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "19-12-2026" -> "19 Dec" in the current year, "19 Dec 2025" otherwise. */
export function shortDate(publishedDate: string, withYear = false): string {
  const [d, m, y] = publishedDate.split('-').map((p) => parseInt(p, 10));
  if (!d || !m || !y) return '—';
  const sameYear = y === new Date().getFullYear();
  return `${d} ${MONTHS[m - 1]}${withYear || !sameYear ? ` ${y}` : ''}`;
}

export function dayLabel(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function clockTime(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function stampLabel(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${clockTime(iso)}`;
}

export const CATEGORIES = [
  { id: 'exam', label: 'Exams & datesheets' },
  { id: 'academic', label: 'Academics' },
  { id: 'hostel', label: 'Hostels' },
  { id: 'placement', label: 'Placements' },
  { id: 'sports', label: 'Sports & NSS' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export function inCategory(n: Notice, category: CategoryId): boolean {
  const title = n.title.toLowerCase();
  const dept = n.department.toLowerCase();
  const pub = n.publisher.toLowerCase();
  switch (category) {
    case 'hostel':
      return title.includes('hostel') || dept.includes('hostel') || pub.includes('hostel');
    case 'exam':
      return (
        title.includes('exam') ||
        title.includes('date sheet') ||
        title.includes('datesheet') ||
        title.includes('mid sem') ||
        title.includes('end sem') ||
        dept.includes('exam')
      );
    case 'academic':
      return (
        title.includes('academic') ||
        title.includes('mentor') ||
        title.includes('syllabus') ||
        title.includes('course') ||
        dept.includes('academic')
      );
    case 'placement':
      return (
        title.includes('placement') ||
        title.includes('intern') ||
        title.includes('training') ||
        title.includes('t&p') ||
        dept.includes('placement')
      );
    case 'sports':
      return title.includes('sports') || title.includes('nss') || title.includes('ncc');
  }
}

/** Same-origin proxy for IMS PDFs (they need the portal referer); other links pass through. */
export function documentUrl(n: Notice): string | null {
  if (!n.attachmentUrl) return null;
  return n.attachmentUrl.includes('imsnsit.org')
    ? `/api/document?url=${encodeURIComponent(n.attachmentUrl)}`
    : n.attachmentUrl;
}

export function shareUrl(n: Notice): string | null {
  const url = documentUrl(n);
  if (!url) return null;
  return url.startsWith('/') && typeof window !== 'undefined' ? window.location.origin + url : url;
}

export function pdfFilename(title: string): string {
  const clean = title.replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/\s+/g, '_');
  return (clean.slice(0, 60) || 'nsut_circular') + '.pdf';
}
