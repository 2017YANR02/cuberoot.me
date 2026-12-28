import type { PbByEvent } from '@/lib/wca-pb';
import { compareRoundScores, isAvgRankedFormat } from '@cuberoot/shared/wca-round';
import { isAo5Bracketed, trimEmptyAttempts } from '@/lib/wca-ao5-brackets';
import { isMbldEvent, computeMbfMo3 } from '@/lib/mbf-average';
import {
  personRoundChangeKey,
  effectiveFieldValue,
  effectiveAttempts,
  splitChainByStatus,
  pendingAttemptVideos,
  type ResultChange,
} from '@/lib/result-watch-api';

export interface CompRankUser {
  number: number;
  wcaid: string;
}

export interface CompRankResult {
  n: number;
  e: string;
  r: string;
  f: string;
  b: number;
  a: number;
  v: number[];
}

export type EffRank<R extends CompRankResult = CompRankResult> = (r: R) => { b: number; a: number };

export function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const BLIND_AVG_EVENTS = new Set(['333bf', '444bf', '555bf']);

export function isBlindAvgEvent(eventId: string): boolean {
  return BLIND_AVG_EVENTS.has(eventId);
}

export { isAvgRankedFormat };

/** Whether to display the Average column/section (independent from ranking format!). */
export function shouldShowRoundAverage(eventId: string, formatId: string): boolean {
  return isAvgRankedFormat(formatId) || isBlindAvgEvent(eventId) || (isMbldEvent(eventId) && formatId === '3');
}

function roundWcaAvg(cs: number): number {
  if (cs >= 60000) return Math.round(cs / 100) * 100;
  return Math.round(cs);
}

export function computeWcaAverage(attempts: number[]): number {
  const counted = attempts.filter(v => v !== 0);
  const n = counted.length;
  if (n !== 3 && n !== 5) return 0;
  const fails = counted.filter(v => v < 0).length;
  if (n === 5) {
    if (fails >= 2) return -1;
    const sorted = [...counted].sort((a, b) => (a < 0 ? Infinity : a) - (b < 0 ? Infinity : b));
    const mid = sorted.slice(1, 4);
    return roundWcaAvg(mid.reduce((s, v) => s + v, 0) / mid.length);
  }
  if (fails >= 1) return -1;
  return roundWcaAvg(counted.reduce((s, v) => s + v, 0) / n);
}

export function effectiveAvg(r: Pick<CompRankResult, 'e' | 'a' | 'v'>): number {
  if (r.a && r.a !== 0) return r.a;
  if (isMbldEvent(r.e)) return computeMbfMo3(r.v);
  if (isBlindAvgEvent(r.e)) return computeWcaAverage(r.v);
  const computed = computeWcaAverage(r.v);
  return computed < 0 ? computed : r.a;
}

export function resolveEffectiveRoundValues<R extends CompRankResult>(
  r: R,
  wcaId: string | undefined,
  changeMap?: Map<string, ResultChange[]>,
): { chain: ResultChange[]; best: number; average: number; attempts: number[] } {
  return resolveChangedValues(r, wcaId ? changeMap?.get(personRoundChangeKey(wcaId, r.e, r.r)) : undefined);
}

function resolveChangedValues(r: CompRankResult, changes: ResultChange[] | undefined) {
  const { approved: chain } = splitChainByStatus(changes);
  const effAttempts = effectiveAttempts(chain, r.v);
  const best = effectiveFieldValue(chain, 'best', r.b);
  const baseAvg = effectiveAvg({ e: r.e, a: r.a, v: effAttempts });
  const average = effectiveFieldValue(chain, 'average', baseAvg);
  return { chain, best, average, attempts: effAttempts };
}

type RankedResult = CompRankResult & { pS?: number; pA?: number };

export function classifyPr(result: RankedResult, pb: PbByEvent | null, best = result.b, average = result.a) {
  // 预计算名次只对原始成绩有效。单次和平均独立更正，保留未变一项的历史名次。
  const hasRanks = result.pS !== undefined || result.pA !== undefined;
  const rank = (value: number, previousBest?: number) =>
    pb && value > 0 && value <= (previousBest ?? Infinity) ? 1 : null;
  return {
    singleRank: hasRanks && best === result.b ? result.pS ?? null : rank(best, pb?.[result.e]?.single?.best),
    averageRank: hasRanks && average === result.a ? result.pA ?? null : rank(average, pb?.[result.e]?.average?.best),
  };
}

export function resolveResultsTableRow(r: RankedResult, pb: PbByEvent | null, changes: ResultChange[] | undefined) {
  const values = resolveChangedValues(r, changes);
  return {
    ...values,
    ...classifyPr(r, pb, values.best, values.average),
    // 仅视频预览读取待审提议，成绩、判罚和备注继续只读已批准变更。
    pendingVideos: pendingAttemptVideos(changes),
  };
}

export function makeEffRank<U extends CompRankUser, R extends CompRankResult>(
  users: Record<string, U>,
  changeMap?: Map<string, ResultChange[]>,
): EffRank<R> {
  return (r) => {
    const wcaid = users[String(r.n)]?.wcaid;
    const resolved = resolveEffectiveRoundValues(r, wcaid, changeMap);
    return { b: resolved.best, a: resolved.average };
  };
}

export function rankComparator<R extends CompRankResult>(
  byAvg: boolean,
  eff?: EffRank<R>,
): (x: R, y: R) => number {
  const att = (r: R) => (trimEmptyAttempts(r.v).length > 0 ? 1 : 0);
  return (x, y) => compareDualResults(x, y, byAvg, eff) || att(y) - att(x);
}

export function computePlaces<R extends CompRankResult>(
  results: R[],
  byAvg: boolean,
  eff?: EffRank<R>,
): (number | null)[] {
  const cmpRank = rankComparator(byAvg, eff);
  const bOf = (r: R) => (eff ? eff(r).b : r.b);
  const places: (number | null)[] = [];
  let prevPlace = 0;
  results.forEach((r, idx) => {
    if (bOf(r) === 0) {
      places.push(null);
      return;
    }
    if (idx > 0 && bOf(results[idx - 1]) !== 0 && cmpRank(results[idx - 1], r) === 0) {
      places.push(prevPlace);
    } else {
      prevPlace = idx + 1;
      places.push(prevPlace);
    }
  });
  return places;
}

export function computeRoundPlaceForCompetitor<U extends CompRankUser, R extends CompRankResult>(
  roundResults: R[],
  competitorNumber: number,
  formatId: string,
  users: Record<string, U>,
  changeMap?: Map<string, ResultChange[]>,
): number | null {
  const byAvg = isAvgRankedFormat(formatId);
  const eff = makeEffRank<U, R>(users, changeMap);
  const ranked = roundResults.slice().sort(rankComparator(byAvg, eff));
  const idx = ranked.findIndex(r => r.n === competitorNumber);
  if (idx < 0) return null;
  const effBest = eff(ranked[idx]).b;
  if (effBest === 0) return null;
  return computePlaces(ranked, byAvg, eff)[idx] ?? null;
}

export function compareDualResults<R extends CompRankResult>(
  a: R,
  b: R,
  byAvg: boolean,
  eff?: EffRank<R>,
): number {
  const score = (r: R) => eff ? eff(r) : { b: r.b, a: byAvg ? effectiveAvg(r) : 0 };
  return compareRoundScores(score(a), score(b), byAvg);
}

export interface DualRow<R extends CompRankResult = CompRankResult> {
  n: number;
  r1: R | null;
  r2: R | null;
  better: R;
  betterRound: 1 | 2;
  place: number;
  hasResult: boolean;
  attempted: boolean;
}

export function buildDualRows<R extends CompRankResult>(
  r1res: R[],
  r2res: R[],
  byAvg: boolean,
  eff?: EffRank<R>,
): DualRow<R>[] {
  const byNum = new Map<number, { r1: R | null; r2: R | null }>();
  for (const r of r1res) {
    const e = byNum.get(r.n) || { r1: null, r2: null };
    e.r1 = r;
    byNum.set(r.n, e);
  }
  for (const r of r2res) {
    const e = byNum.get(r.n) || { r1: null, r2: null };
    e.r2 = r;
    byNum.set(r.n, e);
  }
  const ranked: Omit<DualRow<R>, 'place'>[] = [];
  for (const [n, pair] of byNum) {
    const { r1, r2 } = pair;
    let better: R;
    let betterRound: 1 | 2;
    if (r1 && r2) {
      if (compareDualResults(r1, r2, byAvg, eff) <= 0) {
        better = r1;
        betterRound = 1;
      } else {
        better = r2;
        betterRound = 2;
      }
    } else if (r1) {
      better = r1;
      betterRound = 1;
    } else {
      better = r2 as R;
      betterRound = 2;
    }
    const eb = eff ? eff(better) : { b: better.b, a: effectiveAvg(better) };
    const hasResult = eb.b > 0 || eb.a > 0;
    const attempted = trimEmptyAttempts(r1?.v ?? []).length > 0 || trimEmptyAttempts(r2?.v ?? []).length > 0;
    ranked.push({ n, r1, r2, better, betterRound, hasResult, attempted });
  }
  ranked.sort((a, b) => {
    const c = compareDualResults(a.better, b.better, byAvg, eff);
    if (c !== 0) return c;
    if (a.attempted !== b.attempted) return a.attempted ? -1 : 1;
    return a.n - b.n;
  });
  const out: DualRow<R>[] = [];
  let prev: R | null = null;
  let prevPlace = 0;
  ranked.forEach((row, i) => {
    let place: number;
    if (prev && compareDualResults(prev, row.better, byAvg, eff) === 0) place = prevPlace;
    else {
      place = i + 1;
      prevPlace = place;
      prev = row.better;
    }
    out.push({ ...row, place });
  });
  return out;
}

export function computeOverallAdvancers<R extends CompRankResult>(
  allRoundSorted: R[],
  formatId: string,
  nextRoundEntrants: ReadonlySet<number>,
  isFinalRound: boolean,
  advanceCount: number,
  eff?: EffRank<R>,
): Set<number> {
  const byAvg = isAvgRankedFormat(formatId);
  const bOf = (r: R) => (eff ? eff(r).b : r.b);
  const topN = (n: number): Set<number> => {
    const out = new Set<number>();
    const valid = allRoundSorted.filter(r => bOf(r) > 0);
    if (valid.length === 0 || n <= 0) return out;
    const limit = Math.min(n, valid.length);
    const cutoff = valid[limit - 1];
    for (let i = 0; i < valid.length; i++) {
      if (i < limit) out.add(valid[i].n);
      else if (compareDualResults(valid[i], cutoff, byAvg, eff) === 0) out.add(valid[i].n);
      else break;
    }
    return out;
  };
  if (isFinalRound) return topN(3);
  if (nextRoundEntrants.size > 0) return new Set(nextRoundEntrants);
  if (advanceCount > 0) return topN(advanceCount);
  return new Set<number>();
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
  return rankOf;
}

export { isAo5Bracketed };
