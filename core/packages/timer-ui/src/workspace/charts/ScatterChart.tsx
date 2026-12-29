'use client';

/**
 * ScatterChart — pure-SVG scatter plot of single-solve results over solve index.
 *
 * Inputs are expected oldest → newest (same convention as TrendChart / stats.ts).
 * X = solve index within the plotted window (1-based).
 * Y = time, moves or points. DNFs are drawn as open circles pinned to
 * the worse end of the y-axis. +2 solves get a tinted dot. PB and an ao12 trendline
 * are overlaid for context.
 */

import { useMemo } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { chartValue, chartRange, tickMargin, useChartLabel } from './chart-values';
import { averageOfN, bestMbldSolve, bestSingle } from '@cuberoot/shared/timer';
import './charts.css';
import { useWorkspaceText } from '../localization';

interface ScatterChartProps {
  solves: Solve[];
  isZh: boolean;
  /** Last N solves to plot. Default 200. */
  windowSize?: number;
  width?: number;
  height?: number;
  className?: string;
}

interface Point {
  i: number;       // 1-based index within the window
  origIdx: number; // index into the (sliced) `view` array
  value: number;   // Infinity for DNF
  isDnf: boolean;
  isPlus2: boolean;
}

export default function ScatterChart({
  solves,
  windowSize = 200,
  width = 320,
  height = 160,
  className,
}: ScatterChartProps) {
  const tr = useWorkspaceText();
  const event = solves[0]?.event ?? '333';
  const label = useChartLabel(event);
  const multi = event === '333mbld';
  const {
    view,
    points,
    pb,
    yLo,
    yHi,
    ao12Series,
    hasAny,
  } = useMemo(() => {
    const start = Math.max(0, solves.length - windowSize);
    const v = solves.slice(start);
    const pts: Point[] = v.map((s, i) => {
      const e = chartValue(s);
      const dnf = !Number.isFinite(e);
      return {
        i: i + 1,
        origIdx: i,
        value: e,
        isDnf: dnf,
        isPlus2: s.penalty === '+2',
      };
    });
    const finite = pts.filter(p => !p.isDnf).map(p => p.value);
    let lo = Infinity;
    let hi = -Infinity;
    for (const t of finite) {
      if (t < lo) lo = t;
      if (t > hi) hi = t;
    }
    const any = finite.length > 0;

    // Ao12 trendline over the full `solves` history, but only emit values for
    // indices that fall inside the plotted window. This way the early window
    // entries can still show trend if enough prior solves exist.
    const ao12: Array<number | null> = multi ? [] : new Array(v.length).fill(null);
    for (let i = 0; i < ao12.length; i++) {
      const globalIdx = start + i;
      if (globalIdx < 11) continue;
      const slice = solves.slice(globalIdx - 11, globalIdx + 1);
      const a = averageOfN(slice, 12);
      ao12[i] = a !== null && Number.isFinite(a) ? a : null;
    }

    const best = multi ? bestMbldSolve(solves) : null;
    const pbVal = multi ? (best && chartValue(best)) : bestSingle(solves);
    const pbFinite = pbVal !== null && Number.isFinite(pbVal) ? pbVal : null;

    return {
      view: v,
      points: pts,
      pb: pbFinite,
      yLo: lo,
      yHi: hi,
      ao12Series: ao12,
      hasAny: any,
    };
  }, [solves, windowSize, multi]);

  // Empty state
  if (view.length < 2 || !hasAny) {
    return (
      <svg
        className={`tc-chart tc-scatter ${className ?? ''}`.trim()}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={tr({ zh: '单次成绩散点图', en: 'Per-solve scatter'
        })}
      >
        <text
          className="empty-msg"
          x={width / 2}
          y={height / 2}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {tr({ zh: '至少 2 次成绩', en: 'Need 2+ solves'
        })}
        </text>
      </svg>
    );
  }

  // Layout
  const [lo, hi] = chartRange(Math.min(yLo, pb ?? yLo), Math.max(yHi, pb ?? yHi), event, 0.08);
  const yMid = (lo + hi) / 2;
  const padL = tickMargin(label(hi), label(yMid), label(lo));
  const padR = 8;
  const padT = 16;
  const padB = 18;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const n = view.length;
  const xAt = (i: number) =>
    n <= 1 ? padL + innerW / 2 : padL + ((i - 1) / (n - 1)) * innerW;
  const yAt = (v: number) =>
    padT + innerH - ((v - lo) / (hi - lo)) * innerH;

  // Build ao12 path, breaking on null gaps.
  const ao12Parts: string[] = [];
  let pen = false;
  for (let i = 0; i < ao12Series.length; i++) {
    const v = ao12Series[i];
    if (v === null) { pen = false; continue; }
    const x = xAt(i + 1);
    const y = yAt(v);
    ao12Parts.push(`${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
    pen = true;
  }
  const ao12Path = ao12Parts.join(' ');

  return (
    <svg
      className={`tc-chart tc-scatter ${className ?? ''}`.trim()}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={tr({ zh: '单次成绩散点图', en: 'Per-solve scatter'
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
      <text className="axis-tick" x={padL - 4} y={padT + innerH / 2 + 3} textAnchor="end">
        {label(yMid)}
      </text>
      <text className="axis-tick" x={padL - 4} y={padT + innerH + 3} textAnchor="end">
        {label(lo)}
      </text>

      {/* X-axis tick labels: 1, mid, n */}
      <text className="axis-tick" x={padL} y={height - 4} textAnchor="start">
        1
      </text>
      <text className="axis-tick" x={padL + innerW / 2} y={height - 4} textAnchor="middle">
        {Math.ceil(n / 2)}
      </text>
      <text className="axis-tick" x={padL + innerW} y={height - 4} textAnchor="end">
        {n}
      </text>

      {/* Ao12 overlay (faint, drawn before dots so dots paint on top) */}
      {ao12Path && (
        <path
          className="scatter-ao12"
          d={ao12Path}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {/* PB dashed line */}
      {pb !== null && pb >= lo && pb <= hi && (
        <>
          <line
            className="scatter-pb"
            x1={padL}
            y1={yAt(pb) + 0.5}
            x2={padL + innerW}
            y2={yAt(pb) + 0.5}
          />
          <text
            className="scatter-pb-label"
            x={padL + innerW - 2}
            y={yAt(pb) - 2}
            textAnchor="end"
          >
            {`PB ${label(pb)}`}
          </text>
        </>
      )}

      {/* Dots: DNFs first (open circles at top), then valid solves on top. */}
      {points.map(p => {
        if (p.isDnf) {
          const cx = xAt(p.i);
          const cy = multi ? padT + innerH - 2 : padT + 2;
          return (
            <circle
              key={`dnf-${p.origIdx}`}
              className="scatter-dot-dnf"
              cx={cx}
              cy={cy}
              r={3.5}
            >
              <title>{`#${p.i} DNF`}</title>
            </circle>
          );
        }
        return null;
      })}
      {points.map(p => {
        if (p.isDnf) return null;
        const cx = xAt(p.i);
        const cy = yAt(p.value);
        const cls = p.isPlus2 ? 'scatter-dot scatter-dot-plus2' : 'scatter-dot';
        return (
          <circle
            key={`pt-${p.origIdx}`}
            className={cls}
            cx={cx}
            cy={cy}
            r={3}
          >
            <title>
              {`#${p.i} ${label(p.value)}${p.isPlus2 ? ' (+2)' : ''}`}
            </title>
          </circle>
        );
      })}
    </svg>
  );
}
