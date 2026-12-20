import {
  FTO_EIF_FACE_KEYS, ftoEifStickerState, invertFtoEifAlgorithm,
  type FtoEifFaceKey as Face,
} from '@cuberoot/shared/fto-notation';

import { ftoOrientations as rotations } from '../../lib/fto-orientations';

import { strict } from '../../lib/fto-cif';
export { strict, toEif } from '../../lib/fto-cif';

export type SourceCase = {
  set: string;
  id: string;
  group: string;
  setup: string;
  algs: { raw: string; eif: string; source: string; prefix?: string; suffix?: string }[];
  mask?: string[];
  colors?: Record<string, string>;
};

/** Orient a generated example by its fixed edges, independently of rotations used by a solution. */
export function rotatedSetup(alg: string): string {
  const inverse = invertFtoEifAlgorithm(strict(alg));
  const state = ftoEifStickerState(inverse);
  for (const [rotation, colors] of rotations) {
    if (FTO_EIF_FACE_KEYS.every(face => colors[`${state[`${face}3`] as Face}1`] === face)) {
      return (rotation + ' ' + inverse).trim();
    }
  }
  throw Error('No fixed edge frame for ' + alg);
}
