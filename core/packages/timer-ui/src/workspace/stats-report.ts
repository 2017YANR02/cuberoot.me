import {
  TimerBestWindows, filterSolvesByStatsDateRange, longestSolveDayStreak, pbSingleIndex,
  subXBreakdown, summarize, timerStatsPeriodPairs, type EventId, type Solve, type TimerStatsDateRange,
} from '@cuberoot/shared/timer';

function once<T>(compute: () => T) {
  let value: T | undefined;
  return () => value ??= compute();
}

function rangeReport(solves: Solve[], event: EventId) {
  const windows = new TimerBestWindows(solves);
  return {
    solves, windows,
    pbIndex: once(() => pbSingleIndex(solves, event)),
    summary: once(() => summarize(solves, event, windows)),
    streak: once(() => longestSolveDayStreak(solves)),
    distribution: once(() => subXBreakdown(solves, event)),
  };
}

/** Scoped to one open dialog and one immutable session. Changes to history
 * (including penalties) replace the report instead of mutating a global cache. */
export function createStatsReport(raw: Solve[], event: EventId) {
  const all = rangeReport(raw, event);
  const ranges = new Map<TimerStatsDateRange, typeof all>();
  return {
    periods: once(() => timerStatsPeriodPairs(raw, new Date(), event)),
    range(key: TimerStatsDateRange) {
      if (key === 'all') return all;
      const solves = filterSolvesByStatsDateRange(raw, key);
      if (solves.length === raw.length) return all;
      // All ranges are cutoffs over the same input, so equal counts imply
      // identical rows. Recheck the moving cutoff when revisiting a range.
      for (const previous of ranges.values()) {
        if (previous.solves.length === solves.length) return previous;
      }
      const next = rangeReport(solves, event);
      ranges.set(key, next);
      return next;
    },
  };
}
