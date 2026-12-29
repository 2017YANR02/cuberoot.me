import { applyMove, FACE_NAMES, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import type { CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { atHome, coordinate, cross, faces, filled, joined, location, slots, stickers, trace, type Slot, type State } from './geometry';

export type Link = { slot: Slot; edge: number };
export type Contact = Link & {
  /** Home colour of the sticker that is on the corner only. */
  extra: CubeFace;
  /** The face it is pointing at NOW, not its home colour. */
  face: CubeFace;
  sticker: string;
  reason: 'joined' | 'one' | 'both' | 'far' | 'flipped';
  turn?: number;
};

export const links: Link[] = slots.flatMap(slot =>
  [slot.edge, ...slot.neighbours].map(edge => ({ slot, edge })));

/** In a joined 1x1x2, two layers contain both pieces. The face carrying
 * the unmatched corner sticker is the only one that can separate them.
 * Reverse a separation: a one-move join must rotate the corner around
 * that SAME sticker, leaving the edge still. Test the three directions
 * against both shared colours. This works for either kind of edge. */
export function unmatched({ slot, edge }: Link) {
  const common = faces(edge);
  return faces(slot.corner).findIndex(colour => !common.includes(colour));
}

export function contact(s: State, link: Link): Contact {
  const { slot, edge } = link;
  const index = unmatched(link);
  const extra = faces(slot.corner)[index];
  const face = location(s, slot.corner)[index];
  const info = { slot, edge, extra, face, sticker: stickers(slot.corner)[index] };
  if (joined(s, slot, edge)) return { ...info, reason: 'joined' };
  const axis = FACE_NAMES.indexOf(face);
  const at = location(s, edge);
  if (at.includes(face)) return { ...info, reason: 'both' };
  if (at.includes(FACE_NAMES[(axis + 3) % 6])) return { ...info, reason: 'far' };
  for (let turn = 3 * axis; turn < 3 * axis + 3; turn++) {
    if (joined(applyMove(s, turn), slot, edge)) return { ...info, reason: 'one', turn };
  }
  return { ...info, reason: 'flipped' };
}

/** Every bottom corner offers exactly three choices. Cover one sticker,
 * and the two remaining colours uniquely identify the partner edge. */
export function partnerFor(slot: Slot, colour: CubeFace) {
  return links.find(b => b.slot === slot && faces(slot.corner)[unmatched(b)] === colour);
}

/** Enumerate opportunities from the scramble before consulting the solver.
 * A two-turn setup must change the relationship: moving both, or neither,
 * cannot bring an impossible one-turn connection within reach. */
export function approaches(s: State, link: Link) {
  const here = contact(s, link);
  if (here.reason === 'joined') return [[]];
  if (here.turn !== undefined) return [[here.turn]];
  const a = location(s, link.slot.corner), b = location(s, link.edge);
  const paths: number[][] = [];
  MOVE_NAMES.forEach((m, i) => {
    const side = m[0] as CubeFace;
    if (a.includes(side) === b.includes(side)) return;
    const { turn } = contact(applyMove(s, i), link);
    if (turn !== undefined) paths.push([i, turn]);
  });
  return paths;
}

export function liveLinks(s: State, only = slots) {
  return links.filter(b => only.includes(b.slot) && joined(s, b.slot, b.edge));
}

/** A local experiment, independent of any full solution. Try the short
 * connections first. If necessary, give one more setup to one piece.
 * At equal distance prefer keeping existing blocks and home edges. */
export function nearbyJoins(s: State, link: Link) {
  let paths = approaches(s, link);
  if (!paths.length) {
    const a = location(s, link.slot.corner), b = location(s, link.edge);
    paths = MOVE_NAMES.flatMap((m, turn) => {
      const side = m[0] as CubeFace;
      if (a.includes(side) === b.includes(side)) return [];
      return approaches(applyMove(s, turn), link).map(rest => [turn, ...rest]);
    });
  }
  return paths;
}

export function connectInThree(s: State, link: Link, preferred: number[] = []) {
  const paths = nearbyJoins(s, link);
  if (paths.length <= 1) return paths[0];
  const existing = liveLinks(s);
  const penalty = (path: number[]) => {
    const frames = trace(s, path).slice(1);
    const end = frames.at(-1)!;
    let value = 0;
    for (const f of frames) for (const b of existing) if (!joined(f, b.slot, b.edge)) value += 2;
    for (const slot of slots) if (filled(s, slot) && !filled(end, slot)) value += 6;
    for (const id of cross) {
      if (atHome(s, id) && !atHome(end, id)) value += 4;
      if (!atHome(s, id) && atHome(end, id)) value -= 1.5;
      if (coordinate(s, id) !== coordinate(end, id)) value += .15;
    }
    if (path.every((m, i) => preferred[i] === m)) value -= 1.75;
    return value + path.filter(m => m >= 15).length * .4;
  };
  return paths.map(moves => ({ moves, score: penalty(moves) })).sort((a, b) => a.score - b.score)[0].moves;
}
