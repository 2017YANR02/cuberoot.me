import { applyMove, applySequence, FACE_NAMES, formatMoves, invertSequence, INV_MOVE, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { elbowAt, type Elbow } from './elbow';
import { complete, crossHome, faces, filled, joined, location, position, slots, stateAfter, type Bottom, type Position } from './geometry';
import { originalFrame, triggers } from './insertions';
import { spotFrom, type Opportunity } from './opportunities';
import { orderPuzzle, type OrderPuzzle } from './order';
import { inspect } from './planner';

export type IntactPair = Omit<OrderPuzzle, 'kind' | 'kept' | 'added'> & { kind: 'direct' | 'early' };
export type Challenge =
  | { pos: Position; spot: Opportunity }
  | { pos: Position; elbow: Elbow }
  | { pos: Position; order: OrderPuzzle | IntactPair };

/** A shared seed recreates the exercise, never the student's answers.
 * Each item is a small legal practice position, not a competition draw. */
export function challengeSet(seed: number, bottom: Bottom): Challenge[] {
  let state = seed >>> 0;
  const draw = (size: number) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor(state / 0x100000000 * size);
  };
  const orientation = position('', bottom).orientation;
  const start = (moves: number[]) => position(originalFrame(orientation, formatMoves(moves)), bottom);

  // Different puzzles from the lesson. Never rely on the exact solver or
  // a remembered answer. Include a working corner and a plausible decoy.
  function recognition(aim: 'pair' | 'pillar'): Challenge {
    for (let attempt = 0; attempt < 40; attempt++) {
      const moves: number[] = [];
      for (let i = 0; i < 18; i++) {
        const prev = i ? Math.floor(moves[i - 1] / 3) : 6;
        const n = draw(i ? 15 : 18);
        moves.push(n >= prev * 3 ? n + 3 : n);
      }
      const pos = start(moves);
      if (complete(pos.start, 1)) continue;
      const spot = spotFrom(pos.start, aim);
      const n = spot.picks.filter(p => p.moves.length).length;
      if (n && n < spot.picks.length) return { pos, spot };
    }
    // A single separation of a known pair always gives a reversible
    // example even when a series of random positions lacks this skill.
    const pos = start([aim === 'pair' ? 9 : 3]);
    return { pos, spot: spotFrom(pos.start, aim) };
  }

  // Mix positive and negative cases. When two pieces already travel
  // together, borrowing a space or delaying alignment can be harmful.
  // Generate backwards, then prove the difference by playing both orders.
  function judgement(borrow: boolean): Challenge {
    const intact = draw(2) === 1;
    const index = draw(triggers.length * 3);
    for (let i = 0; i < triggers.length * 3; i++) {
      const at = (index + i) % (triggers.length * 3);
      const insert = triggers[Math.floor(at / 3)], d = 9 + (at % 3);
      const normal = borrow ? insert : [d, ...insert];
      const alternate = borrow ? [d, ...insert, INV_MOVE[d]] : [...insert, d];
      const [right, plain] = intact ? [normal, alternate] : [alternate, normal];
      const setup = invertSequence(right);
      const before = stateAfter(formatMoves(setup));
      const miss = applySequence(before, plain);
      if (crossHome(miss).length !== 4) continue;
      for (const slot of slots) {
        if (filled(before, slot) || filled(miss, slot)) continue;
        const plan = inspect(before, right, [slot]);
        if (!plan) continue;
        if (intact) {
          if (!joined(before, slot) || !location(before, slot.corner).includes('U')
            || !location(before, slot.edge).includes('U')) continue;
          return { pos: start(setup), order: {
            kind: borrow ? 'direct' : 'early', slot, before, right, plain, bottom: d, from: 0,
            after: plan.states.at(-1)!, miss, aligned: crossHome(before).length,
          } };
        }
        const order = orderPuzzle(plan);
        if (order?.from === 0 && order.kind === (borrow ? 'borrow' : 'wait')) {
          return { pos: start(setup), order };
        }
      }
    }
    throw new Error('No verified insertion for this lesson');
  }
  // Keep the original four positions stable for shared challenges.
  const pair = recognition('pair'), pillar = recognition('pillar');
  const keyhole = judgement(true), delay = judgement(false);
  return [pair, pillar, rightAngle(draw, start), keyhole, delay];
}

/** Positive and negative Ls have the same number of turns. To tilt
 * one, open two adjacent faces, then look for a third turn which joins
 * both edges with the common colour facing the wrong centre. */
function rightAngle(draw: (n: number) => number, start: (moves: number[]) => Position): Challenge {
  const slot = slots[draw(slots.length)];
  const axes = faces(slot.corner).map(f => 3 * FACE_NAMES.indexOf(f));
  const carrier = axes.splice(draw(3), 1)[0];
  if (draw(2)) axes.reverse();
  const tilted = draw(2) === 1;
  const choices: number[][] = [];
  if (tilted) {
    for (const open of [axes[0], axes[0] + 2]) for (let n = 0; n < 3; n++) {
      const next = axes[1] + n, s = applySequence(solvedCubie(), [open, next]);
      for (let last = 0; last < 18; last++) {
        if (Math.floor(last / 3) === Math.floor(next / 3)) continue;
        const l = elbowAt(applyMove(s, last), slot);
        if (l && l.colour === FACE_NAMES[carrier / 3] && l.face !== l.colour) choices.push([open, next, last]);
      }
    }
  } else {
    choices.push([carrier + draw(3)]);
  }
  if (!choices.length) throw new Error('No verified L for this slot');
  const moves = choices[draw(choices.length)].slice();
  let state = applySequence(solvedCubie(), moves);
  // Hide the construction. Move unrelated layers or rotate the whole
  // L, never solve it or pick up an extra bond by accident.
  for (let turn = moves.length; turn < 12; turn++) {
    const offset = draw(18);
    const last = Math.floor(moves.at(-1)! / 3);
    for (let i = 0; i < 18; i++) {
      const move = (offset + i) % 18;
      if (Math.floor(move / 3) === last) continue;
      const after = applyMove(state, move), l = elbowAt(after, slot);
      if (!l || l.solved || l.colour !== FACE_NAMES[carrier / 3] || (l.direct === undefined) !== tilted) continue;
      moves.push(move);
      state = after;
      break;
    }
  }
  const pos = start(moves);
  const elbow = elbowAt(pos.start, slot);
  if (!elbow || elbow.solved || (elbow.direct === undefined) !== tilted) throw new Error('Invalid L exercise');
  return { pos, elbow };
}
