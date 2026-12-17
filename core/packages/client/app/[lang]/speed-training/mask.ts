import { FACE } from '@cuberoot/puzzle-render-core/engine/define';
import { FM_DIM, FM_REGULAR } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { resolveStageMaskFn, stageStickerColors } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { CUSTOM_STICKERING, customMaskFn, paintSids, pieceSids } from '@/components/sim-embed/customStickering';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@/lib/cube-colors';
import { formatMask } from '@/lib/puzzle-image/mask-core';
import { buildSimQuery } from '@/lib/sim-recon-link';
import { checkTurns, type Question } from '@cuberoot/shared/speed-training';
import { createPieceFocus } from '../tutorial/components/course-template/piece-focus';

const pieces = createPieceFocus(3, 'wrgyob');
const masks = new WeakMap<Question, ReturnType<typeof createMask>>();

/** Turn /sim presets into portable home-sticker IDs. Camera movements and
 * inspection rotations must never change which physical pieces are visible. */
function preset(name: 'Cross' | 'OLL' | 'F2LPair' | 'F2LOverview') {
  const mask = resolveStageMaskFn(3, name, 'z2')!;
  const shown: string[] = [];
  const dim: string[] = [];
  for (let piece = 0; piece < 27; piece++) {
    for (const sid of pieceSids(piece, 3)) {
      const style = mask(piece, FACE[sid[0] as CubeFace]);
      if (style === FM_REGULAR) shown.push(sid);
      // Only the yellow stickers are needed to recognise an OLL.
      if (style === FM_DIM && name !== 'OLL') dim.push(sid);
    }
  }
  return dim.length ? paintSids(formatMask(shown), dim, 'dim') : formatMask(shown);
}

/** A legal solution can still damage an unrelated, greyed-out slot. In an
 * incorrect replay reveal the pair to check, using the centres in the original
 * grip. This is a presentation copy and never changes the goal or grading. */
export function reviewPosition(q: Question, moves: string): Question {
  const { missingSlot, checkBase } = checkTurns(q, moves);
  if (checkBase && q.goal === 'oll') {
    return { ...q, angle: 'bottom', focus: { wings: ['w'] } };
  }
  if (!missingSlot) return q;
  const centres = applyScramble(3, q.setup);
  const colour = (face: CubeFace) => CUBE_COLOR_LETTER_FOR_FACE[centres[face][4]].toLowerCase();
  const down = colour('D');
  const side = [colour(missingSlot[0] as CubeFace), colour(missingSlot[1] as CubeFace)].join('');
  const angle = { FL: 'left', FR: undefined, BL: 'backLeft', BR: 'backRight' } as const;
  return {
    ...q, angle: angle[missingSlot], slots: [missingSlot],
    focus: { wings: [down, side], corners: q.goal === 'half' ? [] : [down + side] },
  };
}

function encode(q: Question) {
  if (q.goal === 'oll' && !q.focus) return preset('OLL');
  const edges = q.focus?.wings.join(' ');
  const corners = q.focus?.corners?.join(' ');
  if (edges === 'w' && !corners) return preset('Cross');
  if (edges === 'w og' && corners === 'wog') return preset('F2LPair');
  if (edges === 'w rg og ob rb' && corners === 'w') return preset('F2LOverview');
  return formatMask(pieces.focusedStickers(q.setup, { centers: 'all', ...q.focus }));
}

function createMask(q: Question) {
  const encoded = encode(q);
  const mask = customMaskFn(3, encoded)!;
  return { encoded, stickerColors: stageStickerColors(3, mask), atStep: () => mask };
}

export function questionMask(q: Question) {
  const cached = masks.get(q);
  if (cached) return cached;
  const mask = createMask(q);
  masks.set(q, mask);
  return mask;
}

export function simulatorLink(q: Question, moves: string) {
  const params = new URLSearchParams(buildSimQuery('3', q.setup, moves));
  params.set('stickering', CUSTOM_STICKERING);
  params.set('stickeringMask', questionMask(q).encoded);
  return '/sim?' + params;
}
