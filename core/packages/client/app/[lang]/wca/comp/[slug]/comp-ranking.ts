export * from '@/lib/competition-ranking';
export { isAo5Bracketed } from '@/lib/wca-ao5-brackets';

export function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export interface PsychRankInput {
  n: number;
  single?: number;
  average?: number;
}

/**
 * Competition tie-ranking (1, 2, 2, 4...) for psych sheet entries.
 * Tied PBs and all newcomers without a PB share the same tie rank instead of
 * receiving arbitrary sequential ranks by registration order.
 */
export function computePsychTieRanks(
  entries: readonly PsychRankInput[],
  singleRanked: boolean,
): Map<number, number> {
  return rankPsychEntries(entries, singleRanked).rankByN;
}

export function rankPsychEntries<T extends PsychRankInput>(
  entries: readonly T[],
  singleRanked: boolean,
) {
  const rankKey = (v: number | undefined) => (v && v > 0 ? v : Infinity);
  const cmp = (a: number, b: number) => (a < b ? -1 : a > b ? 1 : 0);
  const keyOf = (x: PsychRankInput): [number, number] =>
    singleRanked ? [rankKey(x.single), rankKey(x.average)] : [rankKey(x.average), rankKey(x.single)];
  const sorted = entries.slice().sort((x, y) => {
    const [xp, xs] = keyOf(x);
    const [yp, ys] = keyOf(y);
    const primary = cmp(xp, yp);
    return primary !== 0 ? primary : cmp(xs, ys);
  });
  const rankOf = new Map<number, number>();
  let prevRank = 0;
  let prevKey: [number, number] | null = null;
  sorted.forEach((x, i) => {
    const k = keyOf(x);
    const rank = prevKey && prevKey[0] === k[0] && prevKey[1] === k[1] ? prevRank : i + 1;
    prevRank = rank;
    prevKey = k;
    rankOf.set(x.n, rank);
  });
  return { psychRows: sorted, rankByN: rankOf };
}
