import { AllFaces, buildSimpleOptions, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { engineHomeSid, VC_FACE_LETTER } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { FM_FIXED_COLOR, FM_IGNORED, FM_REGULAR } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { pieceGroups } from '@/lib/puzzle-image/puzzle-mask';
import { SCHEME, type PieceFocus } from './lesson-data';

const order = 4;
const faceSlots = order * order;
const pieces = pieceGroups('cube', order);
const faceIndex = new Map<string, number>(VC_FACE_LETTER.map((face, index) => [face, index]));
const scheme = buildSimpleOptions({ pzl: order, sch: SCHEME }).colorScheme!;
const edgeSlots = new Map<string, string[][]>();
for (const piece of pieces) {
  if (piece.length !== 2) continue;
  const slots = [...piece].sort();
  const edge = slots.map(slot => slot[0]).join('');
  const wings = edgeSlots.get(edge) ?? [];
  wings.push(slots);
  edgeSlots.set(edge, wings);
}

function stickersAt(setup: string) {
  const cube = new CubeData(order, Object.fromEntries(AllFaces.map(face => [
    face, Array.from({ length: faceSlots }, (_, index) => VC_FACE_LETTER[face] + index),
  ])));
  for (const move of parseAlgorithm(setup)) cube.turn(move);
  return (slot: string): string => cube.faces[faceIndex.get(slot[0])!][Number(slot.slice(1))];
}

export function focusedStickers(setup: string, focus: PieceFocus) {
  const current = focus.at ? stickersAt(setup) : undefined;
  const selected = new Set(current ? focus.at?.map(current) : undefined);
  if (focus.pairedWingsFrom !== undefined && focus.wings !== 'all') {
    const checkpoint = current && focus.pairedWingsFrom === setup ? current : stickersAt(focus.pairedWingsFrom);
    for (const [first, second] of edgeSlots.values()) {
      const wing = first.map(checkpoint);
      const other = second.map(checkpoint);
      if (wing.every((sticker, index) => sticker[0] === other[index][0])) {
        for (const sticker of [...wing, ...other]) selected.add(sticker);
      }
    }
  }

  return new Set(pieces.flatMap(piece => {
    const colors = piece.map(sticker => SCHEME[faceIndex.get(sticker[0])!]);
    const wanted = piece.length === 1 ? focus.centers : piece.length === 2 ? focus.wings : focus.corners;
    const show = wanted === 'all' || piece.some(sticker => selected.has(sticker))
      || wanted?.some(selection => [...selection].every(color => colors.includes(color)));
    return show ? piece : [];
  }));
}

export function lessonStickering(setup: string, focus: PieceFocus) {
  const visible = focusedStickers(setup, focus);
  return () => (piece: number, face: number) =>
    visible.has(engineHomeSid(piece, face, order)) ? FM_REGULAR : FM_IGNORED;
}

export function lessonStickerColors(setup: string, focus: PieceFocus): string[] {
  const visible = focusedStickers(setup, focus);
  return AllFaces.flatMap(face => Array.from({ length: faceSlots }, (_, index) =>
    visible.has(VC_FACE_LETTER[face] + index) ? scheme[face] : FM_FIXED_COLOR[FM_IGNORED]!));
}
