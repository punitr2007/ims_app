'use client';

import React, { useState } from 'react';
import { displayName } from '@/lib/notices/format';

interface DepartmentListProps {
  rows: { name: string; count: number }[]; // sorted, largest first
  selected: string | null;
  onSelect: (name: string | null) => void;
}

const CAP = 6;

/** Who is posting in the current view, ranked. A thin bar under each name; pressing a name filters the list. */
export function DepartmentList({ rows, selected, onSelect }: DepartmentListProps) {
  const [expanded, setExpanded] = useState(false);
  const top = rows[0]?.count || 1;
  const shown = expanded ? rows : rows.slice(0, CAP);

  if (rows.length === 0) {
    return <p className="chart-note">No department in this view.</p>;
  }

  return (
    <div>
      {shown.map((r) => (
        <button
          key={r.name}
          type="button"
          className="dept"
          aria-pressed={selected === r.name}
          onClick={() => onSelect(selected === r.name ? null : r.name)}
        >
          <span className="dept-line">
            <span className="dept-name">{displayName(r.name)}</span>
            <span className="num">{r.count.toLocaleString('en-IN')}</span>
          </span>
          <span className="dept-track" aria-hidden="true">
            <span className="dept-fill" style={{ display: 'block', width: `${(r.count / top) * 100}%` }} />
          </span>
        </button>
      ))}
      {rows.length > CAP && (
        <button type="button" className="more" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}
