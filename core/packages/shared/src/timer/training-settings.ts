import { isTimerEventId, type EventId } from './types';
import { DEFAULT_ROUND_CONFIG, type RoundConfig, type RoundFormat } from './round';
import { TIMER_333_SCRAMBLE_TYPES } from './event-catalog';

export const TRAINING_START_MODES = ['first-turn', 'scrambled', 'manual'] as const;
export type TrainingStartMode = (typeof TRAINING_START_MODES)[number];
export const TRAINING_START_MODE_COPY = {
  'first-turn': { zh: '首转开始', en: 'First turn' },
  scrambled: { zh: '打乱完成后自动开始', en: 'When scramble is complete' },
  manual: { zh: '手动开始', en: 'Manual start' },
} as const;

export function timerSupportsTrainingTiming(event: EventId): boolean {
  return event !== '333' && event !== 'pll-chain' && TIMER_333_SCRAMBLE_TYPES.some(item => item.event === event);
}

/** Shared training preferences; hosts own persistence and the current event. */
export interface TimerTrainingSettings {
  trainingStartMode: TrainingStartMode;
  targetMsByEvent: Partial<Record<EventId, number>>;
  dailySolveGoal: number | null;
  round: RoundConfig;
}

export const TIMER_TRAINING_COPY = {
  // Includes pauses, rotations and leading U adjustments, so this is not pure recognition time.
  beforeExecution: { zh: '起手前', en: 'Before execution' },
  targetPlaceholder: { zh: '留空关闭', en: 'Blank = off' },
  goalPlaceholder: { zh: '留空 / 0 关闭', en: 'Blank / 0 = off' },
  limitPlaceholder: { zh: '留空 = 无', en: 'blank = none' },
  perAttempt: { zh: '每把', en: 'per attempt' },
  cumulative: { zh: '累计', en: 'cumulative' },
};

const roundFormats = ['ao5', 'mo3', 'bo3', 'bo1'] as const;
const roundFormatCopy = {
  ao5: { zh: '五次去头尾平均 (ao5)', en: 'Average of 5' },
  mo3: { zh: '三次均值 (mo3)', en: 'Mean of 3' },
  bo3: { zh: '三次取最好 (bo3)', en: 'Best of 3' },
  bo1: { zh: '一次 (bo1)', en: 'Best of 1' },
  bo2: { zh: '两次取最好 (bo2)', en: 'Best of 2' },
  bo5: { zh: '五次取最好 (bo5)', en: 'Best of 5' },
};

export function timerRoundFormatChoices(selected: RoundFormat) {
  const values = selected === 'bo2' || selected === 'bo5' ? [...roundFormats, selected] : roundFormats;
  return values.map(value => ({ value, copy: roundFormatCopy[value] }));
}

export function timerTrainingTargetPatch(settings: TimerTrainingSettings, event: EventId, targetMs: number | null) {
  const targets = { ...settings.targetMsByEvent };
  if (targetMs === null) delete targets[event];
  else targets[event] = targetMs;
  return { targetMsByEvent: targets };
}

export function normalizeTimerTrainingSettings(value: Record<string, unknown> = {}): TimerTrainingSettings {
  const targetMsByEvent: Partial<Record<EventId, number>> = {};
  const targets = value.targetMsByEvent;
  if (targets && typeof targets === 'object' && !Array.isArray(targets)) {
    for (const [event, target] of Object.entries(targets)) {
      if (isTimerEventId(event) && typeof target === 'number' && Number.isSafeInteger(target) && target > 0) targetMsByEvent[event] = target;
    }
  }
  const raw = value.round && typeof value.round === 'object' && !Array.isArray(value.round)
    ? value.round as Record<string, unknown> : {};
  const positiveTime = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
  return {
    trainingStartMode: TRAINING_START_MODES.includes(value.trainingStartMode as TrainingStartMode)
      ? value.trainingStartMode as TrainingStartMode : 'first-turn',
    targetMsByEvent,
    dailySolveGoal: typeof value.dailySolveGoal === 'number' && Number.isFinite(value.dailySolveGoal) && value.dailySolveGoal >= 1
      ? Math.floor(value.dailySolveGoal) : null,
    round: {
      ...DEFAULT_ROUND_CONFIG,
      on: raw.on === true,
      format: typeof raw.format === 'string' && ['ao5', 'mo3', 'bo3', 'bo1', 'bo2', 'bo5'].includes(raw.format) ? raw.format as RoundConfig['format'] : DEFAULT_ROUND_CONFIG.format,
      cutoffMs: positiveTime(raw.cutoffMs),
      limitMs: positiveTime(raw.limitMs),
      cutoffAttempts: typeof raw.cutoffAttempts === 'number' && Number.isFinite(raw.cutoffAttempts) && raw.cutoffAttempts >= 1
        ? Math.floor(raw.cutoffAttempts) : DEFAULT_ROUND_CONFIG.cutoffAttempts,
      cumulative: raw.cumulative === true,
    },
  };
}
/**
 * Parse a daily-solve-goal string. Empty / 0 / negative / non-finite → null
 * (treated as "disabled" by the progress pill).
 */
export function parseDailySolveGoal(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.floor(n);
}

/**
 * Parse a time-attack target time string (`m:ss.ms` style, e.g. `0:10.50`,
 * `1:23.4`, or plain seconds like `10.5`) into milliseconds.
 *
 * Returns null for empty / invalid / non-positive / non-finite input — callers
 * should treat null as "disable the target".
 */
export function parseTargetTime(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  // Accept: "m:ss.ms", "m:ss", "s.ms", or plain integer seconds.
  // Use a permissive parse — a single colon splits minutes:seconds.
  let mins = 0;
  let secStr = trimmed;
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx >= 0) {
    const mPart = trimmed.slice(0, colonIdx);
    secStr = trimmed.slice(colonIdx + 1);
    const m = Number(mPart);
    if (!Number.isFinite(m) || m < 0) return null;
    mins = Math.floor(m);
  }
  const sec = Number(secStr);
  if (!Number.isFinite(sec) || sec < 0) return null;
  const totalMs = Math.round(mins * 60_000 + sec * 1000);
  if (!Number.isSafeInteger(totalMs) || totalMs <= 0) return null;
  return totalMs;
}

/**
 * Format a target-time ms value back into `m:ss.ms` for display in the
 * settings input. 0 / null / non-finite → empty string.
 */
export function formatTargetTime(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return '';
  const totalCs = Math.round(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${min}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

