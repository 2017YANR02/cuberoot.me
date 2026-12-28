'use client';

/**
 * TrendChart — pure-SVG line chart of single + aoN curves over solve index.
 *
 * X = solve index (1-based). Y = time, moves or points.
 * DNF singles produce gaps in the line; DNF avgs (Infinity) are skipped too.
 * aoN values are precomputed once outside JSX so 5000+ solves render fine.
 */

import { memo, useMemo } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { chartValue, chartRange, tickMargin, useChartLabel } from './chart-values';
import { averageOfN } from '@cuberoot/shared/timer';
import './charts.css';
import { useWorkspaceText } from '../localization';

type CurveKind = 'single' | 'ao5' | 'ao12' | 'ao100';

const DEFAULT_CURVES: CurveKind[] = ['single', 'ao5', 'ao12'];

const POINT_CURVES: CurveKind[] = ['single'];

interface TrendChartProps {
  solves: Solve[];
  isZh: boolean;
  width?: number;
  height?: number;
  /** Which curves to show. Default ['single', 'ao5', 'ao12']. */
  curves?: CurveKind[];
  className?: string;
}

const CURVE_LABEL: Record<CurveKind, string> = {
  single: 'single',
  ao5: 'Ao5',
  ao12: 'Ao12',
  ao100: 'Ao100',
};

const CURVE_LABEL_ZH: Record<CurveKind, string> = {
  single: '单次',
  ao5: 'Ao5',
  ao12: 'Ao12',
  ao100: 'Ao100',
};
const CURVE_N: Record<CurveKind, number> = {
  single: 1,
  ao5: 5,
  ao12: 12,
  ao100: 100,
};

/** Pre-compute one series of points: index → finite value or null. */
function buildSeries(solves: Solve[], kind: CurveKind): Array<number | null> {
  const out: Array<number | null> = new Array(solves.length).fill(null);
  if (kind === 'single') {
    for (let i = 0; i < solves.length; i++) {
      const e = chartValue(solves[i]);
      out[i] = Number.isFinite(e) ? e : null;
    }
    return out;
  }
  const n = CURVE_N[kind];
  // Pass only the last-n window into averageOfN (it slices internally too,
  // but a smaller input keeps allocations bounded for 5000+ solves).
  for (let i = n - 1; i < solves.length; i++) {
    const window = solves.slice(i - n + 1, i + 1);
    const v = averageOfN(window, n);
    out[i] = v !== null && Number.isFinite(v) ? v : null;
  }
  return out;
}

/** Build an SVG `d` string for a series, breaking on null gaps. */
function seriesToPath(
  series: Array<number | null>,
  xAt: (i: number) => number,
  yAt: (v: number) => number,
): string {
  const parts: string[] = [];
  let pen = false;
  for (let i = 0; i < series.length; i++) {
    const v = series[i];
    if (v === null) {
      pen = false;
      continue;
    }
    const x = xAt(i);
    const y = yAt(v);
    parts.push(`${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
    pen = true;
  }
  return parts.join(' ');
}

function TrendChart({
  solves,
  width = 320,
  height = 140,
  curves: selected = DEFAULT_CURVES,
  className,
}: TrendChartProps) {
  const tr = useWorkspaceText();
  const event = solves[0]?.event ?? '333';
  const label = useChartLabel(event);
  const curves = event === '333mbld' ? POINT_CURVES : selected;
  const { seriesMap, yMin, yMax, hasAny } = useMemo(() => {
    const map = new Map<CurveKind, Array<number | null>>();
    let lo = Infinity;
    let hi = -Infinity;
    let any = false;
    for (const k of curves) {
      const s = buildSeries(solves, k);
      map.set(k, s);
      for (const v of s) {
        if (v === null) continue;
        any = true;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    return { seriesMap: map, yMin: lo, yMax: hi, hasAny: any };
  }, [solves, curves]);

  // Empty state — collapse to a tiny one-line hint instead of a full chart frame.
  if (solves.length < 5 || !hasAny) {
    return (
      <div className={`chart-empty-hint ${className ?? ''}`.trim()}>
        {tr({ zh: '至少 5 次成绩才显示趋势', en: 'Need 5+ solves to chart trend'
        })}
      </div>
    );
  }

  // Layout
  const [lo, hi] = chartRange(yMin, yMax, event, 0.06);
  const yMid = (lo + hi) / 2;
  const padL = tickMargin(label(hi), label(yMid), label(lo));
  const padR = 8;
  const padT = 18;
  const padB = 16;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const n = solves.length;
  const xAt = (i: number) =>
    n <= 1 ? padL + innerW / 2 : padL + (i / (n - 1)) * innerW;
  const yAt = (v: number) => padT + innerH - ((v - lo) / (hi - lo)) * innerH;

  const labelMap = (tr({zh: CURVE_LABEL_ZH, en: CURVE_LABEL}));

  return (
    <svg
      className={`tc-chart tc-trend ${className ?? ''}`.trim()}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={tr({ zh: '成绩趋势图', en: 'Result trend'
    })}
    >
      {/* Grid: top, mid, bottom */}
      <line
        className="grid-line"
        x1={padL}
        y1={padT + 0.5}
        x2={padL + innerW}
        y2={padT + 0.5}
      />
      <line
        className="grid-line"
        x1={padL}
        y1={padT + innerH / 2 + 0.5}
        x2={padL + innerW}
        y2={padT + innerH / 2 + 0.5}
      />
      <line
        className="axis-line"
        x1={padL}
        y1={padT + innerH + 0.5}
        x2={padL + innerW}
        y2={padT + innerH + 0.5}
      />

      {/* Y-axis tick labels */}
      <text className="axis-tick" x={padL - 4} y={padT + 3} textAnchor="end">
        {label(hi)}
      </text>
      <text
        className="axis-tick"
        x={padL - 4}
        y={padT + innerH / 2 + 3}
        textAnchor="end"
      >
        {label(yMid)}
      </text>
      <text
        className="axis-tick"
        x={padL - 4}
        y={padT + innerH + 3}
        textAnchor="end"
      >
        {label(lo)}
      </text>

      {/* X-axis tick labels: 1, mid, n */}
      <text
        className="axis-tick"
        x={padL}
        y={height - 4}
        textAnchor="start"
      >
        1
      </text>
      <text
        className="axis-tick"
        x={padL + innerW / 2}
        y={height - 4}
        textAnchor="middle"
      >
        {Math.ceil(n / 2)}
      </text>
      <text
        className="axis-tick"
        x={padL + innerW}
        y={height - 4}
        textAnchor="end"
      >
        {n}
      </text>

      {/* Curves — draw thinner first so thicker lines paint on top */}
      {(['single', 'ao5', 'ao12', 'ao100'] as CurveKind[])
        .filter(k => curves.includes(k))
        .map(k => {
          const s = seriesMap.get(k);
          if (!s) return null;
          const d = seriesToPath(s, xAt, yAt);
          if (!d) return null;
          return (
            <path
              key={k}
              className={`curve curve-${k}`}
              d={d}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}

      {/* Legend */}
      <g transform={`translate(${padL}, 4)`}>
        {curves.map((k, idx) => (
          <g key={k} transform={`translate(${idx * 56}, 0)`}>
            <line
              className={`curve curve-${k}`}
              x1={0}
              y1={6}
              x2={14}
              y2={6}
            />
            <text className="legend-text" x={18} y={9}>
              {labelMap[k]}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

// Keep SVG path construction off the timer's high-frequency render path.
export default memo(TrendChart);
