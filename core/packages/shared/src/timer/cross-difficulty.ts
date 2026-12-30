import {
  DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS, timerRandomDifficultyStagesOf, timerRandomDifficultyUiModel,
  type TimerRandomDifficultySettings,
} from './random-difficulty';
import { DEFAULT_TIMER_COLOR_SUBSET } from './color-subsets';
import { timerInclusiveRange, type TimerWcaDifficultySettings } from './wca-difficulty';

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
  { id: 'medium', zh: '适中', en: 'Medium' },
  { id: 'hard', zh: '困难', en: 'Hard' },
] as const;
export type TimerCrossLevel = typeof TIMER_CROSS_LEVELS[number]['id'];
type Stage = typeof TIMER_CROSS_STAGES[number]['id'];
export interface QuickCrossSelection {
  colors: string;
  stage: Stage;
  level: TimerCrossLevel | null;
}
export type QuickCrossChange =
  | { source: 'random'; settings: TimerRandomDifficultySettings & { genByStepsOn: false } }
  | { source: 'wca'; settings: Pick<TimerWcaDifficultySettings, 'wcaDifficultyOn' | 'wcaDiffStage' | 'wcaDiffVariant' | 'wcaDiffColors' | 'wcaDiffSteps'> & { wcaScrambleMode: 'date' } };

function allowedDepths(stage: Stage, colors: string) {
  if (!timerRandomDifficultyStagesOf('std').includes(stage)) return undefined;
  return timerRandomDifficultyUiModel({
    ...DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS, genDiffOn: true, genDiffStage: stage, genDiffColors: colors,
  }).allowed;
}

export function quickCrossSelection(source: string, saved: TimerWcaDifficultySettings & TimerRandomDifficultySettings): QuickCrossSelection {
  const wca = source === 'wca';
  const active = wca ? saved.wcaDifficultyOn && saved.wcaDiffVariant === 'std'
    : source === 'random' && saved.genDiffOn && saved.genDiffVariant === 'std';
  const stage = TIMER_CROSS_STAGES.find(item => item.id === (wca ? saved.wcaDiffStage : saved.genDiffStage))?.id;
  if (!active || !stage) return { stage: 'cross', colors: DEFAULT_TIMER_COLOR_SUBSET, level: null };
  const colors = wca ? saved.wcaDiffColors : saved.genDiffColors;
  const steps = wca ? saved.wcaDiffSteps : saved.genDiffSteps;
  return { stage, colors, level: timerCrossLevel(stage, steps, wca ? undefined : allowedDepths(stage, colors)) };
}

// The generator stops at XXC. The WCA index also supports XXXC and XXXXC.
export function quickCrossChange({ stage, colors }: QuickCrossSelection, level: TimerCrossLevel, source: string): QuickCrossChange {
  const allowed = source === 'wca' ? undefined : allowedDepths(stage, colors);
  const steps = timerInclusiveRange(...timerCrossRange(stage, level, allowed));
  if (!allowed) return { source: 'wca', settings: {
    wcaScrambleMode: 'date', wcaDifficultyOn: true, wcaDiffVariant: 'std',
    wcaDiffStage: stage, wcaDiffColors: colors, wcaDiffSteps: steps,
  } };
  return { source: 'random', settings: {
    ...DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS, genByStepsOn: false, genDiffOn: true,
    genDiffStage: stage, genDiffColors: colors, genDiffSteps: steps,
  } };
}

function timerCrossRange(stage: Stage, level: TimerCrossLevel, allowed?: readonly number[]): [number, number] {
  const { easy, medium } = TIMER_CROSS_STAGES.find(item => item.id === stage)!;
  const steps = allowed?.length ? allowed : Array.from({ length: 21 }, (_, i) => i);
  const last = steps.length - 1;
  const first = Math.max(0, Math.min(last - 2, steps.filter(n => n <= easy).length - 1));
  const second = Math.min(last - 1, Math.max(first + 1, steps.filter(n => n <= medium).length - 1));
  if (last < 2) return [steps[0], steps[last]];
  if (level === 'easy') return [steps[0], steps[first]];
  if (level === 'hard') return [steps[second + 1], steps[last]];
  return [steps[first + 1], steps[second]];
}

function timerCrossLevel(stage: Stage, steps: readonly number[], allowed?: readonly number[]): TimerCrossLevel {
  if (!steps.length) return 'medium';
  const [lo, hi] = timerCrossRange(stage, 'medium', allowed);
  return steps[0] > hi ? 'hard' : steps[steps.length - 1] < lo ? 'easy' : 'medium';
}
