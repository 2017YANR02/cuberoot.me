import { describe, expect, it } from 'vitest';
import {
  TimerBestWindows, rollingStatBest, summarize,
  averageOfN, bestAverageOfN, effectiveMs, rollingStatCurrent, rollingStatSeries, sdOfBestAoN,
  parseStreakSeconds, stdDev, timerNextRecord, timerRecordWindows, timerSessionComparison, timerTimeStreak, trimmedMean,
  type RollingStatKey, type Solve,
} from '@cuberoot/shared/timer';

function attempts(times: number[], event: Solve['event'] = '333'): Solve[] {
  return times.map((ms, ts) => ({
    event, ts, id: String(ts), scramble: '', penalty: ms === Infinity ? 'DNF' : 'ok',
    timeMs: Number.isFinite(ms) ? ms : 0,
  }));
}

describe('practice statistics', () => {
  it('computes the last millisecond that wins after rounding, including a dropped DNF', () => {
    const history = attempts([11000, 10000, 9000, 8000, Infinity]);
    const record = timerNextRecord(history, 'ao5');
    expect(record).toEqual({ key: 'ao5', best: 10000, fastest: 9000, slowest: Infinity, state: 'target', limit: 10984 });
    expect(averageOfN([...history, ...attempts([10984])], 5)).toBe(9990);
    expect(averageOfN([...history, ...attempts([10985])], 5)).toBe(10000);
    history[3].penalty = 'DNS';
    expect(timerNextRecord(history, 'ao5')?.state).toBe('dnf');
    history[3].penalty = '+2';
    expect(timerNextRecord(history, 'ao5')?.fastest).toBe(9670);
  });

  it('does not promise a record on the first average or when a tie is the best possible result', () => {
    const history = attempts([10000, 10000, 10000, 10000, 10000]);
    expect(timerNextRecord(history.slice(0, 3), 'ao5')).toBeNull();
    expect(timerNextRecord(history.slice(0, 4), 'ao5')?.state).toBe('first');
    expect(timerNextRecord(history, 'ao5')?.state).toBe('out');
    expect(timerNextRecord(history, 'mo3')).toMatchObject({state: 'target', limit: 9984});
    expect(timerNextRecord(attempts([28000, 26000, 25000], '333fm'), 'mo3')).toMatchObject({state: 'target', limit: 27000});
    expect(timerRecordWindows('333mbld', 100, ['ao5'])).toEqual([]);
    expect(timerRecordWindows('333', 36, ['ao37', 'ao5'])).toContain('ao37');
  });

  it('agrees with recomputing all windows, including ties, multiple trimmed tails and long results', () => {
    const history = attempts(Array.from({length: 137}, (_, i) => 8200 + (i * 1139 % 23) * 95));
    history[3].penalty = '+2';
    history[51].penalty = 'DNF';
    history[53].penalty = 'DNS';
    for (const size of [3, 5, 12, 21, 50, 100]) {
      const expected = history.map((_, i) => averageOfN(history.slice(0, i + 1), size));
      expect(rollingStatSeries(history, `ao${size}`).map(p => p.value)).toEqual(expected);
      const raw = history.slice(size - 1).map((_, start) => trimmedMean(history.slice(start, start + size).map(effectiveMs)));
      const best = raw.indexOf(Math.min(...raw));
      expect(bestAverageOfN(history, size)).toBe(expected[best + size - 1]);
      expect(sdOfBestAoN(history, size)).toBe(stdDev(history.slice(best, best + size)));
    }
    for (const key of ['ao5', 'ao12', 'ao25', 'ao100', 'mo3'] as RollingStatKey[]) {
      for (const base of [10000, 600000]) {
        const step = base === 600000 ? 1127 : 127;
        const solves = attempts(Array.from({ length: 106 }, (_, i) => base + (106 - i) * step));
        const next = timerNextRecord(solves, key);
        if (next?.state !== 'target') throw new Error('Expected a reachable record');
        const result = (ms: number) => rollingStatCurrent([...solves, ...attempts([ms])], key)!;
        expect(result(next.limit)).toBeLessThan(next.best!);
        expect(result(next.limit + 1)).toBeGreaterThanOrEqual(next.best!);
        expect(next.fastest).toBe(result(1));
        expect(next.slowest).toBe(result(Infinity));
      }
    }
    // Beyond ten minutes a raw gain of 127 ms can still be a tie.
    expect(timerNextRecord(attempts([600635, 600508, 600381, 600254, 600127]), 'ao5')?.state).toBe('out');
  });

  it('breaks the streak on ties, penalties crossing the target, DNS and DNF', () => {
    const history = attempts([9000, 9100, 9800, 10000, 8010, 7000, Infinity, 8000, 8500, 9100]);
    history[4].penalty = '+2';
    history[7].penalty = 'DNS';
    expect(timerTimeStreak(history.map(effectiveMs), 10000)).toEqual({ current: 2, best: 3, hits: 6 });
    expect(parseStreakSeconds('11,999')).toBe(11999);
    expect(parseStreakSeconds('0')).toBeNull();
    expect(parseStreakSeconds('1e9')).toBeNull();
  });

  it('targets improvement when an earlier session record is out of reach', () => {
    const solves = attempts([8000, 8000, 8000, 8000, 8000, 12000, 12000, 12000, 12000, 10000]);
    const next = timerNextRecord(solves, 'ao5');
    expect(next).toMatchObject({ state: 'improve', best: 8000, limit: 11984 });
  });

  it('compares one event and aggregates by time without changing either session', () => {
    const history = attempts([10000, 11000, 12000, 13000, 14000, 15000, Infinity]);
    const data = [
      { session: { id: 'a', name: 'A' }, byEvent: { '333': history.filter(s => s.ts % 2 === 0) } },
      { session: { id: 'b', name: 'B' }, byEvent: { '333': history.filter(s => s.ts % 2 === 1) } },
      { session: { id: 'c', name: 'C' }, byEvent: { '222': attempts([2000], '222') } },
    ];
    const original = structuredClone(data);
    const compare = (key: 'ao5' | 'mean' | 'best') => timerSessionComparison(data, '333', 'b', key, copy => copy.en);
    expect(compare('ao5')).toMatchObject({ count: 7, result: '14.00' });
    expect(compare('mean').result).toBe('12.50');
    expect(compare('best').rows.map(row => row.difference)).toEqual(['−1.00', 'Current']);
    expect(data).toEqual(original);
  });
});

it.each(['333', '333fm'] as const)('shares winning windows and exact deviations for 5000 %s results', event => {
  let reads = 0;
  const history = attempts(Array.from({length: 5000}, (_, i) =>
    event === '333fm' ? (25 + i % 29) * 1000 : 8100 + (i * 17) % 1501), event)
    .map((s, i): Solve => ({
      ...s, penalty: i % 19 === 0 ? 'DNF' : i % 43 === 0 ? 'DNS' : i % 13 === 0 ? '+2' : 'ok',
      get timeMs() { reads++; return s.timeMs; },
    }));
  const windows = new TimerBestWindows(history);
  for (const n of [5, 12, 25, 50, 100, 1000]) {
    const best = bestAverageOfN(history, n);
    const deviation = sdOfBestAoN(history, n);
    expect(rollingStatBest(history, `ao${n}`, windows)).toBe(best);
    reads = 0;
    expect(sdOfBestAoN(history, n, windows)).toBe(deviation);
    expect(rollingStatBest(history, `ao${n}`, windows)).toBe(best);
    expect(reads).toBeLessThanOrEqual(n);
  }
  expect(summarize(history, event, windows)).toEqual(summarize(history, event));
  const replaced = history.slice(-5);
  expect(rollingStatBest(replaced, 'ao5', windows)).toBe(averageOfN(replaced, 5));
});
