import { AllFaces, buildSimpleOptions, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { engineHomeSid, VC_FACE_LETTER } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { FM_FIXED_COLOR, FM_IGNORED, FM_REGULAR } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { pieceGroups } from '@/lib/puzzle-image/puzzle-mask';
import { CUBE_FILL } from '@/lib/cube-colors';
import type { PieceFocus, StickerPaint, StickerPaintColor } from './lesson';

export const paintFill = (color: StickerPaintColor) => color === 'gray' ? FM_FIXED_COLOR[FM_IGNORED]! : CUBE_FILL[color];

export function paintOverrides(paint?: StickerPaint): Record<string, string> | undefined {
  return paint && Object.fromEntries(Object.entries(paint).map(([id, color]) => [id, paintFill(color)]));
}

export function createPieceFocus(order: number, colorScheme: string, focusXray = false) {
  const faceSlots = order * order;
  const pieces = pieceGroups('cube', order);
  const faceIndex = new Map<string, number>(VC_FACE_LETTER.map((face, index) => [face, index]));
  const scheme = buildSimpleOptions({ pzl: order, sch: colorScheme }).colorScheme!;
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

  function relocateFocus(focus: PieceFocus, fromSetup: string, toSetup: string): PieceFocus {
    if (!focus.at?.length || fromSetup === toSetup) return focus;
    const before = stickersAt(fromSetup);
    const after = stickersAt(toSetup);
    const selected = new Set(focus.at.map(before));
    const at = pieces.flat().filter(slot => selected.has(after(slot)));
    return { ...focus, at };
  }

  function focusedStickers(setup: string, focus: PieceFocus) {
    const current = focus.at ? stickersAt(setup) : undefined;
    const selected = new Set(current ? focus.at?.map(current) : undefined);
    if (focus.pairedWingsFrom !== undefined && focus.wings !== 'all') {
      const checkpoint = current && focus.pairedWingsFrom === setup ? current : stickersAt(focus.pairedWingsFrom);
      for (const pieces of edgeSlots.values()) {
        const wings = pieces.map(piece => piece.map(checkpoint));
        const first = wings[0];
        if (wings.length < 2 || !wings.every(wing => wing.every((sticker, index) => sticker[0] === first[index][0]))) continue;
        for (const sticker of wings.flat()) selected.add(sticker);
      }
    }

    return new Set(pieces.flatMap(piece => {
      const colors = piece.map(sticker => colorScheme[faceIndex.get(sticker[0])!]);
      const wanted = piece.length === 1 ? focus.centers : piece.length === 2 ? focus.wings : focus.corners;
      const show = wanted === 'all' || piece.some(sticker => selected.has(sticker))
        || wanted?.some(selection => [...selection].every(color => colors.includes(color)));
      return show ? piece : [];
    }));
  }

  function lessonStickering(setup: string, focus: PieceFocus) {
    const visible = focusedStickers(setup, focus);
    return () => (piece: number, face: number) =>
      visible.has(engineHomeSid(piece, face, order)) ? FM_REGULAR : FM_IGNORED;
  }

  function lessonStickerColors(setup: string, focus: PieceFocus, paint?: StickerPaint, hideUnselected = focusXray): string[] {
    const visible = focusedStickers(setup, focus);
    return AllFaces.flatMap(face => Array.from({ length: faceSlots }, (_, index) => {
      const id = VC_FACE_LETTER[face] + index;
      return paint?.[id] ? paintFill(paint[id]) : visible.has(id) ? scheme[face] : hideUnselected ? 'transparent' : paintFill('gray');
    }));
  }

  return { focusXray, focusedStickers, lessonStickering, lessonStickerColors, relocateFocus };
}
