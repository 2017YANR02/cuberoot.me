import { averageOfN, bestAverageOfN, bestMbldSolve, bestSingle, compareMbld, effectiveMs, type Solve } from '@cuberoot/shared/timer';

// A session import, deletion or penalty edit replaces the immutable history.
// Only an actual append can inherit the previous bests.
type Bests = { single: number; ao5: number; ao12: number; multi: Solve | null };
const cache = new WeakMap<Solve[], Bests>();

export function soloPersonalBests(history: Solve[]): Bests {
  const cached = cache.get(history);
  if (cached) return cached;
  const multi = history[0]?.event === '333mbld';
  const bests = {
    single: multi ? Infinity : bestSingle(history) ?? Infinity,
    ao5: multi ? Infinity : bestAverageOfN(history, 5) ?? Infinity,
    ao12: multi ? Infinity : bestAverageOfN(history, 12) ?? Infinity,
    multi: multi ? bestMbldSolve(history) : null,
  };
  cache.set(history, bests);
  return bests;
}

export function appendWithPersonalBests(before: Solve[], solve: Solve) {
  const bests = soloPersonalBests(before);
  const after = [...before, solve];
  const next = { ...bests };
  if (solve.event === '333mbld') {
    const candidate = bestMbldSolve([solve]);
    if (candidate && (!bests.multi || compareMbld(candidate, bests.multi) < 0)) next.multi = candidate;
  } else {
    next.single = Math.min(bests.single, effectiveMs(solve));
    next.ao5 = Math.min(bests.ao5, averageOfN(after, 5) ?? Infinity);
    next.ao12 = Math.min(bests.ao12, averageOfN(after, 12) ?? Infinity);
  }
  cache.set(after, next);
  const improved = next.single < bests.single || next.ao5 < bests.ao5
    || next.ao12 < bests.ao12 || next.multi !== bests.multi;
  return { before, after, improved };
}
