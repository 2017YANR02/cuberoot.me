import { cubeGeometry, rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type Turn } from './geometry';

/**
 * A reduced even cube in the last layer has an outer sticker and half of
 * each set of paired wings on either side. The same four groups apply to
 * rows and columns. Half-width turns preserve those groups exactly.
 */
export function reducedIndex(i: number, order: number) {
  const band = (x: number) => x === 0 ? 0 : x === order - 1 ? 3 : x < order / 2 ? 1 : 2;
  return 16 * Math.floor(i / (order * order)) + 4 * band(Math.floor(i / order) % order) + band(i % order);
}

function model() {
  const cube = cubeGeometry(4);
  const lookup = new Map(cube.turns.map(t => [t.token, t]));
  const grips = rigidOrientations(cube).map(t => {
    const from = new Uint8Array(96);
    t.to.forEach((v, i) => { from[v] = i; });
    return {
      to: t.to, from,
      colors: applyTurn(cube.solved, t).filter((_, i) => i % 16 === 0),
      faces: t.to.filter((_, i) => i % 16 === 0).map(v => v >> 4),
    };
  });
  const adjustments = ['', 'U', 'U2', "U'"];
  const starts = adjustments.map(token => {
    const state = playTurns(cube, cube.parse(token)).slice();
    // Exchange the two opposite upper edge strips. Odd permutation of
    // the reduced edges is possible on an even order.
    for (const i of [1, 2]) [state[32 + i], state[80 + i]] = [state[80 + i], state[32 + i]];
    return state;
  });
  return { cube, lookup, grips, adjustments, starts };
}

let saved: ReturnType<typeof model> | undefined;
export const evenModel = () => saved ??= model();
export type Grip = ReturnType<typeof model>['grips'][number];

export function inColorFrame(state: Uint8Array, grip: Grip) {
  return Uint8Array.from(grip.to, i => grip.colors[state[i]]);
}

export interface EvenCase {
  shape: number;
  state: Uint8Array;
  physical: Uint8Array;
  grip: Grip;
}

export function evenCases(): EvenCase[] {
  const { starts, grips } = evenModel();
  const byState = new Map<string, EvenCase>();
  for (const [shape, state] of starts.entries()) for (const grip of grips) {
    const physical = inColorFrame(state, grip);
    const key = String.fromCharCode(...physical);
    if (!byState.has(key)) byState.set(key, { shape, state, physical, grip });
  }
  return [...byState.values()];
}

/** A half turn can only carry a sticker to the same or the opposite
 * face. One bit per sticker is therefore a lossless key for this search. */
function keyOf(state: Uint8Array, solved: Uint8Array) {
  let key = '', bits = 0;
  for (let i = 0; i < state.length; i++) {
    bits = 2 * bits + Number(state[i] !== solved[i]);
    if (i % 16 === 15) { key += String.fromCharCode(bits); bits = 0; }
  }
  return key;
}

interface Core { moves: Turn[]; adjustment: number }
let programs: Core[] | undefined;

/** Meet two depth-four searches. No film, scramble or list of example
 * algorithms is consulted. Adjacent turns on one axis are factored out
 * here and restored from intermediate views on larger puzzles below. */
function enumerate() {
  if (programs) return programs;
  const { cube, starts } = evenModel();
  const actions = cube.turns.filter(t => /^(2?[URFDLB]|[URFDLB]w)2$/.test(t.token));
  const axes = actions.map(t => t.spins[0].axis.findIndex(v => v !== 0));
  const table = new Map<string, number[]>();
  const found: Core[] = [];
  const work = Array.from({ length: 4 }, () => new Uint8Array(96));
  function unpack(code: number) {
    const turns: Turn[] = [];
    for (; code; code >>>= 5) turns.push(actions[(code & 31) - 1]);
    return turns;
  }
  function visit(state: Uint8Array, depth: number, code: number, axis: number, adjustment: number) {
    if (adjustment < 0) {
      const key = keyOf(state, cube.solved);
      const list = table.get(key);
      if (list) list.push(code);
      else table.set(key, [code]);
    } else if (depth === 4) {
      const matches = table.get(keyOf(state, cube.solved));
      if (matches) for (const suffix of matches) {
        if (axes[(suffix & 31) - 1] === axis) continue;
        const moves = unpack(code).reverse().concat(unpack(suffix));
        found.push({ moves, adjustment });
      }
    }
    if (depth === 4) return;
    const next = work[depth];
    for (let k = 0; k < actions.length; k++) {
      if (axes[k] === axis) continue;
      const to = actions[k].to;
      for (let i = 0; i < 96; i++) next[to[i]] = state[i];
      visit(next, depth + 1, 32 * code + k + 1, axes[k], adjustment);
    }
  }
  visit(cube.solved, 0, 0, -1, -1);
  for (const adjustment of [0, 2]) visit(starts[adjustment], 0, 0, -1, adjustment);
  return programs = found;
}

export interface Plan {
  moves: Turn[];
  /** At a half turn either of two quarter-turn sweeps may have been filmed. */
  phases: Uint8Array[][];
  /** Index of the phase after each move. */
  boundaries: number[];
}

export function makePlan(start: Uint8Array, moves: Turn[]): Plan {
  const { lookup } = evenModel();
  const phases = [[start]], boundaries = [0];
  let state = start;
  for (const turn of moves) {
    if (turn.token.endsWith('2')) {
      const base = turn.token.slice(0, -1);
      phases.push([applyTurn(state, lookup.get(base)!), applyTurn(state, lookup.get(base + "'")!)]);
    }
    state = applyTurn(state, turn);
    boundaries.push(phases.length);
    phases.push([state]);
  }
  return { moves, phases, boundaries };
}

export function possiblePlans(shape: number) {
  const { cube, adjustments, starts, lookup } = evenModel();
  const plans: Plan[] = [];
  for (const core of enumerate()) {
    const last = adjustments[(core.adjustment + 4 - shape) % 4];
    if (last && core.moves.at(-1)?.token === 'U2') continue;
    const moves = last ? [...core.moves, lookup.get(last)!] : core.moves;
    const plan = makePlan(starts[shape], moves);
    if (plan.phases.at(-1)![0].every((v, i) => v === cube.solved[i])) plans.push(plan);
  }
  return plans;
}

/** A block of several inner layers is often performed by turning the
 * wide block and the outer face separately. Neither ordering changes the
 * endpoint. Score both against the movie before deciding the order. */
export function expandBlocks(plan: Plan) {
  const { lookup } = evenModel();
  let choices: Turn[][] = [[]];
  for (const move of plan.moves) {
    if (!move.token.startsWith('2')) {
      for (const row of choices) row.push(move);
      continue;
    }
    const face = move.token[1];
    const outer = lookup.get(face + '2')!, wide = lookup.get(face + 'w2')!;
    choices = choices.flatMap(row => [[...row, wide, outer], [...row, outer, wide]]);
  }
  return choices.map(row => makePlan(plan.phases[0][0], row));
}

export function backwards(plan: Plan): Plan {
  const { lookup } = evenModel();
  const moves = plan.moves.slice().reverse().map(t => t.token.endsWith('2') ? t : lookup.get(t.inverse)!);
  return makePlan(plan.phases.at(-1)![0], moves);
}

