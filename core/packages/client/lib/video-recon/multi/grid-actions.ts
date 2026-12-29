import type { Turn } from './geometry';

export function gridHalf(turn: Turn) {
  return Math.abs(turn.spins[0].radians) === Math.PI;
}

export function halfTurnLabel(turn: Turn) {
  return turn.cube!.root + '2';
}

/** A reverse sweep keeps its sign during projection. A generated setup
 * encodes the endpoint only, so the two half-turn labels coincide. */
export function gridInverse(turn: Turn) {
  return turn.cube && gridHalf(turn) ? halfTurnLabel(turn) : turn.inverse;
}

export function sameGridLayers(a: Turn, b: Turn) {
  return a.cube!.axis === b.cube!.axis && a.cube!.mask === b.cube!.mask;
}

/** The reduction keeps both exterior layers and collapses every interior
 * layer into a single cell. Fully projectable moves with different masks
 * therefore have different permutations. Only a split interior can be
 * ambiguous, and it cannot introduce an opposite exterior face. */
export function gridAlias(order: number, action: Turn, candidate: Turn) {
  if (candidate.rotation || candidate.setupOnly) return false;
  const a = action.cube!, b = candidate.cube!;
  if (a.axis !== b.axis || a.quarters !== b.quarters) return false;
  if (a.mask === b.mask) return true;
  const high = 1 << (order - 1);
  const middle = high - 2;
  const inside = b.mask & middle;
  if (!inside || inside === middle) return false;
  const edge = a.mask & (high | 1), other = b.mask & (high | 1);
  // A turn of every layer except the far face already has a distinct
  // reduced action. Do not narrow it to fit a conflicting observation.
  if (edge && (a.mask & middle) === middle) return false;
  if (other) return other === edge;
  // An inner slice alone may look like the reduced middle (including
  // M/E/S on 4x4) or a weak outer flick on the nearer side of the cube.
  if (!edge) return true;
  const lowLayer = 31 - Math.clz32(inside & -inside);
  const highLayer = 31 - Math.clz32(inside);
  return edge === high ? lowLayer + highLayer > order - 1 : lowLayer + highLayer < order - 1;
}
