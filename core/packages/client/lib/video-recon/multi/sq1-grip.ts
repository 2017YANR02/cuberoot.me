import type { PuzzleGeometry, Spin, Turn, Vec3 } from './geometry';
import { rotate } from './projection';

const x: Vec3 = [1, 0, 0], y: Vec3 = [0, 1, 0], z: Vec3 = [0, 0, 1];

/** Canonical tokens from sq1Geometry.parse. As in applySq1Move, bit 0
 * exchanges U/D and bit 1 exchanges the two sides of the cut. */
export function sq1GripAfter(tokens: readonly string[], initial = 0): number {
  let grip = initial;
  for (const token of tokens) {
    if (token === 'x2') grip ^= 1;
    else if (token === 'y2') grip ^= 2;
    else if (token === 'z2') grip ^= 3;
  }
  return grip;
}

/** Move rigid rotations in an inferred setup to the far right. The
 * left and right slashes together are an x2 in the fixed cut chart,
 * so y2 / equals / x2 y2. A flip exchanges the two layer amounts.
 * Keeping a nonzero residual is essential for an unusual opening grip. */
export function normalizeSq1Setup(tokens: readonly string[]): string {
  let grip = 0;
  const output: string[] = [];
  for (const token of tokens) {
    if (token === '/') {
      output.push('/');
      if (grip & 2) grip ^= 1;
    } else if (token.startsWith('(')) {
      output.push(grip & 1 ? token.replace(/^\((-?\d+),(-?\d+)\)$/, '($2,$1)') : token);
    } else {
      grip = sq1GripAfter([token], grip);
    }
  }
  if (grip) output.push(['', 'x2', 'y2', 'z2'][grip]);
  return output.join(' ');
}

/** The fixed slot chart follows the cut, inclined 15 degrees to X.
 * Flipping the actual puzzle over X or Z reflects that inclination. */
export function sq1Yaw(grip: number): number {
  return grip & 1 ? Math.PI / 6 : 0;
}

/** Convert a slot point or normal to simulator space for replay. Use the
 * grip before this turn, even for the last frame of a whole rotation. */
export function sq1ReplayPoint(
  point: Vec3, grip: number, turn: Turn | undefined, spin: Spin | undefined, progress: number,
): Vec3 {
  const yaw = sq1Yaw(grip);
  if (turn?.rotation) {
    const axis = turn.token === 'x2' ? x : turn.token === 'z2' ? z : y;
    return rotate(yaw ? rotate(point, y, yaw) : point, axis, -Math.PI * progress);
  }
  // A left slice follows the opposite arc when expressed in this chart.
  const sign = turn?.token === '/' && (grip & 2) ? -1 : 1;
  const moved = spin ? rotate(point, spin.axis, spin.radians * sign * progress) : point;
  return yaw ? rotate(moved, y, yaw) : moved;
}

/** The solved orientation can include a flip of both middle slabs and
 * the corresponding exchange of the top and bottom pieces. */
export function isSq1SolvedPose(puzzle: PuzzleGeometry, state: Uint8Array): boolean {
  if (puzzle.id !== 'sq1' || state.length !== puzzle.solved.length) return false;
  return state.every((color, i) => color === puzzle.solved[i])
    || puzzle.turns.some(turn => turn.rotation && state.every((color, i) => color === puzzle.solved[turn.to[i]]));
}
