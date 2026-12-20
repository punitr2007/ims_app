'use client';

import React, { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchFieldProps {
  query: string;
  onQueryChange: (q: string) => void;
  /** Only one instance should own the "/" and Ctrl/Cmd+K shortcut. */
  shortcut?: boolean;
  id?: string;
}

export function SearchField({ query, onQueryChange, shortcut = false, id }: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = document.activeElement instanceof HTMLInputElement;
      if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key === 'k')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);

  return (
    <div className="search" role="search">
      <Search className="lead" aria-hidden="true" />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search circulars, datesheets, departments"
        aria-label="Search circulars"
        autoComplete="off"
        enterKeyHint="search"
      />
      <span className="trail">
        {query ? (
          <button type="button" className="icon-btn" onClick={() => onQueryChange('')} aria-label="Clear search">
            <X className="w-4 h-4" />
          </button>
        ) : (
          shortcut && <kbd className="kbd">/</kbd>
        )}
      </span>
    </div>
  );
}
