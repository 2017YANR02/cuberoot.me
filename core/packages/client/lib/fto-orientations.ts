import { ftoEifStickerState, type FtoEifStickerState } from '@cuberoot/shared/fto-notation';

// A physical grip is determined by the faces at the top and front.
export const ftoOrientations = new Map<string, FtoEifStickerState>();
const orientation = (s: FtoEifStickerState) => s.u1 + s.f1;
const seen = new Set<string>();
function addRotation(alg: string) {
  const s = ftoEifStickerState(alg);
  const key = orientation(s);
  if (seen.has(key)) return;
  seen.add(key);
  ftoOrientations.set(alg, s);
}
addRotation('');
for (const alg of ftoOrientations.keys()) {
  for (const token of ['Fo', "Fo'", 'Uo', "Uo'", 'Ro', "Ro'", 'Lo', "Lo'", 'Ft', "Ft'", 'Rt', "Rt'", 'Lt', "Lt'"]) {
    addRotation((alg + ' ' + token).trim());
  }
}
if (ftoOrientations.size !== 24) throw Error('Incomplete FTO rotation group');
