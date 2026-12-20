import assert from 'node:assert/strict';
import { DEFAULT_FTO_EIF_PALETTE as palette } from '@cuberoot/puzzle-render-core/fto-eif-image';
import {
  ftoEifStickerPermutation, ftoEifStickerState, reduceFtoEifAlgorithm,
  type FtoEifStickerKey as Key, type FtoEifStickerState,
} from '@cuberoot/shared/fto-notation';
import { lbtFixed, matchesLbtGoal, validateColbt, validateLbt } from '../../lib/fto-lbt-goal';
import { rotatedSetup, toEif, type SourceCase } from './common';
import { colbtFile, lbtPages } from './lbt-data';
export { verifyLbtPdfs } from './lbt-pdf';

// Same yellow-up, red-front grip for both plates. The COLBT plate alternates
// between red and blue in front, so columns 2 and 4 need an initial Uo'.
const colors = {
  f: palette.f, d: palette.i, l: palette.r, e: palette.d,
  b: palette.b, r: palette.u, u: palette.l, i: palette.e,
};
const ink: Record<string, string> = { y: 'f', r: 'd', s: 'l', b: 'e', w: 'b', g: 'r', o: 'u' };
const view = ftoEifStickerPermutation('Rt Ro Lo');
const lbtKeys = [...'furl'].flatMap(face => [...'123456789'].map(i => view[(face + i) as Key]));
const coKeys = [
  'r5', 'r2', 'r6', 'r7', 'r1', 'r3', 'r4', 'r8', 'r9',
  'd9', 'd8', 'd7', 'd6', 'd5', 'd4', 'd3', 'd2', 'd1',
  'l9', 'l4', 'l8', 'l7', 'l1', 'l3', 'l2', 'l6', 'l5',
  'f9', 'f8', 'f7', 'f6', 'f5', 'f4', 'f3', 'f2', 'f1',
] as const;
const blueGrip = ftoEifStickerPermutation(toEif("Uo'"));
const coBlueKeys = coKeys.map(k => blueGrip[k]);
const corners: Key[][] = [
  ['d1', 'e9', 'b1', 'l5'], ['f1', 'e1', 'u5', 'l1'],
  ['f5', 'i5', 'u9', 'r1'], ['f9', 'd9', 'l9', 'r5'],
];
const centers: Key[] = ['d2', 'e7', 'f2', 'f4', 'f7', 'e2', 'i4', 'd7'];
const alignments = ['', 'F', "F'", 'Fw', "Fw'", 'Fs', "Fs'", 'F Fw', "F' Fw'"];

// Reconstruct only the information guaranteed by the print. No solution
// or generated scramble is consulted until these constraints are fixed.
function readDiagram(diagram: string, co: boolean, blue: boolean, label: string) {
  const keys: readonly Key[] = co ? (blue ? coBlueKeys : coKeys) : lbtKeys;
  assert.match(diagram, /^[.yrsbwgo]{36}$/, label);
  const visible: Partial<FtoEifStickerState> = {};
  keys.forEach((k, j) => { if (diagram[j] !== '.') visible[k] = ink[diagram[j]]; });
  const known: Partial<FtoEifStickerState> = {};
  for (const k of lbtFixed) known[k] = k[0];
  const pair = centers.filter(k => visible[k]);
  assert.deepEqual(pair.map(k => visible[k]).sort(), ['d', 'e'], label);
  for (const k of pair) known[k] = visible[k];

  // The hexagonal view shows three sides of the active corner. Its fourth
  // colour is fixed, even when the white face is turned away from the viewer.
  const active = corners.filter(group => group.filter(k => visible[k]).length >= 3);
  assert.equal(active.length, 1, label);
  const missing = [...'bdel'].find(c => !active[0].some(k => visible[k] === c));
  for (const k of active[0]) known[k] = visible[k] ?? missing;
  assert.deepEqual(active[0].map(k => known[k]).sort(), [...'bdel'], label);

  if (co) {
    // At each remaining corner yellow can occupy only the first two slots.
    // A black triangle in a pictured slot rules that slot out for yellow.
    for (const group of corners) {
      if (group === active[0]) continue;
      const shown = group.filter(k => visible[k] === 'f');
      const candidates = shown.length ? shown : group.slice(0, 2).filter(k => !keys.includes(k));
      assert.equal(candidates.length, 1, label);
      known[candidates[0]] = 'f';
    }
  }
  assert.equal(Object.keys(known).length, co ? 57 : 54, label);
  const picture = { ...known, ...visible };
  const mask = (Object.keys(picture) as Key[]).filter(k => visible[k] || !lbtFixed.includes(k));
  return { known, picture, mask };
}

// The examples below choose the otherwise unspecified top-layer permutation
// to match a grey or orange corner sticker explicitly drawn in these cells.
const examplePrefix: Record<string, string> = { 'LBT-02': 'S', 'LBT-03': "H'", 'CO-06': "H' S" };
const mismatches = new Set(['LBT-70/2', 'CO-11/1', 'CO-12/1']);

type Exclusion = { id: string; source: string; raw: string; reason: 'avoid' | 'orange' | 'mismatch' };

export function lbtAudit() {
  const cases: SourceCase[] = [];
  const excluded: Exclusion[] = [];
  const diagrams = new Map<string, { co: boolean; highlights: Partial<FtoEifStickerState> }>();
  const seen = new Set<string>();
  let ordinal = 0;
  for (const page of lbtPages) {
    const co = page.file === colbtFile;
    const source = page.file + '#' + page.page;
    for (const [index, [diagram, ...printedAlgs]] of page.cells.entries()) {
      const blue = co && index % 2 === 1;
      const n = co ? index + 1 : ordinal++;
      const id = (co ? 'CO-' : 'LBT-') + String(n).padStart(2, '0');
      const label = source + ' ' + id;
      const { known, picture, mask } = readDiagram(diagram, co, blue, label);
      // Keep even the omitted cases available for the offline review. Infer
      // no scramble from a formula which may be wrong for its diagram.
      diagrams.set(id, { co, highlights: Object.fromEntries(mask.map(k => [k, colors[picture[k] as keyof typeof colors]])) });
      const selection = Object.entries(known).sort().join('|');
      assert(!seen.has(selection), 'Duplicate LBT selection ' + label);
      seen.add(selection);
      if (printedAlgs[0] === 'Solved') {
        assert.equal(n, 0);
        assert(matchesLbtGoal(known, '', false), label);
        continue;
      }
      const group = co ? 'colbt' : n < 32 ? 'core' : n < 72 ? 'advanced' : 'rare';
      const reason = page.page === 4 ? 'avoid' : page.orange.includes(index + 1) ? 'orange' : undefined;
      const algs: SourceCase['algs'] = [];
      for (const [option, printed] of printedAlgs.entries()) {
        const prefix = blue ? toEif("Uo'") : '';
        const body = [prefix, toEif(printed)].filter(Boolean).join(' ');
        // Prove that the chosen corner, both selected triangles and every
        // previously completed sticker are restored, for any hidden fill.
        const suffix = alignments.find(move => matchesLbtGoal(known, body + ' ' + move, co));
        assert.equal(suffix === undefined, mismatches.has(id + '/' + (option + 1)), label + ' ' + printed);
        if (reason || suffix === undefined) {
          excluded.push({ id, source, raw: printed, reason: suffix === undefined ? 'mismatch' : reason! });
          continue;
        }
        const eif = (body + ' ' + suffix).trim();
        algs.push({ raw: printed, source, eif, prefix, suffix });
      }
      if (reason || id === 'CO-11' || id === 'CO-12') {
        assert.equal(algs.length, 0, label);
        continue;
      }
      assert(algs.length > 0, label);
      // A concrete legal completion is needed only for the 3D player.
      const setup = reduceFtoEifAlgorithm(toEif(examplePrefix[id] ?? '') + ' ' + rotatedSetup(algs[0].eif));
      assert(setup, label);
      const state = ftoEifStickerState(setup);
      for (const k of Object.keys(picture) as Key[]) assert.equal(state[k], picture[k], label + ' ' + k);
      const validate = co ? validateColbt : validateLbt;
      for (const { raw, eif } of algs) assert(validate(setup, eif), label + ' ' + raw);
      cases.push({ set: 'lbt', id, group, setup, mask, algs, colors });
    }
  }
  assert.equal(seen.size, 112);
  assert.equal(cases.length, 79);
  return { cases, excluded, diagrams };
}

export function lbtCases(): SourceCase[] {
  return lbtAudit().cases;
}
