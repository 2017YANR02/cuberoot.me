import { applyMove, INV_MOVE, MOVE_NAMES, formatMoves, parseMoves, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CORNER_STEP, EDGE_STEP } from '@cuberoot/puzzle-solvers/cross-trainer/model';
import { rotateMovesToFrame } from '@cuberoot/shared/timer/scramble-variants';
import { coordinate, cross, slots, type Position, type Slot, type State } from './geometry';

/** Insert a familiar trigger into an independently found shorter plan.
 * On either side of a gap we know where each piece IS and where the remaining
 * suffix NEEDS it. Test the 24-state transforms of the insert, without searching
 * all continuations. The complete candidate is replayed again by the planner. */
export interface Insertion {
  base: string;
  before: number;
  insert: string;
  slot: string;
}

const optionalU = [[], [0], [1], [2]];
const sides = [3, 5, 6, 8, 12, 14, 15, 17];
export const triggers = sides.flatMap(side => [0, 1, 2].map(u => [side, u, INV_MOVE[side]]));
const patterns = [
  ...MOVE_NAMES.map((_, m) => [m]),
  ...optionalU.flatMap(u => triggers.flatMap(trigger => [
    [...u, ...trigger],
    ...[9, 10, 11].map(d => [...u, d, ...trigger, INV_MOVE[d]]),
  ])),
];
function transform(moves: number[], table: readonly Int8Array[]) {
  return Uint8Array.from({ length: 24 }, (_, i) => moves.reduce((p, m) => table[m][p], i));
}
const inserts = patterns.map(moves => ({
  moves, edge: transform(moves, EDGE_STEP), corner: transform(moves, CORNER_STEP),
}));

export function triggerAt(moves: number[], i: number) {
  return sides.includes(moves[i]) && moves[i + 1] < 3 && moves[i + 2] === INV_MOVE[moves[i]];
}

/** Fold touching turns at either insertion boundary. */
export function fold(moves: number[], onFold?: (a: number, b: number, result?: number) => void) {
  const out: number[] = [];
  for (const m of moves) {
    const prev = out.at(-1);
    if (prev === undefined || Math.floor(prev / 3) !== Math.floor(m / 3)) out.push(m);
    else {
      out.pop();
      const power = (prev % 3 + m % 3 + 2) % 4;
      const result = power ? m - (m % 3) + power - 1 : undefined;
      if (result !== undefined) out.push(result);
      onFold?.(prev, m, result);
    }
  }
  return out;
}

/** The solver and practice surface use a bottom-relative frame. Encode
 * follow-up exercises in the original WCA frame, as the timer does. */
export function originalFrame(orientation: string, moves: string) {
  const undo = orientation.split(' ').filter(Boolean).reverse()
    .map(m => m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m + "'").join(' ');
  return rotateMovesToFrame(moves, undo);
}

export function remainingScramble(pos: Position, moves: number[]) {
  const original = originalFrame(pos.orientation, formatMoves(moves));
  return formatMoves(fold([...parseMoves(pos.scramble), ...parseMoves(original)]));
}

/** Two opposite faces commute. The solver canonicalizes their order for
 * pruning. Show the move that makes a pair visible FIRST if that helps. */
export function commute(moves: number[]) {
  const options: number[][] = [];
  for (let i = 1; i < moves.length; i++) {
    if (Math.abs(Math.floor(moves[i] / 3) - Math.floor(moves[i - 1] / 3)) !== 3) continue;
    const swapped = moves.slice();
    swapped[i - 1] = moves[i];
    swapped[i] = moves[i - 1];
    options.push(swapped);
  }
  return options;
}

export interface Detour {
  kind: 'split' | 'setup';
  from: number;
  base: string;
  ordinary: number;
  slot: Slot;
  changed: number[];
  plain: State;
}

/** Can the student first plan one ordinary turn? A half turn can be split
 * by U, or a side turn surrounded by a U setup and its undo. Compare both
 * routes right where they rejoin. The suffix is a bijection, so a mismatch
 * here proves that the same piece would miss its home at the very end. */
export function findDetour(states: State[], moves: number[], targets: Slot[]): Detour | undefined {
  for (let i = 0; i + 2 < moves.length; i++) {
    const m = moves[i], mid = moves[i + 1], last = moves[i + 2];
    const split = sides.includes(m) && mid < 3 && m === last;
    const setup = m < 3 && sides.includes(mid) && INV_MOVE[m] === last;
    if (!split && !setup) continue;
    const ordinary = split ? Math.floor(m / 3) * 3 + 1 : mid;
    // U' R' U R is a setup followed by a normal three-move insert.
    // Substituting R' for the first three turns would manufacture R' R
    // as the "original" cross. Do not explain a cancelling skeleton.
    const sameFace = (x: number) => Math.floor(x / 3) === Math.floor(ordinary / 3);
    if (sameFace(moves[i - 1]) || sameFace(moves[i + 3])) continue;
    const plain = applyMove(states[i], ordinary);
    const different = (id: number) => coordinate(plain, id) !== coordinate(states[i + 3], id);
    if (cross.some(different)) continue;
    const missed = targets.filter(slot => different(slot.edge) || different(slot.corner));
    if (missed.length !== 1) continue;
    const slot = missed[0];
    const changed = [slot.edge, slot.corner].filter(different);
    const simpler = [...moves.slice(0, i), ordinary, ...moves.slice(i + 3)];
    return { kind: split ? 'split' : 'setup', from: i, base: formatMoves(simpler), ordinary, slot, changed, plain };
  }
}

export function extendPlan(
  base: { moves: number[]; states: State[]; targets: Slot[] }, maxLength: number,
  emit: (moves: number[], targets: Slot[], proof: Insertion) => void,
) {
  const { moves, states, targets } = base;
  const open = slots.filter(x => !targets.includes(x));
  let needed = solvedCubie();
  for (let gap = moves.length; gap >= 0; gap--) {
    const here = states[gap];
    const locked = [...cross, ...targets.map(x => x.edge)].map(id => coordinate(here, id));
    const corners = targets.map(x => coordinate(here, x.corner));
    const aims = open.map(slot => ({
      slot, edge: coordinate(here, slot.edge), corner: coordinate(here, slot.corner),
      wantEdge: coordinate(needed, slot.edge), wantCorner: coordinate(needed, slot.corner),
    })).filter(g => g.edge !== g.wantEdge || g.corner !== g.wantCorner);
    for (const insert of inserts) {
      if (!aims.length) break;
      // The base already solves the cross and any locked pair. The insert
      // may temporarily move them but must return them to this exact frame.
      if (locked.some(c => insert.edge[c] !== c) || corners.some(c => insert.corner[c] !== c)) continue;
      for (const goal of aims) {
        if (insert.edge[goal.edge] !== goal.wantEdge || insert.corner[goal.corner] !== goal.wantCorner) continue;
        const route = fold([...moves.slice(0, gap), ...insert.moves, ...moves.slice(gap)]);
        if (route.length > maxLength) continue;
        emit(route, [...targets, goal.slot], {
          base: formatMoves(moves), before: gap, insert: formatMoves(insert.moves), slot: goal.slot.name,
        });
      }
    }
    if (gap) needed = applyMove(needed, INV_MOVE[moves[gap - 1]]);
  }
}
