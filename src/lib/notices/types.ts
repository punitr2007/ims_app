export interface Notice {
  id: string; // Synthetic 16-char SHA-256 hash
  title: string;
  publishedDate: string;
  publisher: string;
  department: string;
  attachmentUrl: string | null;
  isExternalLink: boolean;
  isNew?: boolean;
  scrapedAt: string;
}
