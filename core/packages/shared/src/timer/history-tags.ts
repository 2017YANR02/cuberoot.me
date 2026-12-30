import { bestMbldSolve, compareMbld } from './stats';
import { rollingStatSeries, type RollingStatProjection } from './rolling-stats';
import { effectiveMs, timerSolvePenalty, type Solve } from './types';

export type TimerHistoryTagId =
  | 'oll-skip'
  | 'pll-skip'
  | 'pb-single'
  | 'pb-ao5'
  | 'pb-ao12'
  | 'dnf'
  | 'dns'
  | 'plus2';

export interface TimerHistoryTagDef {
  id: TimerHistoryTagId;
  label: Readonly<Record<'en' | 'zh', string>>;
  tone: 'gold' | 'green' | 'red' | 'muted';
}

export const TIMER_HISTORY_TAG_DEFS: Readonly<Record<TimerHistoryTagId, TimerHistoryTagDef>> = {
  'pb-single': { id: 'pb-single', tone: 'gold', label: { en: 'PB', zh: 'PB' } },
  'pb-ao5': { id: 'pb-ao5', tone: 'gold', label: { en: 'PB ao5', zh: 'PB ao5' } },
  'pb-ao12': { id: 'pb-ao12', tone: 'gold', label: { en: 'PB ao12', zh: 'PB ao12' } },
  'oll-skip': { id: 'oll-skip', tone: 'gold', label: { en: 'OLL skip', zh: '跳O' } },
  'pll-skip': { id: 'pll-skip', tone: 'gold', label: { en: 'PLL skip', zh: '跳P' } },
  dnf: { id: 'dnf', tone: 'muted', label: { en: 'DNF', zh: 'DNF' } },
  dns: { id: 'dns', tone: 'muted', label: { en: 'DNS', zh: 'DNS' } },
  plus2: { id: 'plus2', tone: 'muted', label: { en: '+2', zh: '+2' } },
};

export const TIMER_HISTORY_TAG_IDS: readonly TimerHistoryTagId[] = [
  'pb-single', 'pb-ao5', 'pb-ao12',
  'oll-skip', 'pll-skip',
  'dnf', 'dns', 'plus2',
];

export function toggleTimerHistoryTag(
  current: ReadonlySet<TimerHistoryTagId>,
  tagId: TimerHistoryTagId,
): Set<TimerHistoryTagId> {
  const next = new Set(current);
  if (next.has(tagId)) next.delete(tagId);
  else next.add(tagId);
  return next;
}

/** Derived tags for one chronologically ordered event history. Never persist this map.
 * Omit averageFilters for a complete tag set. Compact rows hide rolling PB
 * badges, so their caller only needs the averages used by active tag filters.
 */
export function computeTimerHistoryTags(
  history: readonly Solve[],
  projection?: RollingStatProjection,
  averageFilters?: ReadonlySet<TimerHistoryTagId>,
): Map<string, readonly TimerHistoryTagId[]> {
  const tagsBySolveId = new Map<string, readonly TimerHistoryTagId[]>();
  const average = (key: 'ao5' | 'ao12') => {
    if (history[0]?.event === '333mbld' || (averageFilters && !averageFilters.has(`pb-${key}`))) return;
    return projection?.get(key) ?? rollingStatSeries(history, key);
  };
  const ao5 = average('ao5');
  const ao12 = average('ao12');
  let bestSingle = Infinity;
  let bestMbld: Solve | null = null;

  for (let index = 0; index < history.length; index++) {
    const solve = history[index]!;
    const tags: TimerHistoryTagId[] = [];

    const penalty = timerSolvePenalty(solve);
    if (penalty === 'DNF') tags.push('dnf');
    else if (penalty === 'DNS') tags.push('dns');
    else if (penalty === '+2') tags.push('plus2');

    if (solve.stageSegments?.ollCase === 'OLL skip') tags.push('oll-skip');
    if (solve.stageSegments?.pllCase === 'PLL skip') tags.push('pll-skip');

    const isMbld = solve.event === '333mbld';
    if (isMbld) {
      const ranked = bestMbldSolve([solve]);
      if (ranked && (bestMbld === null || compareMbld(ranked, bestMbld) < 0)) {
        bestMbld = ranked;
        tags.push('pb-single');
      }
    } else {
      const effective = effectiveMs(solve);
      if (Number.isFinite(effective) && effective < bestSingle) {
        bestSingle = effective;
        tags.push('pb-single');
      }
    }

    if (!isMbld && ao5?.[index]?.isPb) tags.push('pb-ao5');
    if (!isMbld && ao12?.[index]?.isPb) tags.push('pb-ao12');

    tagsBySolveId.set(solve.id, tags);
  }

  return tagsBySolveId;
}
