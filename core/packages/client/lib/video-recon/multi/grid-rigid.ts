import { rigidOrientations } from './cube-geometry';
import { applyTurn, type PuzzleGeometry, type Turn } from './geometry';
import { stoppedShort } from './grid-catch';
import type { GridPoint } from './grid-continuation';
import { gridHalf, halfTurnLabel } from './grid-actions';
import { angleLoss } from './grid-fit';
import { reframe, reorientTurns } from './grid-grip';
import type { GridFrame } from './grid-observation';
import { sameState } from './search';

/** The apparent motion of two complementary sets of layers can be a
 * change of grip. Collapse only an unresolved instant with no dwell,
 * when every labelled sticker follows precisely one rigid motion.
 * Keep the original frames and any reversal with visible support. */
export function rigidGridFlicks(puzzle: PuzzleGeometry, frames: GridFrame[], path: GridPoint[]) {
  const points = path.slice();
  const rotations = rigidOrientations(puzzle);
  for (let j = points.length - 3; j >= 0; j--) {
    const before = points[j], mid = points[j + 1], after = points[j + 2];
    const a = before.action, b = mid.action;
    if (!a || !b || before.agreement < .71 || after.agreement < .71) continue;
    if (stoppedShort(puzzle, frames, before, mid, after)) {
      points[j] = { ...before, action: undefined, to: after.index, gain: 0 };
      points.splice(j + 1, 1);
      continue;
    }
    if (after.index - before.index > 3 || frames[after.index].time - frames[before.index].time > .115) continue;
    let grip = rotations.find(r => r.to.every((dst, i) => b.to[a.to[i]] === dst));
    let double: Turn | undefined;
    if (grip) {
      if (mid.agreement >= .62 || !sameState(applyTurn(before.state, grip), after.state)) continue;
    } else {
      // If the coordinate frame jumped by a quarter turn, the two
      // observations of one half turn can use opposite grip names.
      // Keep both actions unless the jump disappears in the new frame.
      const loss = angleLoss(before.pose, after.pose);
      if (loss < 1 || gridHalf(a) || gridHalf(b)) continue;
      for (const turn of [a, b]) {
        const half = puzzle.turns.find(t => t.token === halfTurnLabel(turn));
        if (!half) continue;
        const aligned = rotations.find(r => r.token && r.to.every((dst, i) => b.to[a.to[i]] === half.to[dst]));
        if (!aligned || angleLoss(reframe(before.pose, aligned), after.pose) > .36) continue;
        if (!sameState(applyTurn(applyTurn(before.state, aligned), half), after.state)) continue;
        grip = aligned;
        double = half;
        break;
      }
      if (!grip) continue;
    }
    if (grip.token) {
      const rewrite = reorientTurns(puzzle, grip);
      const transformed = points.slice(0, j + 1).map(point => ({
        ...point, state: applyTurn(point.state, grip), pose: reframe(point.pose, grip),
        action: point.action ? rewrite(point.action.token) : undefined,
      }));
      if (transformed.some((p, i) => points[i].action && !p.action)) continue;
      for (let i = 0; i <= j; i++) points[i] = transformed[i];
    }
    points[j] = { ...points[j], action: double, to: after.index, gain: double ? before.gain + mid.gain : 0 };
    points.splice(j + 1, 1);
  }
  return points;
}
