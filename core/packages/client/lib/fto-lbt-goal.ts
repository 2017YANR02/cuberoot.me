import {
  ftoEifStickerPermutation, parseFtoEifAlgorithm, type FtoEifStickerKey as Key,
  type FtoEifStickerState,
} from '@cuberoot/shared/fto-notation';
import { ftoOrientations } from './fto-orientations';

// The coordinates are the shared EIF sticker IDs. In the source grip CIF
// U is f, F is d. A triple has one four-sticker corner and two centres.
const lbtSlot = new Set<Key>(['b1', 'l5', 'd1', 'e9', 'd2', 'e7']);
const yellowCorners = new Set<Key>(['f1', 'f5', 'f9']);
const lastThree = new Set<Key>([
  'f1', 'l1', 'e1', 'u5', 'f2', 'e2',
  'f5', 'r1', 'i5', 'u9', 'f4', 'i4',
  'f9', 'l9', 'd9', 'r5', 'f7', 'd7',
]);
const slots = Object.keys(ftoEifStickerPermutation('')) as Key[];
export const lbtFixed = slots.filter(k => !lastThree.has(k) && !lbtSlot.has(k));

// Allow a changed grip after an algorithm, but no further face turns.
const goals = [...ftoOrientations.keys()].map(rotation => {
  const home = ftoEifStickerPermutation(rotation);
  return {
    home,
    solved: slots.filter(k => !lastThree.has(home[k])),
    oriented: slots.filter(k => yellowCorners.has(home[k])),
  };
});

/** Test a partially specified diagram. A hidden sticker cannot serve as proof. */
export function matchesLbtGoal(start: Partial<FtoEifStickerState>, alg: string, orient: boolean) {
  if (parseFtoEifAlgorithm(alg).invalid.length || !lbtFixed.every(k => start[k] === k[0])) return false;
  const moved = ftoEifStickerPermutation(alg);
  return goals.some(({ home, solved, oriented }) =>
    solved.every(k => start[moved[k]] === home[k][0])
    && (!orient || oriented.every(k => start[moved[k]] === 'f')));
}

function validate(setup: string, alg: string, orient: boolean) {
  if (!alg.trim() || parseFtoEifAlgorithm(setup).invalid.length) return false;
  const home = ftoEifStickerPermutation(setup);
  const known: Partial<FtoEifStickerState> = {};
  // Retain only the selected pair. A different red or blue triangle that
  // happens to fit this sample need not work for the other hidden completions.
  for (const k of slots) {
    if (!lastThree.has(home[k]) || (orient && yellowCorners.has(home[k]))) known[k] = home[k][0];
  }
  return matchesLbtGoal(known, alg, orient);
}

export function validateLbt(setup: string, alg: string): boolean {
  return validate(setup, alg, false);
}

export function validateColbt(setup: string, alg: string): boolean {
  return validate(setup, alg, true);
}
