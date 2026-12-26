import { describe, expect, it } from 'vitest';
import type { Solve } from '@/app/[lang]/timer/_lib/types';
import {
  parseRollingStatKey,
  normalizeRollingStatColumns,
  projectRollingStats,
  replaceRollingStatColumn,
  rollingStatBest,
  rollingStatColumnsFromLegacy,
  rollingStatCurrent,
  rollingStatColumnsForEvent,
  rollingStatReplacementOptions,
  rollingStatSeries,
  sanitizeRollingStatColumns,
} from '@/app/[lang]/timer/_lib/rolling_stats';
import {
  effectiveMs,
  parseRollingStatKey as sharedParseRollingStatKey,
  rollingStatCurrent as sharedRollingStatCurrent,
  roundTimedAverageMs,
  scanTimerAverages,
} from '@cuberoot/shared/timer';

function solve(timeMs: number, index: number): Solve {
  return {
    id: `solve-${index}`,
    timeMs,
    penalty: 'ok',
    scramble: "R U R'",
    event: '333',
    ts: 1_700_000_000_000 + index,
  };
}

describe('rolling statistic columns', () => {
  it('keeps the retired Web module as shared identity re-exports', () => {
    expect(parseRollingStatKey).toBe(sharedParseRollingStatKey);
    expect(rollingStatCurrent).toBe(sharedRollingStatCurrent);
  });

  it('keeps mo3 distinct from the trimmed ao3', () => {
    const solves = [10_000, 20_000, 60_000].map(solve);
    expect(rollingStatCurrent(solves, 'mo3')).toBe(30_000);
    expect(rollingStatCurrent(solves, 'ao3')).toBe(20_000);
  });

  it('computes the best value with the selected statistic rule', () => {
    const solves = [10_000, 20_000, 60_000, 12_000].map(solve);
    expect(rollingStatBest(solves, 'mo3')).toBe(30_000);
    expect(rollingStatBest(solves, 'ao3')).toBe(20_000);
  });

  it('projects aligned strict running PBs once for every host', () => {
    const history = [10_000, 20_000, 30_000, 10_000, 5_000].map(solve);
    expect(rollingStatSeries(history, 'mo3')).toEqual([
      { isPb: false, value: null },
      { isPb: false, value: null },
      { isPb: true, value: 20_000 },
      { isPb: false, value: 20_000 },
      { isPb: true, value: 15_000 },
    ]);

    const projected = projectRollingStats(history, ['mo3', 'ao5']);
    expect(projected.get('ao5')).toEqual(rollingStatSeries(history, 'ao5'));
    expect(projected.get('mo3')).toHaveLength(history.length);
  });

  it('drops duration rolling columns for MBLD only', () => {
    expect(rollingStatColumnsForEvent('333mbld', ['ao5', 'ao12'])).toEqual([]);
    expect(rollingStatColumnsForEvent('333fm', ['ao12', 'mo3'])).toEqual(['mo3', 'ao12']);
  });

  it('normalizes, sorts, deduplicates, caps, and rejects invalid keys', () => {
    expect(sanitizeRollingStatColumns(['ao100', 'mo3', 'ao005', 'ao5', 'ao2'], 3))
      .toEqual(['mo3', 'ao5', 'ao100']);
    expect(parseRollingStatKey('ao100001')).toBeNull();
    expect(parseRollingStatKey('mo5')).toBeNull();
  });

  it('keeps mo3 before a custom ao3', () => {
    expect(sanitizeRollingStatColumns(['ao3', 'mo3'])).toEqual(['mo3', 'ao3']);
  });

  it('fills old empty or one-column states without replacing the saved column', () => {
    expect(normalizeRollingStatColumns([])).toEqual(['ao5', 'ao12']);
    expect(normalizeRollingStatColumns(['ao100'])).toEqual(['ao5', 'ao100']);
    expect(normalizeRollingStatColumns(['ao5'])).toEqual(['ao5', 'ao12']);
  });

  it('migrates legacy ao windows without losing custom values', () => {
    expect(rollingStatColumnsFromLegacy([100, 5])).toEqual(['ao5', 'ao100']);
    expect(rollingStatColumnsFromLegacy([])).toEqual([]);
  });

  it('offers only values not already visible when replacing a header column', () => {
    const options = rollingStatReplacementOptions(['ao5', 'ao12']);
    expect(options).not.toContain('ao5');
    expect(options).not.toContain('ao12');
    expect(options).toContain('mo3');
    expect(options).toContain('ao100');
  });

  it('replaces one visible column without allowing duplicate columns', () => {
    expect(replaceRollingStatColumn(['ao5', 'ao12'], 'ao5', 'ao100'))
      .toEqual(['ao12', 'ao100']);
    expect(replaceRollingStatColumn(['ao5', 'ao12'], 'ao5', 'ao12'))
      .toEqual(['ao5', 'ao12']);
  });
});

function bruteForceScanTimerAverages(
  solves: readonly Solve[],
  n: number,
): { best: { start: number; value: number } | null; series: Array<{ end: number; value: number }> } {
  if (n < 1 || solves.length < n) return { best: null, series: [] };
  const trim = n < 3 ? 0 : Math.max(1, Math.ceil(n / 20));
  const keep = n - 2 * trim;
  let bestRaw = Infinity;
  let bestStart = -1;
  const series: Array<{ end: number; value: number }> = [];
  for (let start = 0; start <= solves.length - n; start++) {
    const windowVals: number[] = [];
    let dnfCount = 0;
    let fmc = true;
    for (let i = start; i < start + n; i++) {
      if (solves[i]!.event !== '333fm') fmc = false;
      const v = effectiveMs(solves[i]!);
      if (v === Infinity) dnfCount++;
      else windowVals.push(v);
    }
    let raw: number;
    if (dnfCount > trim) {
      raw = Infinity;
    } else {
      windowVals.sort((a, b) => a - b);
      let sum = 0;
      for (let i = trim; i < trim + keep; i++) sum += windowVals[i]!;
      raw = sum / keep;
    }
    const rounded = n === 1 || !Number.isFinite(raw)
      ? raw
      : fmc
        ? Math.round(raw / 10) * 10
        : roundTimedAverageMs(raw);
    series.push({ end: start + n - 1, value: rounded });
    if (raw < bestRaw) {
      bestRaw = raw;
      bestStart = start;
    }
  }
  const bestFmc = bestStart >= 0 && solves.slice(bestStart, bestStart + n).every((s) => s.event === '333fm');
  const bestValue = n === 1 || bestStart < 0 || !Number.isFinite(bestRaw)
    ? bestRaw
    : bestFmc
      ? Math.round(bestRaw / 10) * 10
      : roundTimedAverageMs(bestRaw);
  return { best: { start: bestStart, value: bestValue }, series };
}

function makeSeededSolves(count: number, seed: number, opts?: { dnfRate?: number; tiePool?: number; fmc?: boolean }): Solve[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
  const dnfRate = opts?.dnfRate ?? 0.04;
  const fmc = opts?.fmc ?? false;
  const out: Solve[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const r = rand();
    const isDnf = r < dnfRate;
    const isPlus2 = !fmc && !isDnf && r < dnfRate + 0.05;
    const rawVal = opts?.tiePool
      ? 5_000 + Math.floor(rand() * opts.tiePool) * 250
      : fmc
        ? (22 + Math.floor(rand() * 20)) * 1000
        : 6_000 + Math.floor(rand() * 14_000);
    out[i] = {
      id: `s-${seed}-${i}`,
      timeMs: rawVal,
      penalty: isDnf ? 'DNF' : isPlus2 ? '+2' : 'ok',
      scramble: "R U R'",
      event: fmc ? '333fm' : '333',
      ts: 1_700_000_000_000 + i,
    };
  }
  return out;
}

describe('scanTimerAverages segment-tree oracle & performance', () => {
  it('matches brute-force reference bit-for-bit across seeds, DNFs, ties, FMC, and window sizes', () => {
    const datasets: Solve[][] = [
      makeSeededSolves(160, 1, { dnfRate: 0.04 }),
      makeSeededSolves(160, 2, { dnfRate: 0.25 }),
      makeSeededSolves(160, 3, { dnfRate: 1.0 }),
      makeSeededSolves(160, 4, { dnfRate: 0.0, tiePool: 4 }),
      makeSeededSolves(160, 5, { dnfRate: 0.06, fmc: true }),
      // Single-value ties + alternating DNFs at trim boundaries
      Array.from({ length: 40 }, (_, i) => ({
        id: `edge-${i}`,
        timeMs: i % 3 === 0 ? 10_000 : 10_001,
        penalty: i % 7 === 0 ? 'DNF' as const : 'ok' as const,
        scramble: "R U R'",
        event: '333' as const,
        ts: i,
      })),
    ];

    const sizes = [1, 2, 3, 5, 12, 25, 50, 100];

    for (const solves of datasets) {
      for (const n of sizes) {
        const expected = bruteForceScanTimerAverages(solves, n);
        const visited: Array<{ end: number; value: number }> = [];
        const actual = scanTimerAverages(solves, n, (end, value) => visited.push({ end, value }));
        expect(actual).toEqual(expected.best);
        expect(visited).toEqual(expected.series);
      }
    }
  });

  it('computes N=20,000 rolling ao1000 and ao10000 accurately in under 200ms', () => {
    const solves = makeSeededSolves(20_000, 42, { dnfRate: 0.03 });

    const t0 = performance.now();
    const res1000 = scanTimerAverages(solves, 1000);
    const dt1000 = performance.now() - t0;

    const t1 = performance.now();
    const res10000 = scanTimerAverages(solves, 10_000);
    const dt10000 = performance.now() - t1;

    expect(res1000).not.toBeNull();
    expect(res10000).not.toBeNull();
    expect(dt1000).toBeLessThan(200);
    expect(dt10000).toBeLessThan(200);

    // Spot-check returned best windows against exact direct window average
    for (const [n, res] of [[1000, res1000!], [10_000, res10000!]] as const) {
      const check = bruteForceScanTimerAverages(solves.slice(res.start, res.start + n), n);
      expect(check.best?.value).toBe(res.value);
    }
  });
});
