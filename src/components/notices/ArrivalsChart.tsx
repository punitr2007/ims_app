'use client';

import React from 'react';
import { dayLabel } from '@/lib/notices/format';

export interface DayCount {
  ms: number;
  count: number;
}

interface ArrivalsChartProps {
  days: DayCount[]; // oldest first, one entry per calendar day
  selectedMs: number | null;
  onSelect: (ms: number | null) => void;
}

const W = 276;
const H = 132;
const LEFT = 22; // y tick lane
const TOP = 6;
const BOTTOM = 20; // x label lane

/** Circulars posted per day: grey columns, the latest day (or the picked one) in the accent. Click a day to filter. */
export function ArrivalsChart({ days, selectedMs, onSelect }: ArrivalsChartProps) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const step = max <= 4 ? 1 : max <= 10 ? 5 : max <= 20 ? 10 : 20;
  const top = Math.ceil((max + 0.5) / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const plotW = W - LEFT;
  const plotH = H - TOP - BOTTOM;
  const slot = plotW / days.length;
  const barW = Math.max(2, slot - 2);
  const y = (v: number) => TOP + plotH - (v / top) * plotH;
  const latest = days[days.length - 1]?.ms;
  const labelEvery = Math.ceil(days.length / 4);

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Circulars posted per day">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={W} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#444' : '#222'} strokeWidth={1} />
            <text className="tick num" x={0} y={y(t) + 4}>
              {t}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = LEFT + i * slot + (slot - barW) / 2;
          const on = selectedMs === null ? d.ms === latest : d.ms === selectedMs;
          const h = (d.count / top) * plotH;
          return (
            <g key={d.ms}>
              <rect
                className="bar"
                x={LEFT + i * slot}
                y={TOP}
                width={slot}
                height={plotH}
                fill="transparent"
                onClick={() => d.count > 0 && onSelect(selectedMs === d.ms ? null : d.ms)}
              >
                <title>{`${dayLabel(d.ms)}: ${d.count} circular${d.count === 1 ? '' : 's'}`}</title>
              </rect>
              {d.count > 0 && (
                <rect
                  x={x}
                  y={y(d.count)}
                  width={barW}
                  height={h}
                  rx={1.5}
                  fill={on ? 'var(--accent)' : 'var(--bar)'}
                  pointerEvents="none"
                />
              )}
              {(days.length - 1 - i) % labelEvery === 0 && (
                <text
                  className="tick num"
                  x={LEFT + i * slot + slot / 2}
                  y={H - 4}
                  textAnchor={i === days.length - 1 ? 'end' : i < labelEvery ? 'start' : 'middle'}
                >
                  {dayLabel(d.ms)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
