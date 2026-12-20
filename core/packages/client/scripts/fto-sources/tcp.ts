import assert from 'node:assert/strict';
import {
  ftoEifStickerPermutation, ftoEifStickerState, isFtoEifSolved,
  type FtoEifStickerKey as Key,
} from '@cuberoot/shared/fto-notation';
import { TCP_YELLOW } from '../../lib/fto-pair-goal';
import { rotatedSetup, toEif, type SourceCase } from './common';

// Rows of 一图流速通 FTO-TCP 5.0 and page 1 of Hakuken's TCP respectively.
// Case IDs transcribe the original even/odd and left/right recognition codes,
// with the mapping in FTO-1L3T-命名系统介绍.jpg. Keep both credits on overlap.
export const tcpRows: [string, string[], string[]][] = [
  ['Ts0', ['H S'], ['H S', "{U,BR} BLw' B S R B'", "{U,BL} H' S'", '{U,BL} S H']],
  ['Ts+', ["{R,BR} (R' U' R Rw' U') (R U R' Rw U)"], ["{R,BR} R' U' Rw' R U' R U Rw R' U"]],
  ['Ts-', ["{L,U} (R U R' Rw U) (R' U' R Rw' U')"], ["{L,U} R U Rw R' U R' U' Rw' R U'"]],
  ['Tc0', ["{B,U} U' R' D (R' U R D') R"], ["{B,U} U' R' D R' U R D' R"]],
  ['Tc+', ['Uo S', "H'"], ["H'", '{U,BR} S', "{U,BL} L' B L B'"]],
  ['Tc-', ["{B,U} U' (R U R D) (R' U' R D') R' U R'", "[U] S U' S' U S'"], ["{B,U} U' R U R D R' U' R D' R' U R'"]],
  ['Ta0', ["{B,BL} U R D' (R U' R' D) R'"], ["{B,BL} U R D' R U' R' D R'", "[U'] {L,U} R' D R' U' R D' R U"]],
  ['Ta+', ["{B,BL} U (R' U' R' D') (R U R' D) R U' R", "[U'] S' U S U' S"], ["{B,BL} U R' U' R' D' R U R' D R U' R"]],
  ['Ta-', ["Uo' S'", 'Uo H'], ["{U,BL} S'", '{U,BR} H', "B L' B' L"]],
  ['Tb0', ["{B,BR} (R' U' R D') (R U' R' D) (R' U' R)"], ["{B,BR} R' U' R D' R U' R' D R' U' R", "[U'] {F,BR} R' B U H' U' R B'", "[U] {F,BR} B R' U' H U B' R"]],
  ['Tb+', ["{R,BR} U (Rw' U' R U) (Rw R2' U' R)"], ["{R,BR} U Rw' U' R U Rw R2' U' R"]],
  ['Tb-', ["{L,U} U' (Rw U R' U') (R2 Rw' U R')"], ["{L,U} U' Rw U R' U' Rw' Rw U R'"]],
  ['Tr0', ["[U] {B,BL} R D (R' U R D') R U' R"], ["[U] {B,BL} R D R' U R D' R U' R", "{L,U} R U' R2' D' R U R' D R"]],
  ['Tr+', ["{L,U} R' D (R2 U' R2' D) (R U R' D) R", "Uo S {R,F} Rw U R' U' Rw' R U R U' R'"], ["[U] {B,BL} R D R' U R D R2' U' R2 D R'", "{L,U} R' D R2 U' R2' D R U R' D R"]],
  ['Tr-', ["{L,U} U' D (R' U R D') {F,D} S", "[U] L BLw' U' S U BLw L'"], ["{L,U} U' D R' U R D' {L,D} R' U R U'", "[U] {F,BR} B R' U' S U R B'", "[U] L BLw' U' S U BLw L'", "[U] R U R' L R L' U' R B' R B"]],
  ['Tl0', ["[U'] {B,U} R' D' (R U' R' D) R' U R2"], ["[U'] {B,U} R' D' R U' R' D R2 U R'"]],
  ['Tl+', ["{R,BR} U D' (R U' R' D) {BR,F} H", "[U'] Uo' L BLw' U S' U' BLw L'"], ["{R,BR} U D' R U' R' D {BR,F} R B' R' B", "[U'] {BL,F} B R' U S' U' R B", "[U'] {U,BL} L BLw' U S' U' BLw L'", "[U'] {U,BL} R' U' R B' R' B U R' L R' L'"]],
  ['Tl-', ["[U'] {B,U} R' D' (R U' R' D') (R' U R D') R", "Uo H {R,F} Rw U R' U' Rw' R U R U' R'"], ["[U'] {B,U} R' D' R U' R' D' R' U R D' R", "[U] {R,BR} R' U R Rw' U' R U Rw' U' R U Rw' R U'"]],
];

// The three centres and three corners read independently from the diagrams.
// For each triple, read back left, back right, then front. The other sticker
// colors of a corner follow from its orientation and the fixed edge frame.
export const centers: Record<string, string> = { s: 'eid', c: 'ide', a: 'dei', b: 'ied', r: 'edi', l: 'die' };
export const corners: Record<string, string> = { '0': 'eid', '+': 'ide', '-': 'dei' };
const sources = ['一图流速通FTO-TCP-5.0.jpg', "Hakuken's TCP - TCP.pdf#1"];

// Side stickers in the three corner arrangements, read from the diagrams.
// Build a complete independent target before consulting any of the solutions.
const sides: Record<string, string> = { '0': 'lruulr', '+': 'ulrrul', '-': 'rullru' };
const keys: Key[] = ['f2', 'f4', 'd7', 'f1', 'f5', 'd9', 'u5', 'u9', 'l1', 'r1', 'l9', 'r5'];
export function tcpDiagram(id: string) {
  assert.match(id, /^T[scabrl][0+-]$/);
  const state = ftoEifStickerState('');
  const active = centers[id[1]] + corners[id[2]] + sides[id[2]];
  for (const key of TCP_YELLOW) state[key] = 'f';
  keys.forEach((key, i) => { state[key] = active[i]; });
  return state;
}

// These three printed alternatives fail even with final face alignment.
// Preserve the originals above for audits, but never offer them for practice.
const rejected = new Set(['Tb-:1:0', 'Tr0:1:1', 'Tl+:1:1']);
export const tcpExcluded: { id: string; source: string; raw: string; reason: 'mismatch' }[] =
  tcpRows.flatMap(([id, poster, pdf]) => [poster, pdf].flatMap((group, i) =>
    group.flatMap((raw, j) => rejected.has([id, i, j].join(':'))
      ? [{ id, source: sources[i], raw, reason: 'mismatch' as const }] : [])));
const finalTurn = ['', ...['F', 'U', 'L', 'R', 'Bl', 'Br', 'B', 'D'].flatMap(m => [m, m + "'"])];

export function tcpCases(): SourceCase[] {
  return tcpRows.map(([id, poster, pdf]) => {
    const algs: SourceCase['algs'] = [];
    const state = tcpDiagram(id);
    for (const [i, group] of [poster, pdf].entries()) {
      for (const [j, raw] of group.entries()) {
        const body = toEif(raw);
        const key = [id, i, j].join(':');
        // Some print rows leave a final alignment to the reader. Test all
        // stickers after applying the printed moves to the source diagram.
        const suffix = finalTurn.find(turn => {
          const moved = ftoEifStickerPermutation(body + ' ' + turn);
          return (Object.keys(moved) as Key[]).every(k =>
            state[moved[k]] === state[moved[(k[0] + '1') as Key]]);
        });
        assert.equal(suffix === undefined, rejected.has(key), key + ' ' + raw);
        if (suffix !== undefined) algs.push({ raw, source: sources[i], eif: [body, suffix].filter(Boolean).join(' '), suffix });
      }
    }
    assert(algs.length > 0);
    const setup = rotatedSetup(algs[0].eif);
    assert.deepEqual(ftoEifStickerState(setup), state, id + ' player setup vs. diagram');
    for (const { eif, raw } of algs) assert(isFtoEifSolved(setup + ' ' + eif), id + ' ' + raw);
    return { set: 'tcp', id, group: 'sca'.includes(id[1]) ? 'Even' : 'Odd', setup, algs };
  });
}
