// Solver candidates describe slots in their original solution frame. A user's
// later y regrip changes playback notation, never the identities being tracked.
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { CORNER_FACELET, EDGE_FACELET } from '@cuberoot/shared/cube-facelet';
import { orientedFaceColors, orientationForBottomFace } from '@cuberoot/shared/timer/cube-orientation';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { halfSlotGoal, HALF_SLOT_AUTO, STAGE_SOLVER_FACES, stageSolverSplitLeadingRotations, STAGE_SOLVER_SLOT_LABELS } from '@cuberoot/shared/timer/scramble-variants';
import type { CubeFace } from '../../support/cube-colors';
import { FM_IGNORED, mergeStickeringMaskFns, orientationXform } from './stickering';
import { resolveStageMaskFn } from './vcStageMask';

const slotRotation = { FR: '', FL: 'y', BL: 'y2', BR: "y'" } as const;
const faceAt = (i: number) => 'URFDLB'[Math.floor(i / 9)];
const sameFaces = (a: string, b: string) => a.length === b.length && [...a].every(face => b.includes(face));
type Slot = keyof typeof slotRotation;

export function solverStageMask(stage: string, candidate: { m: string; c: string }, scramble: string, bottom: CubeFace, selection = HALF_SLOT_AUTO) {
  const half = /^half_(x{0,3})cross$/.exec(stage);
  const halfFull = half ? half[1].length : 0;
  const cross = !!half || stage.includes('cross');
  // The restricted solver can start its move sequence with a physical rotation.
  // Its empty slot label and the selected bottom identify the original cross frame.
  const frame = cross && !candidate.c && !stage.startsWith('eo_') && !stage.includes('f2leo')
    ? orientationForBottomFace(bottom) : stageSolverSplitLeadingRotations(candidate.m).lead;
  const inverse = invertMoveString(frame).replaceAll("2'", '2');
  const colors = orientedFaceColors(frame);
  const preset = (name: string, rotation = '') => {
    const orientation = [rotation, inverse].filter(Boolean).join(' ');
    return resolveStageMaskFn(3, name, orientation);
  };
  switch (stage) {
    case 'daisy': return preset('Daisy');
    case 'first_face': return preset('FirstFace');
    case 'first_layer': return preset('fl');
    case 'second_layer': return preset('F2L');
    case 'eo': return preset('EO');
    case 'eoline': return preset('EOline');
    case 'dr': return preset('dr');
    case 'rouxs1': return preset('FirstBlock');
    case 'f2b': return preset('SecondBlock');
    case 'block222': return preset('2x2x2', 'y2'); // Simulator DFR → solver DBL.
    case 'block223': return preset('2x2x3', 'y'); // Simulator front slab → solver left slab.
    case 'fbsquare': return preset(candidate.c.split('-')[0].includes(colors.F) ? 'fb1' : 'fb2');
    case 'htr': return preset('HTR');
    case 'fr':
    case 'htr2': return mergeStickeringMaskFns([preset('corners-only'), preset('edges-only')]);
  }
  if (!cross) return null;
  const masks = [preset('Cross')];
  if (stage.startsWith('eo_')) masks.push(preset('EO'));
  if (stage.includes('f2leo')) masks.push(preset('F2LEdgesEO'));
  if (stage.includes('xxxxcross')) return mergeStickeringMaskFns([...masks, preset('F2L')]);

  let slots = candidate.c.split(/\s+/).filter((s): s is Slot => Object.hasOwn(slotRotation, s));
  const pseudo = stage.startsWith('pseudo');
  const unlabeled = !slots.length && stage.includes('xcross');
  const end = half || unlabeled || (pseudo && slots.length)
    ? toFaceletString(applyScramble(3, scramble + ' ' + candidate.m)) : '';
  const slotColors = (slot: Slot) => [...slot].map(f => colors[f as CubeFace]).join('');
  const solvedPiece = (piece: string) => [...EDGE_FACELET, ...CORNER_FACELET].some(position =>
    sameFaces(position.map(i => end[i]).join(''), piece) &&
    position.every(i => end[i] === end[Math.floor(i / 9) * 9 + 4]));
  if (half) {
    const pieces = STAGE_SOLVER_SLOT_LABELS.map(slot => ({
      slot, edge: solvedPiece(slotColors(slot)), corner: solvedPiece(colors.D + slotColors(slot)),
    }));
    const goal = halfSlotGoal(selection, STAGE_SOLVER_FACES.indexOf(bottom));
    if (!goal) return null;
    const pairs = pieces.filter(p => p.edge && p.corner);
    const required = goal.fixed.map(i => pieces[i]);
    const extras = pieces.filter((p, i) => {
      if (required.includes(p) || (goal.slot !== 4 && goal.slot !== i)) return false;
      const eligible = (goal.kind !== 2 && p.corner) || (goal.kind !== 1 && p.edge);
      return eligible && pairs.filter(pair => pair !== p).length >= halfFull;
    });
    const extra = extras.find(p => p.corner !== p.edge) ?? extras[0];
    const full = [...required, ...pairs.filter(p => p !== extra && !required.includes(p))].slice(0, halfFull);
    for (const p of full) masks.push(preset('xcross', slotRotation[p.slot]));
    if (extra) {
      const pair = preset('xcross', slotRotation[extra.slot]);
      const xf = orientationXform(inverse);
      masks.push((initial, face) => {
        const [, y] = xf.map(initial % 3, Math.floor(initial / 3) % 3, Math.floor(initial / 9), 2);
        return (y === 1 ? extra.edge && goal.kind !== 1 : extra.corner && goal.kind !== 2) ? pair?.(initial, face) ?? FM_IGNORED : FM_IGNORED;
      });
    }
    return mergeStickeringMaskFns(masks);
  }
  if (unlabeled) {
    // Wide/slice solutions may rotate centers on their last move.
    slots = STAGE_SOLVER_SLOT_LABELS.filter(slot =>
      [slotColors(slot), colors.D + slotColors(slot)].every(solvedPiece));
  }
  for (const slot of slots) {
    const pair = preset('xcross', slotRotation[slot]);
    if (!pseudo || !pair) { masks.push(pair); continue; }
    // A pseudo pair's corner and edge may have different home slots. Find
    // the edge attached to this corner at the end of the actual solution.
    const corner = CORNER_FACELET.find(pos => sameFaces(pos.map(i => end[i]).join(''), colors.D + slotColors(slot)));
    const sides = corner?.filter(i => end[i] !== colors.D).map(faceAt).join('');
    const edge = EDGE_FACELET.find(pos => sides && sameFaces(pos.map(faceAt).join(''), sides));
    const partner = STAGE_SOLVER_SLOT_LABELS.find(s => edge && sameFaces(edge.map(i => end[i]).join(''), slotColors(s)));
    const edgeMask = partner && preset('xcross', slotRotation[partner]);
    const xf = orientationXform(inverse);
    masks.push((initial, face) => {
      const [, y] = xf.map(initial % 3, Math.floor(initial / 3) % 3, Math.floor(initial / 9), 2);
      return y === 1 ? edgeMask?.(initial, face) ?? FM_IGNORED : pair(initial, face);
    });
  }
  return mergeStickeringMaskFns(masks);
}
