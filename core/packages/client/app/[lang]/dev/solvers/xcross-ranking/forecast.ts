import { applySequence, MOVE_NAMES, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { allPieces, atHome, coordinate, cornerBase, cross, isCorner, location, stickers, type Position, type State } from './geometry';
import { colorName, pieceName, place, side, type Translate } from './explain';
import type { Plan } from './planner';
import type { Beat } from './decisions';
import { watch } from './observe';

const solved = solvedCubie();
const homeStickers = new Map(allPieces.flatMap(id => stickers(id).map(sid => [sid, id] as const)));

// This game asks for a space, so any exposed sticker of the occupant
// counts. A flipped edge at the right space is a separate orientation clue.
export const space = (s: State, id: number) => isCorner(id)
  ? cornerBase + Math.floor(coordinate(s, id) / 3) : Math.floor(coordinate(s, id) / 2);
export const spaceName = (index: number, t: Translate) => place(solved, index, t);
export function tappedSpace(s: State, sid?: string) {
  const id = sid ? homeStickers.get(sid) : undefined;
  return id === undefined ? undefined : space(s, id);
}

export type Prediction = { beat: Beat; piece: number; answer: number; options: number[]; visible: number[] };

/** Prefer the passenger that matters for the next connection, not just
 * the cross edge that is about to drop. No new search is needed. */
export function predictions(p: Plan, beats: Beat[], notes?: { watch?: number[] }[]) {
  const rounds: Prediction[] = [];
  for (const [index, beat] of beats.entries()) {
    const { from, to, moves } = beat;
    const before = p.states[from], after = p.states[to];
    const ids = watch(p, beat, notes?.[index]?.watch);
    const pair = p.bonds.find(b => b.from > from && b.from <= to);
    const connected = pair ? [pair.slot.corner, pair.edge] : [];
    const split = beat.aim === 'split' && beat.slot ? [beat.slot.corner, beat.slot.edge] : [];
    const candidates = [...split, ...connected, ...ids, ...cross, ...p.targets.flatMap(s => [s.corner, s.edge])];
    const piece = candidates.find(id => space(before, id) !== space(after, id));
    if (piece === undefined) continue;
    const answer = space(after, piece);
    // A changed power is a mistake students can make in their heads.
    // Try the last moving face first, then earlier ones if necessary.
    const wrong = new Set<number>();
    for (let i = moves.length - 1; i >= 0 && wrong.size < 2; i--) {
      if (space(p.states[from + i], piece) === space(p.states[from + i + 1], piece)) continue;
      for (let alt = 1; alt <= 2; alt++) {
        const other = moves.slice();
        other[i] = moves[i] - moves[i] % 3 + (moves[i] + alt) % 3;
        const spot = space(applySequence(before, other), piece);
        if (spot !== answer) wrong.add(spot);
      }
    }
    const options = [...wrong].slice(0, 2);
    const seed = (coordinate(before, piece) * 5 + index + moves[0]) % 3;
    options.splice(seed, 0, answer);
    const visible = [...new Set([piece, ...connected, ...ids])];
    rounds.push({ beat, piece, answer, options, visible });
  }
  return rounds;
}

export function forecastHint(pos: Position, p: Plan, round: Prediction, t: Translate) {
  const { piece, beat: { from, moves } } = round;
  const i = moves.findIndex((_, i) => space(p.states[from + i], piece) !== space(p.states[from + i + 1], piece));
  const m = MOVE_NAMES[moves[i]];
  const start = p.states[from + i];
  const face = location(start, piece).find(f => f === m[0])!;
  const color = colorName(pos, face, t);
  const skipped = i ? t(`前 ${i} 步没碰它。`, i === 1 ? 'The first move leaves it still. ' : `The first ${i} moves leave it still. `) : '';
  return skipped + t(`正对${color}色中心看。${m} 会把这块${['顺时针转一格', '转到对面', '逆时针转一格'][moves[i] % 3]}。`,
    `Look straight at the ${color} centre. ${m} takes this piece ${['a quarter turn clockwise', 'halfway around', 'a quarter turn counterclockwise'][moves[i] % 3]}.`);
}

export function forecastWhy(pos: Position, p: Plan, round: Prediction, t: Translate) {
  const { piece, beat: { from, to, moves } } = round;
  const after = p.states[to];
  const last = moves.findLastIndex((_, i) => space(p.states[from + i], piece) !== space(p.states[from + i + 1], piece));
  const move = MOVE_NAMES[moves[last]];
  const fromWhere = place(p.states[from + last], piece, t);
  const toWhere = place(after, piece, t);
  const reason = t(`${move} 把它从${fromWhere}带到${toWhere}。`, `${move} takes it from the ${fromWhere} to the ${toWhere}. `);
  if (last + 1 < moves.length) {
    const rest = moves.slice(last + 1).map(m => MOVE_NAMES[m]).join(' ');
    return reason + t(`之后的 ${rest} 碰不到它。`, `The remaining ${rest} leaves it there.`);
  }
  const bond = p.bonds.find(b => b.from === to && (b.slot.corner === piece || b.edge === piece));
  if (bond) {
    const other = pieceName(pos, bond.edge === piece ? bond.slot.corner : bond.edge, t);
    return reason + t(`现在它和${other}连在一起了。`, `It now joins the ${other}.`);
  }
  const one = p.targets.find(s => s.corner === piece || s.edge === piece);
  if (one && atHome(after, piece)) {
    const name = side(one.name, t);
    return reason + t(`它回到了${name}槽。`, `It is home in the ${name} slot.`);
  }
  return reason.trim();
}
