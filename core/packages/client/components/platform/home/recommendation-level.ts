import type { StageEstimate } from '@/lib/platform-stage-estimate';
import type { SpecialResult } from '@/lib/platform-special-assessment';
import type { learningStage } from '@/lib/platform-learning-path';

// World PB reference points sampled 2026-12-14 (see docs/product/platform/platform-homepage.md).
// Timed pairs are [near median, near top 15%] in seconds. Use singles for
// 4BLD/5BLD and averages elsewhere. These are teaching priors, not rankings.
const seconds: Record<string, readonly [number, number]> = {
  '222': [8.2, 4.8], '333': [28.5, 14.75], '444': [65, 43.5], '555': [107, 75],
  '666': [184, 129], '777': [269, 190], '333oh': [33, 20.5], '333bf': [117, 48],
  '444bf': [530, 243], '555bf': [1040, 495], clock: [16, 8.8], minx: [105, 66],
  pyram: [13.6, 8.1], skewb: [13.4, 7.3], sq1: [33, 17.5],
};

export type Performance = SpecialResult | {
  eventId: string;
  ms?: number | null;
  manualSeconds?: number;
  estimate?: StageEstimate['kind'];
  hasValidSolve?: boolean;
};

export type Stage = ReturnType<typeof learningStage>;
export type Level = { difficulty: number; completedSolve: boolean; target?: number; measured: boolean };
const clamp = (n: number) => Math.max(0, Math.min(2, n));

// 0 = first steps, 1 = practice, 2 = advanced. Interpolate rather than
// changing an entire reading list at a threshold. Personal marks still win.
function timeLevel(value: number, [middle, fast]: readonly [number, number]) {
  return value > middle ? Math.max(0.4, middle / value)
    : clamp(1 + (middle - value) / (middle - fast));
}

export function recommendationLevel(eventId: string, stage?: Stage, result?: Performance): Level | undefined {
  const current = result?.eventId === eventId ? result : undefined;
  if (eventId === '333fm' || eventId === '333mbf') {
    if (!current) return;
    // FMC single: 40 and 30 moves. Multi-Blind: 4 and 11 net points.
    if ('moves' in current && eventId === '333fm') {
      return { difficulty: clamp(1 + (40 - current.moves) / 10), completedSolve: true, measured: true, target: current.moves };
    }
    if ('points' in current && eventId === '333mbf') {
      return { difficulty: clamp(1 + (current.points - 4) / 7), completedSolve: true, measured: true, target: current.points };
    }
    return;
  }
  const test = current && !('moves' in current) && !('points' in current) ? current : undefined;
  if (test?.estimate === 'inconsistent') {
    // Prefer foundational practice without inferring a time or a speed goal.
    return { difficulty: 0.4, completedSolve: true, measured: false };
  }
  const elapsed = test?.ms != null && test.ms > 0 ? test.ms / 1000 : undefined;
  const syllabus = eventId === '333' ? stage : undefined;
  const manual = test?.manualSeconds;
  const target = manual ?? (syllabus ? Number(syllabus.course.query) : elapsed);
  const marks = seconds[eventId];
  const measured = elapsed !== undefined;
  const completedSolve = measured || !!test?.hasValidSolve || (target ?? 0) > 0;
  if (target == null && test?.ms !== null) return;
  const selected = syllabus ? syllabus.id === 'first-solve' ? 0 : ['sub60', 'sub30'].includes(syllabus.id) ? 1 : 2
    : target && marks ? timeLevel(target, marks) : target ? 1 : 0;
  const observed = elapsed && marks ? timeLevel(elapsed, marks) : undefined;
  const difficulty = observed == null ? selected : manual != null ? 0.7 * selected + 0.3 * observed
    : syllabus ? 0.4 * selected + 0.6 * observed : observed;
  return { difficulty, completedSolve, measured, target };
}
