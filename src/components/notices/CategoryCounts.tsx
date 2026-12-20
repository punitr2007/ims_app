'use client';

import React from 'react';
import { CATEGORIES, CategoryId } from '@/lib/notices/format';

interface CategoryCountsProps {
  counts: Record<CategoryId, number>;
  selected: CategoryId | null;
  onSelect: (id: CategoryId | null) => void;
}

/** The type filter: each card counts its category in the current view; pressing one narrows the list. */
export function CategoryCounts({ counts, selected, onSelect }: CategoryCountsProps) {
  return (
    <div className="counts" role="group" aria-label="Filter by category">
      {CATEGORIES.map((c) => {
        const on = selected === c.id;
        return (
          <button
            key={c.id}
            type="button"
            className="count"
            aria-pressed={on}
            onClick={() => onSelect(on ? null : c.id)}
          >
            <span className="label">{c.label}</span>
            <span className="value num">{counts[c.id].toLocaleString('en-IN')}</span>
          </button>
        );
      })}
    </div>
  );
}
