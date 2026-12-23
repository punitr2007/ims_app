'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, ExternalLink, Maximize2, Minimize2, Share2, X } from 'lucide-react';
import clsx from 'clsx';
import { Notice } from '@/lib/notices/types';
import { clockTime, displayName, documentUrl, pdfFilename, shareUrl, shortDate } from '@/lib/notices/format';

interface NoticeModalProps {
  notice: Notice | null;
  onClose: () => void;
}

export function NoticeModal({ notice, onClose }: NoticeModalProps) {
  const [copied, setCopied] = useState(false);
  const [full, setFull] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!notice) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (full) setFull(false);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [notice, full, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [notice]);

  if (!notice) return null;

  const doc = documentUrl(notice);
  const isPdf = Boolean(doc) && !notice.isExternalLink;
  const filename = pdfFilename(notice.title);
  const time = clockTime(notice.scrapedAt);

  const share = async () => {
    const url = shareUrl(notice);
    if (!url) return;
    if (navigator.share && window.matchMedia('(max-width: 760px)').matches) {
      try {
        await navigator.share({ title: notice.title, url });
        return;
      } catch {
        // dismissed: fall back to copying
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className={clsx('overlay', full && 'full')} onClick={onClose}>
      <div
        className={clsx('viewer', full && 'full')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="viewer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="viewer-head">
          <div className="min-w-0">
            <h2 id="viewer-title">{notice.title}</h2>
            <p className="viewer-meta">
              {notice.department && <span>{displayName(notice.department)}</span>}
              {notice.publisher && <span>{displayName(notice.publisher)}</span>}
              <span className="num">Posted {shortDate(notice.publishedDate, true)}</span>
              {time && <span className="num">arrived {time}</span>}
            </p>
          </div>
          <div className="viewer-actions">
            {doc && (
              <>
                <button type="button" className="btn btn-outline hide-phone" onClick={share}>
                  {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
                  {copied ? 'Link copied' : 'Copy link'}
                </button>
                <a className="btn btn-outline hide-phone" href={doc} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden="true" />
                  New tab
                </a>
                {isPdf && (
                  <a className="btn btn-primary hide-phone" href={doc} download={filename}>
                    <Download aria-hidden="true" />
                    Download
                  </a>
                )}
              </>
            )}
            <button
              type="button"
              className="icon-btn lg hide-phone"
              onClick={() => setFull((v) => !v)}
              aria-label={full ? 'Exit full screen' : 'Full screen'}
              title={full ? 'Exit full screen (Esc)' : 'Full screen'}
            >
              {full ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button ref={closeRef} type="button" className="icon-btn lg" onClick={onClose} aria-label="Close" title="Close (Esc)">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="viewer-body">
          {doc ? (
            <iframe src={doc} title={notice.title} />
          ) : (
            <div className="viewer-text">
              <p>This circular was posted on IMS as a title only, with no document attached.</p>
            </div>
          )}
        </div>

        {doc && (
          <div className="viewer-phone-actions">
            {isPdf ? (
              <a className="btn btn-primary" href={doc} download={filename}>
                <Download aria-hidden="true" />
                Download
              </a>
            ) : (
              <a className="btn btn-primary" href={doc} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                Open link
              </a>
            )}
            <button type="button" className="btn btn-outline" onClick={share}>
              {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
