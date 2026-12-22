import {
  ftoEifStickerState,
  parseFtoEifAlgorithm,
  type FtoEifStickerState,
} from '@cuberoot/shared/fto-notation';
import { isStandardL2c, L2C_SECTORS, L2C_SIDES } from '@cuberoot/puzzle-render-core/fto-l2c-diagram';
import { ftoOrientations } from './fto-orientations';

function cyclic(order: string, expected: string) {
  return (expected + expected).includes(order);
}

// White (Bl) and orange (Br) were built before L2C. A wide turn can spin
// the white block in its slot, so identify its triples by their two side colours.
function completedTriples(s: FtoEifStickerState): string[] {
  if (s.e2 + s.e3 + s.e4 + s.e6 + s.e7 + s.e8 !== 'eeeeee'
    || s.i2 + s.i3 + s.i4 + s.i6 + s.i7 + s.i8 !== 'iiiiii'
    || !cyclic(s.u2 + s.l2 + s.b6, 'ulb') || !cyclic(s.u4 + s.r4 + s.b8, 'urb')) return [];
  const pairs: string[] = [];
  if (s.e1 === 'e' && s.u5 === s.u6 && s.u6 === s.u2 && s.l1 === s.l3 && s.l3 === s.l2) pairs.push(s.u2 + s.l2);
  if (s.e5 === 'e' && s.b9 === s.b7 && s.b7 === s.b6 && s.u1 === s.u3 && s.u3 === s.u2) pairs.push(s.b6 + s.u2);
  if (s.e9 === 'e' && s.l5 === s.l6 && s.l6 === s.l2 && s.b1 === s.b2 && s.b2 === s.b6) pairs.push(s.l2 + s.b6);
  return pairs;
}

function joined(s: FtoEifStickerState): boolean {
  // The reference leaves the final orientation of both centres to the solver.
  const sides = L2C_SIDES.map(key => s[key]).join('');
  return L2C_SECTORS.every(key => s[key] === key[0])
    && cyclic(sides.slice(0, 3), 'url') && cyclic(sides.slice(3), 'lrb');
}

/** EIF input. The sheet's four inserts finish both centres. Other rows
 * prepare a joinable 4-2, which is stricter than merely counting colours. */
export function l2cEndFrame(setup: string, alg: string): string | null {
  if (!alg.trim() || parseFtoEifAlgorithm(`${setup} ${alg}`).invalid.length) return null;
  const start = ftoEifStickerState(setup);
  const built = completedTriples(start);
  if (built.length < 2 || L2C_SECTORS.some(key => !['f', 'd'].includes(start[key]))) return null;
  const goal = isStandardL2c(start) ? joined : isStandardL2c;
  for (const rotation of ftoOrientations.keys()) {
    const end = ftoEifStickerState(`${setup} ${alg} ${rotation}`);
    if (!goal(end)) continue;
    const kept = completedTriples(end);
    if (built.every(pair => kept.includes(pair))) return rotation;
  }
  return null;
}

export function validateL2c(setup: string, alg: string): boolean {
  return l2cEndFrame(setup, alg) !== null;
}
