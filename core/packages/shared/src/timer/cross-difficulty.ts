export const TIMER_CROSS_DEFAULT_COLORS = 'WY';

// Older installs persisted the six-colour default even without a filter.
export function timerCrossColors(colors?: string, active?: boolean, steps?: readonly number[]) {
  return !colors || (colors === 'BGORWY' && !active && !steps?.length) ? TIMER_CROSS_DEFAULT_COLORS : colors;
}

/** Breakpoints are in optimal moves, independent of the current scramble source.
 * Keep at least one drawable depth per tier when the generator has gaps. */
export const TIMER_CROSS_STAGES = [
  { id: 'cross', zh: '十字', en: 'Cross', easy: 4, medium: 5 },
  { id: 'xcross', zh: 'XC', en: 'XC', easy: 6, medium: 7 },
  { id: 'xxcross', zh: 'XXC', en: 'XXC', easy: 8, medium: 9 },
  { id: 'xxxcross', zh: 'XXXC', en: 'XXXC', easy: 10, medium: 11 },
  { id: 'xxxxcross', zh: 'XXXXC', en: 'XXXXC', easy: 12, medium: 13 },
] as const;
export const TIMER_CROSS_LEVELS = [
  { id: 'easy', zh: '简单', en: 'Easy' },
  { id: 'medium', zh: '适中', en: 'Moderate' },
  { id: 'hard', zh: '困难', en: 'Hard' },
] as const;
export const TIMER_CROSS_WCA_NOTICE = { zh: '应用后切换到真题', en: 'Applying switches to WCA scrambles' };
export type TimerCrossLevel = typeof TIMER_CROSS_LEVELS[number]['id'];
export function timerCrossStage(stage: string) {
  return TIMER_CROSS_STAGES.find(item => item.id === stage) ?? TIMER_CROSS_STAGES[0];
}

export function timerCrossRange(stage: string, level: TimerCrossLevel, allowed?: readonly number[]): [number, number] {
  const { easy, medium } = timerCrossStage(stage);
  const steps = allowed?.length ? allowed : Array.from({ length: 21 }, (_, i) => i);
  const last = steps.length - 1;
  const first = Math.max(0, Math.min(last - 2, steps.filter(n => n <= easy).length - 1));
  const second = Math.min(last - 1, Math.max(first + 1, steps.filter(n => n <= medium).length - 1));
  if (last < 2) return [steps[0], steps[last]];
  if (level === 'easy') return [steps[0], steps[first]];
  if (level === 'hard') return [steps[second + 1], steps[last]];
  return [steps[first + 1], steps[second]];
}

export function timerCrossLevel(stage: string, steps: readonly number[], allowed?: readonly number[]): TimerCrossLevel {
  if (!steps.length) return 'medium';
  const [lo, hi] = timerCrossRange(stage, 'medium', allowed);
  return steps[0] > hi ? 'hard' : steps[steps.length - 1] < lo ? 'easy' : 'medium';
}
