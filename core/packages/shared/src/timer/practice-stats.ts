import { effectiveMs, type EventId, type Solve } from './types';
import { slowestTimeForTarget } from './round';
import { parseTargetTime } from './training-settings';
import {
  averageOfN, bestMbldSolve, bestSingle, formatEventMs, formatMbldResult,
  meanOfAll, nextAverageCalculator,
} from './stats';
import { parseRollingStatKey, rollingStatBest, rollingStatCurrent, type RollingStatKey } from './rolling-stats';

type Text = { en: string; zh: string };
type Translate = (copy: Text) => string;
const recordWindows: RollingStatKey[] = ['ao5', 'ao12', 'mo3', 'ao25', 'ao50', 'ao100'];

export function timerPracticeLabels(tr: Translate) {
  return {
    next: tr({ zh: '下一把', en: 'Next solve' }),
    window: tr({ zh: '平均类型', en: 'Rolling average' }),
    best: tr({ zh: '本组最佳', en: 'Best' }),
    range: tr({ zh: '平均范围', en: 'Range' }),
    streak: tr({ zh: '连续达标', en: 'Streak' }),
    under: tr({ zh: '低于', en: 'Under' }),
    seconds: tr({ zh: '秒', en: 's' }),
    target: tr({ zh: '达标时间（秒）', en: 'Target in seconds' }),
    current: tr({ zh: '当前连续', en: 'Current' }),
    longest: tr({ zh: '最长连续', en: 'Longest' }),
    hits: tr({ zh: '达标次数', en: 'Under target' }),
    session: tr({ zh: '本组统计', en: 'Session' }),
    compare: tr({ zh: '分组对比', en: 'Compare' }),
    group: tr({ zh: '分组', en: 'Session' }),
    count: tr({ zh: '把数', en: 'Solves' }),
    metric: tr({ zh: '对比指标', en: 'Compare by' }),
    relative: tr({ zh: '与当前组相比', en: 'vs. current session' }),
    sameEvent: tr({ zh: '同项目成绩', en: 'Same event' }),
    all: tr({ zh: '全部分组', en: 'All sessions' }),
    hint: tr({ zh: '在其他分组练习同一项目后，就能对比成绩。', en: 'Solve this event in another session to compare results.' }),
    empty: tr({ zh: '本组还没有成绩', en: 'No solves in this session' }),
  };
}

export function timerPracticeIntro(event: EventId, tr: Translate) {
  if (event === '333mbld') return tr({ zh: '录入多盲成绩后，这里会显示本组最佳。', en: 'Enter a multi-blind result to see your session best.' });
  if (event === '333fm') return tr({ zh: '记录两次步数后，即可预估三次平均。', en: 'Enter two move counts to preview your mean of three.' });
  return tr({
    zh: '完成第一把就能看连续达标。完成 2 把可预估 mo3，4 把可预估 ao5。',
    en: 'See your streak after one solve. Preview mo3 after two solves and ao5 after four.',
  });
}

/** Only offer an average when the very next solve can complete its window. */
export function timerRecordWindows(event: EventId, count: number, columns: readonly RollingStatKey[]) {
  if (event === '333mbld') return [];
  const candidates = event === '333fm' ? ['mo3'] as const : [...columns, ...recordWindows];
  return [...new Set(candidates)].filter(key => {
    const definition = parseRollingStatKey(key);
    return definition && definition.size <= count + 1;
  });
}

/** A tie after rounding is not a new record. Compare with the best of this
 * session, including windows older than the one about to roll off. */
export function timerNextRecord(solves: Solve[], key: RollingStatKey) {
  const stat = parseRollingStatKey(key);
  if (!stat || solves.length < stat.size - 1 || solves[0]?.event === '333mbld') return null;
  const next = nextAverageCalculator(solves.slice(1 - stat.size), stat.kind);
  const best = rollingStatBest(solves, key);
  const unit = solves[0].event === '333fm' ? 1000 : 1;
  const fastest = next(unit);
  const slowest = next(Infinity);
  const range = { key, best, fastest, slowest };
  if (!Number.isFinite(fastest)) return { ...range, state: 'dnf' as const };
  if (best == null || !Number.isFinite(best)) return { ...range, state: 'first' as const };
  if (fastest >= best) {
    const current = rollingStatCurrent(solves, key);
    if (current !== null && Number.isFinite(current) && fastest < current && slowest >= current) {
      const limit = slowestTimeForTarget(next, current - 1, stat.size);
      if (limit !== null) return { ...range, state: 'improve' as const, limit: Math.floor(limit / unit) * unit };
    }
    return { ...range, state: 'out' as const };
  }
  if (slowest < best) return { ...range, state: 'secured' as const };
  const limit = slowestTimeForTarget(next, best - 1, stat.size);
  if (limit === null) return { ...range, state: 'finish' as const };
  return { ...range, state: 'target' as const, limit: Math.floor(limit / unit) * unit };
}

export function timerRecordDisplay(record: NonNullable<ReturnType<typeof timerNextRecord>>, event: EventId, tr: Translate) {
  const fmt = (ms: number) => formatEventMs(event, ms);
  const average = record.fastest === record.slowest ? fmt(record.fastest)
    : `${fmt(record.fastest)} – ${fmt(record.slowest)}`;
  const text = {
    dnf: { zh: '平均将为 DNF', en: 'Average will be DNF' },
    first: { zh: '首个有效平均', en: 'First valid average' },
    out: { zh: '本组最佳暂不可破', en: 'Best out of reach' },
    secured: { zh: '已锁定新纪录', en: 'Record secured' },
    finish: { zh: '完成即可刷新', en: 'Any finish beats it' },
  };
  // Keep the exact millisecond boundary even if the average displays hundredths.
  const value = record.state === 'target' || record.state === 'improve'
    ? `≤ ${formatEventMs(event, record.limit, record.limit % 10 === 0 ? 2 : 3)}` : tr(text[record.state]);
  return {
    value, state: record.state, average,
    best: record.best !== null && Number.isFinite(record.best) ? fmt(record.best) : '',
    caption: record.state === 'target' ? tr({ zh: '刷新本组最佳', en: 'to beat session best' })
      : record.state === 'improve' ? tr({ zh: '改善当前平均', en: 'to improve the average' }) : '',
  };
}

/** Strict sub-X: ties, DNFs and DNS break a streak. Count all attempts. */
export function timerTimeStreak(times: readonly number[], threshold: number) {
  let current = 0, best = 0, hits = 0;
  for (const time of times) {
    if (time < threshold) {
      current++;
      hits++;
      if (current > best) best = current;
    } else current = 0;
  }
  return { current, best, hits };
}

export function timerStreakThreshold(solves: Solve[], targetMs?: number | null) {
  if (targetMs && Number.isSafeInteger(targetMs) && targetMs > 0) return targetMs;
  const recent = solves.slice(-50).map(effectiveMs).filter(Number.isFinite);
  if (!recent.length) return null;
  const mean = recent.reduce((sum, ms) => sum + ms, 0) / recent.length;
  const step = mean < 5000 ? 500 : mean < 20000 ? 1000 : mean < 60000 ? 5000 : 10000;
  return Math.max(step, Math.round(mean / step) * step);
}

/** This field is explicitly in seconds, independent of the manual timer input mode. */
export function parseStreakSeconds(value: string) {
  const seconds = value.trim().replace(',', '.');
  return /^(?:\d{1,6}(?:\.\d{0,3})?|\.\d{1,3})$/.test(seconds) ? parseTargetTime(seconds) : null;
}

export function timerStreakDisplay(solves: Solve[], threshold: number, tr: Translate) {
  const times = solves.map(effectiveMs);
  const { current, best, hits } = timerTimeStreak(times, threshold);
  const recent = times.slice(-20).map(ms => ms < threshold);
  const count = recent.filter(Boolean).length;
  return {
    current, best, hits, total: times.length, recent,
    recentLabel: tr({ zh: `近 ${recent.length} 把`, en: `Last ${recent.length}` }),
    label: tr({ zh: `最近 ${recent.length} 把中有 ${count} 把达标`, en: `${count} of the last ${recent.length} under target` }),
  };
}

export interface TimerStatsSession {
  session: { id: string; name: string };
  byEvent: Partial<Record<EventId, Solve[]>>;
}

export const TIMER_COMPARISON_METRICS = {
  best: { zh: '最佳单次', en: 'Best single' },
  ao5: { zh: '最近 ao5', en: 'Latest ao5' },
  ao12: { zh: '最近 ao12', en: 'Latest ao12' },
  mean: { zh: '有效平均', en: 'Valid mean' },
};
export type TimerComparisonMetric = keyof typeof TIMER_COMPARISON_METRICS;

/** Only compute the selected metric. The aggregate uses chronological order
 * across sessions and never changes a stored result or active session. */
export function timerSessionComparison(data: TimerStatsSession[], event: EventId, activeId: string,
  metric: TimerComparisonMetric, tr: Translate) {
  const mbld = event === '333mbld';
  const combined: Solve[] = [];
  function measure(solves: Solve[]) {
    if (mbld) {
      const best = bestMbldSolve(solves);
      return { ms: null, result: best ? formatMbldResult(best) : 'DNF' };
    }
    const ms = metric === 'best' ? bestSingle(solves, event)
      : metric === 'mean' ? meanOfAll(solves.filter(solve => Number.isFinite(effectiveMs(solve))))
      : averageOfN(solves, metric === 'ao5' ? 5 : 12);
    return { ms, result: ms === null ? '—' : formatEventMs(event, ms, ms % 10 ? 3 : 2) };
  }
  const entries = data.flatMap(({ session, byEvent }) => {
    const solves = byEvent[event];
    if (!solves?.length) return [];
    for (const solve of solves) combined.push(solve);
    return [{ id: session.id, name: session.name, active: session.id === activeId, count: solves.length, ...measure(solves) }];
  });
  const baseline = entries.find(row => row.active)?.ms;
  const rows = entries.map(({ ms, ...row }) => {
    const delta = ms == null || baseline == null || !Number.isFinite(ms) || !Number.isFinite(baseline)
      ? null : ms - baseline;
    return { ...row, faster: delta !== null && delta < 0,
      difference: row.active ? tr({ zh: '当前', en: 'Current' })
        : delta === null ? '' : delta === 0 ? tr({ zh: '持平', en: 'Tie' })
          : `${delta < 0 ? '−' : '+'}${formatEventMs(event, Math.abs(delta), delta % 10 ? 3 : 2)}` };
  });
  if (metric === 'ao5' || metric === 'ao12') combined.sort((a, b) => a.ts - b.ts);
  return { rows, count: combined.length, result: measure(combined).result,
    relative: rows.some(row => !row.active && !!row.difference) };
}
