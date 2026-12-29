'use client';

/**
 * HistogramChart — pure-SVG result distribution for a list of solves.
 *
 * DNF excluded. Integer scores use inclusive bucket boundaries.
 * Auto-buckets the range [min,max] into `bucketCount` equal-width buckets.
 */

import { useMemo } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { chartValue, useChartLabel } from './chart-values';
import { buildTimerHistogramBuckets } from '@cuberoot/shared/timer/stats';
import './charts.css';
import { useWorkspaceText } from '../localization';

interface HistogramChartProps {
  solves: Solve[];
  isZh: boolean;
  /** Width × height in px. Default 320 × 140. */
  width?: number;
  height?: number;
  /** Number of buckets. Default 12. */
  bucketCount?: number;
  className?: string;
}

// Avoid fractional score boundaries and the time histogram's 100 ms
// padding when all attempts have the same number of moves or points.
function scoreBuckets(values: number[], count: number, unit: number) {
  if (!values.length || count < 1) return [];
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const span = max - min + unit;
  const width = Math.ceil(span / unit / count) * unit;
  const buckets = Array.from({ length: Math.ceil(span / width) }, (_, i) => ({
    lo: min + i * width, hi: Math.min(max, min + (i + 1) * width - unit), count: 0,
  }));
  for (const value of values) buckets[Math.floor((value - min) / width)].count++;
  return buckets;
}

export default function HistogramChart({
  solves,
  width = 320,
  height = 140,
  bucketCount = 12,
  className,
}: HistogramChartProps) {
  const tr = useWorkspaceText();
  const event = solves[0]?.event ?? '333';
  const label = useChartLabel(event);
  const unit = event === '333fm' ? 1000 : event === '333mbld' ? 1 : 0;
  const { buckets, peakCount, minT, maxT, finiteCount } = useMemo(() => {
    const times: number[] = [];
    for (const s of solves) {
      const e = chartValue(s);
      if (Number.isFinite(e)) times.push(e);
    }
    const bs = unit ? scoreBuckets(times, bucketCount, unit) : buildTimerHistogramBuckets(times, bucketCount);
    let peak = 0;
    for (const b of bs) if (b.count > peak) peak = b.count;
    return {
      buckets: bs,
      peakCount: peak,
      minT: bs.length > 0 ? bs[0].lo : 0,
      maxT: bs.length > 0 ? bs[bs.length - 1].hi : 0,
      finiteCount: times.length,
    };
  }, [solves, bucketCount, unit]);

  // Empty state — collapse to a tiny one-line hint instead of a full chart frame.
  if (finiteCount < 5 || !buckets.length) {
    return (
      <div className={`chart-empty-hint ${className ?? ''}`.trim()}>
        {tr({ zh: '至少 5 次成绩才显示分布', en: 'Need 5+ solves to chart distribution'
        })}
      </div>
    );
  }

  // Layout
  const padL = 6;
  const padR = 6;
  const padT = 14;
  const padB = 18;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const barW = innerW / buckets.length;
  const minBarH = 2; // visual presence for non-zero buckets
  const emptyH = 1;  // tiny baseline mark for empty buckets

  const peak = Math.max(peakCount, 1);
  const midT = unit ? minT + Math.round((maxT - minT) / (2 * unit)) * unit : (minT + maxT) / 2;

  return (
    <svg
      className={`tc-chart tc-hist ${className ?? ''}`.trim()}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={tr({ zh: '成绩分布直方图', en: 'Result histogram'
    })}
    >
      {/* Bars */}
      {buckets.map((b, i) => {
        const x = padL + i * barW;
        let h: number;
        let cls: string;
        if (b.count === 0) {
          h = emptyH;
          cls = 'bar-empty';
        } else {
          const ratio = b.count / peak;
          h = Math.max(minBarH, ratio * innerH);
          cls = 'bar';
        }
        const y = padT + innerH - h;
        return (
          <rect
            key={i}
            className={cls}
            x={x + Math.min(2, barW * 0.12)}
            y={y}
            width={Math.max(1, barW - Math.min(4, barW * 0.24))}
            height={h}
            rx={Math.min(4, barW / 4)}
          >
            <title>
              {b.lo === b.hi ? `${label(b.lo)}: ${b.count}` : `${label(b.lo)} – ${label(b.hi)}: ${b.count}`}
            </title>
          </rect>
        );
      })}

      {/* Peak count label */}
      {peakCount > 0 && (
        <text
          className="peak-label"
          x={width - padR}
          y={padT - 2}
          textAnchor="end"
        >
          {tr({ zh: `最多 ${peakCount} 把`, en: `Peak ${peakCount}` })}
        </text>
      )}

      {/* Bottom axis */}
      <line
        className="axis-line"
        x1={padL}
        y1={padT + innerH + 0.5}
        x2={padL + innerW}
        y2={padT + innerH + 0.5}
      />
      <text
        className="axis-tick"
        x={padL}
        y={height - 4}
        textAnchor="start"
      >
        {minT !== maxT && label(minT)}
      </text>
      <text
        className="axis-tick"
        x={padL + innerW / 2}
        y={height - 4}
        textAnchor="middle"
      >
        {(minT === maxT || (midT !== minT && midT !== maxT)) && label(midT)}
      </text>
      <text
        className="axis-tick"
        x={padL + innerW}
        y={height - 4}
        textAnchor="end"
      >
        {minT !== maxT && label(maxT)}
      </text>
    </svg>
  );
}
