import { parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { blueScramble } from './drills';
import { cross, filled, joined, position, slots, trace, type State } from './geometry';

// /recon/3078, Deqing Winter 2026, round 2, solve 1. Keep the published
// notation separate from its fixed-centre equivalent.
export const recorded = "x R U' r' R' D R' F R U L' D";
export const firstEight = "R F' L' R' D R' F R";
export const lastTwo = "L' D";
export const nextSix = "L U' L' L' U' L";
export const actions = ['', 'U', 'U2', "U'"] as const;
export type Action = typeof actions[number];
export const deqing = { pos: position(blueScramble, 'Y'), stage: 1 as const };
const slot = (name: string) => slots.find(s => s.name === name)!;
export const redGreen = slot('FR'), blueOrange = slot('BL'), blueRed = slot('BR'), greenOrange = slot('FL');
export const crossAndSlot = [...cross, redGreen.edge, redGreen.corner];
export const freePairs = (s: State) => slots.filter(x => !filled(s, x) && joined(s, x));

/** Only the U-layer decision varies. Do not give the shorter branch an
 * optimised continuation. The question is whether these very same two
 * insertions still work, not which route wins over all continuations. */
export function deqingLine(action: Action) {
  const moves = parseMoves([firstEight, action, lastTwo, nextSix].filter(Boolean).join(' '));
  const states = trace(deqing.pos.start, moves);
  const atCross = moves.length - 6;
  const stops = [0, 4, 5, 8, atCross - 1, atCross, atCross + 3, atCross + 6];
  const points = stops.map(i => states[i]);
  return { moves, states, stops, points };
}
