import { cubeThumbParams } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { reconCommentLinks } from '@cuberoot/shared/recon/comment-links';
import { CUBE_FILL } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { crossColorFromLabels, cubeColorGroups } from '../cube-color-model';
import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { applyScramble, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { FACE_COLOR_KEY } from '@cuberoot/shared/timer/reconstruct/orient';
import { AllFaces, CubeData, Face, makeMasking, Masking, parseAlgorithm } from '@cuberoot/visualcube';

/** Map a stage mask to its actual cubies, then replay the exact pre-line grip. */
export function maskedReconFacelets(setup: string, canonical: CubeFaces, masking: Masking): string | undefined {
  const maskRotation = CUBE_ORIENTATIONS.find(option => {
    const shown = orientedFaceColors(option.value);
    return shown[canonical.D[4]] === 'D' && shown[canonical.F[4]] === 'F' && shown[canonical.R[4]] === 'R';
  });
  if (!maskRotation) return;
  const mask = new CubeData(3, makeMasking(masking, 3));
  for (const turn of parseAlgorithm(maskRotation.value)) mask.turn(turn);
  const cube = new CubeData(3, Object.fromEntries(AllFaces.map(face => [face,
    mask.faces[face].map(visible => visible ? FACE_COLOR_KEY[Face[face] as keyof CubeFaces][0] : 'd'),
  ])));
  // Canonical orientation selects cubies only; never rotate the displayed state.
  try {
    for (const turn of parseAlgorithm(setup)) cube.turn(turn);
  } catch {
    // An unsupported user notation must not fail ISR or display a partial state.
    return undefined;
  }
  return AllFaces.map(face => cube.faces[face].join('')).join('');
}

// Native renderers draw this compact URFDLB state without a DOM or a second 3D scene.
export const reconStickerPalette = Object.fromEntries(AllFaces.map(face => {
  const key = Face[face] as keyof CubeFaces;
  return [FACE_COLOR_KEY[key][0], CUBE_FILL[key]];
}));

export function reconLineThumbnail(setup: string, label: string, labels: readonly (string | null | undefined)[]) {
  const cross = crossColorFromLabels(labels);
  const pairs = cubeColorGroups(label).map(group => group.colors).filter(colors => colors.length === 2);
  const lastSlot = /\b(?:ZBLS|VLS|WV|SV)\b/i.test(label);
  const set = reconCommentLinks('// ' + label).map(link => link.href.split('/')[3]).find(key => key !== 'f2l')
    ?? (/\bCMLL\b/i.test(label) ? 'cmll' : undefined);
  const plan = set ? cubeThumbParams('3x3', set, { kind: 'raw', tag: '', attrs: {} }) : undefined;
  const top = !lastSlot && (plan?.view === 'oll' || plan?.view === 'pll' || plan?.view === 'plan');
  const state = applyScramble(3, setup);
  const libraryMask = plan?.mask ?? (plan?.view === 'oll' ? Masking.OLL : undefined);
  if (libraryMask && Object.values(Masking).includes(libraryMask as Masking)) {
    const facelets = maskedReconFacelets(setup, state, libraryMask as Masking);
    if (facelets) return { facelets, top, hideGreySides: plan?.hideGreySides };
  }
  const masks: string[] = [];
  if (cross && !lastSlot && !top) {
    const targets = pairs.length ? pairs : /cross|十字/i.test(label) ? [''] : [];
    for (const pair of targets) {
      const orientation = CUBE_ORIENTATIONS.find(({ value }) => {
        const { D, F, R } = orientedFaceColors(value);
        const color = (face: keyof CubeFaces) => FACE_COLOR_KEY[face][0].toUpperCase();
        return color(D) === cross && (!pair || (pair.includes(color(F)) && pair.includes(color(R))));
      });
      if (!orientation) continue;
      const mask = maskedReconFacelets(setup, applyScramble(3, orientation.value), pair ? Masking.PAIR : Masking.CROSS);
      if (mask) masks.push(mask);
    }
  }
  if (masks.length) {
    const facelets = [...masks[0]].map((c, i) => masks.find(mask => mask[i] !== 'd')?.[i] ?? c).join('');
    return { facelets, top };
  }
  const facelets = AllFaces.map(face => state[Face[face] as keyof CubeFaces].map(key => FACE_COLOR_KEY[key][0]).join('')).join('');
  return { facelets, top };
}
