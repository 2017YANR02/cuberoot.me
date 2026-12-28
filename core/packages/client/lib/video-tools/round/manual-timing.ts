import type { CaptionCue } from '../recon-captions';

const puzzles = ['222', '333', '444', '555', '666', '777'] as const;
export type FilmPuzzle = typeof puzzles[number];
export function filmPuzzle(event: string) {
  return event === '333oh' ? '333' : puzzles.find(id => event === id);
}

export interface ManualPlan {
  puzzle: FilmPuzzle;
  setup: string[];
  stages: { moves: string[]; comment: string; seconds?: number }[];
  pickup?: number;
  putdown?: number;
}

// Manual timing is relative to the solve, unlike measured camera anchors.
// Rebuild it on the source clock after score changes, trims and stop edits.
export function manualCues(plan: ManualPlan, start: number, stop: number): CaptionCue[] {
  const duration = stop - start;
  if (!(duration > 0)) return [];
  const { stages } = plan;
  const known = stages.reduce((sum, s) => sum + (s.seconds ?? 0), 0);
  const untimed = stages.reduce((n, s) => n + (s.seconds ? 0 : s.moves.length), 0);
  // Preserve supplied splits and use the remaining time for untimed moves.
  // If all splits are known, allow them to account for pickup and landing.
  const reserve = untimed ? duration : Math.max(0, duration - known);
  const pickup = plan.pickup ?? Math.min(.21, reserve * .55);
  const putdown = plan.putdown ?? Math.min(.16, Math.max(0, reserve - pickup));
  const slack = Math.min(1, duration * .8 / (pickup + putdown || 1));
  const first = start + pickup * slack;
  const available = stop - putdown * slack - first;
  const total = stages.reduce((n, s) => n + s.moves.length, 0);
  const perMove = untimed && known < available ? (available - known) / untimed : available / total;
  const weights = stages.map(s => s.seconds || perMove * s.moves.length);
  const scale = available / weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = first;
  return stages.map(({ moves, comment }, index) => {
    const from = cursor;
    const step = weights[index] * scale / moves.length;
    cursor += weights[index] * scale;
    return { text: moves.join(' ') + comment, start: from, end: cursor,
      marks: moves.map((_, i) => ({ start: from + i * step, end: from + (i + 1) * step })) };
  });
}
