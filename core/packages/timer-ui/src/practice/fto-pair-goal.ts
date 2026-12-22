import {
  ftoEifStickerPermutation, ftoEifStickerState, parseFtoEifAlgorithm, type FtoEifStickerKey,
} from '@cuberoot/shared/fto-notation';

// The nine yellow stickers in the "target" drawing of 一图流速通 FTO-1LP 4.0.
// A TCP start has three paired triangles, regardless of the other colors.
export const TCP_YELLOW = ['f3', 'f6', 'f7', 'f8', 'f9', 'e1', 'e2', 'i4', 'i5'] as const;

// Only the last three triangles may change. A TCP position can have a
// different front colour and an initial top adjustment. Compare all 54
// protected slots, including the back face, in each legal frame.
const variable = new Set(['f1', 'f2', 'f4', 'f5', 'f7', 'f9', 'e1', 'e2', 'i4', 'i5', 'd7', 'd9', 'u5', 'u9', 'l1', 'l9', 'r1', 'r5']);
const fixed = (Object.keys(ftoEifStickerState('')) as FtoEifStickerKey[]).filter(k => !variable.has(k));
const frames = ['', 'Fo', "Fo'"].flatMap(grip => ['', 'F', "F'"].map(turn => ftoEifStickerState(grip + ' ' + turn)));

export function validateOneLookPairs(setup: string, alg: string) {
  if (!alg.trim() || parseFtoEifAlgorithm(setup + ' ' + alg).invalid.length) return false;
  const start = ftoEifStickerState(setup);
  const moves = ftoEifStickerPermutation(alg);
  if (!frames.some(frame => fixed.every(k => start[k] === frame[k]))) return false;
  if (!TCP_YELLOW.every(key => start[moves[key]] === 'f')) return false;
  return frames.some(frame => fixed.every(k => !variable.has(moves[k]) && start[moves[k]] === frame[k]));
}

export function yellowStickers(setup: string): FtoEifStickerKey[] {
  const state = ftoEifStickerState(setup);
  return (Object.keys(state) as FtoEifStickerKey[]).filter(key => state[key] === 'f');
}
