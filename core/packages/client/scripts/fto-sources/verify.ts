import assert from 'node:assert/strict';
import { caseThumbPlan } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { FTO_DRAW_ELEMENTS } from '@cuberoot/puzzle-render-core/fto-draw-elements';
import { DEFAULT_FTO_EIF_PALETTE, FTO_HIDDEN } from '@cuberoot/puzzle-render-core/fto-eif-image';
import { L2C_SECTORS, L2C_SIDES } from '@cuberoot/puzzle-render-core/fto-l2c-diagram';
import {
  ftoEifStickerPermutation, ftoEifStickerState, invertFtoEifAlgorithm,
  isFtoEifSolved, type FtoEifStickerKey as Key, type FtoEifFaceKey as Face,
} from '@cuberoot/shared/fto-notation';
import type { AlgCase } from '@cuberoot/shared/alg-types';
import { validateL2c } from '../../lib/fto-l2c-goal';
import { validateLbt, validateColbt } from '../../lib/fto-lbt-goal';
import { validateOneLookPairs } from '../../lib/fto-pair-goal';
import { strict, toEif, type SourceCase } from './common';
import { geometryCheck } from './geometry';
import { technique } from './methods';
import { recognitionCode, recognitionKey, recognitionMarks, shapeIndex } from '../../lib/fto-recognition';
import { pairShapes } from './pairs';
import type { CatalogRow } from './catalog';

export function thumb(set: string, c: AlgCase) {
  const plan = caseThumbPlan({ puzzle: 'fto', set, sticker: c.sticker, alg: c.algs[0][0].alg, setup: c.setup });
  assert(plan.renderer === 'inline-svg' && plan.svg);
  return plan.svg;
}

/** Read the same SVG consumed by CaseThumb and the PDF exporter. Compare the
 * fills at their actual path positions, without trusting a caption or filename. */
export function verifyDiagram(c: SourceCase, svg: string) {
  const state = ftoEifStickerState(c.setup, (c.colors ?? DEFAULT_FTO_EIF_PALETTE) as Record<Face, string>);
  const label = c.set + '/' + c.id + ' wrong image';
  if (c.set === 'l2c') {
    const paths = new Map(Array.from(svg.matchAll(/data-sticker="(\w+)"[^>]*fill="(#[0-9a-f]+)"/g), m => [m[1], m[2]]));
    assert.equal(paths.size, 18, label);
    for (const k of [...L2C_SECTORS, ...L2C_SIDES]) {
      assert.equal(paths.get(k), c.mask?.includes(k) ? state[k] : '#e7e6e6', label + ' ' + k);
    }
    return;
  }
  const paths = [...svg.matchAll(/<path d="([^"]+)" fill="([^"]+)"/g)];
  assert.equal(paths.length, 73, label);
  const view = ftoEifStickerPermutation(c.set === 'lbt' && c.group !== 'colbt' ? 'Rt Ro Lo' : '');
  const visible = new Set(c.mask);
  FTO_DRAW_ELEMENTS.forEach(({ key, d }, i) => {
    assert.equal(paths[i][1], d, label + ' path ' + key);
    if (key === 'body') return;
    const slot = view[key.toLowerCase() as Key];
    const ink = c.mask && !c.mask.includes(slot) ? FTO_HIDDEN : state[slot];
    assert.equal(paths[i][2], ink, label + ' ' + key + ' = ' + slot);
    // The body and F occlude B in the flat projection. Never hide a marked sticker there.
    if (!key.startsWith('B')) visible.delete(slot);
  });
  assert.equal(visible.size, 0, label + ' hidden ' + [...visible]);
}

export function reaches(c: SourceCase, setup: string, alg: string) {
  strict(setup);
  strict(alg);
  if (!setup.trim() || !alg.trim()) return false;
  if (c.set === 'l2c') return validateL2c(setup, alg);
  if (c.set === 'lbt') return (c.group === 'colbt' ? validateColbt : validateLbt)(setup, alg);
  if (c.set === '1lp') return validateOneLookPairs(setup, alg);
  assert(c.set === '1l3t' || c.set === 'tcp');
  return isFtoEifSolved(setup + ' ' + alg);
}

/** Test the recognition guide separately from the formula cards. Decode the
 * spoken TCP hints from the visible matches, not the printed case name. */
export function verifyRecognition(rows: CatalogRow[], reference: AlgCase) {
  for (const set of ['1lp', '1l3t']) {
    const cases = rows.filter(r => r.set === set).map(r => r.item);
    if (set === '1l3t') cases.push(reference);
    const cards = shapeIndex(set, cases);
    assert.equal(cards.length, 12, set);
    assert.deepEqual(new Set(cards.flatMap(c => c.items.map(([, item]) => item))), new Set(cases), set);
    for (const { letter, number, sticker, setup } of cards) {
      const sheet = pairShapes.find(s => s.id === number)!;
      assert.equal(letter, 'OVQJLWBZSTXY'[pairShapes.indexOf(sheet)]);
      assert.deepEqual(sticker.attrs.mask.split(' ').sort(), sheet.mask, letter);
      const plan = caseThumbPlan({ puzzle: 'fto', set: '1lp', sticker, setup, alg: '' });
      assert(plan.renderer === 'inline-svg');
      verifyDiagram({ id: letter, set, setup, group: letter, algs: [], mask: sheet.mask }, plan.svg);
      if (set !== '1l3t') continue;
      const { highlights } = recognitionMarks(letter);
      const paths = [...recognitionKey(letter, setup).matchAll(/<path d="([^"]+)" fill="([^"]+)"/g)];
      FTO_DRAW_ELEMENTS.forEach(({ key, d }, i) => {
        if (key === 'body') return;
        const slot = key.toLowerCase() as Key;
        assert.equal(paths[i][1], d);
        assert.equal(paths[i][2], highlights[slot] ?? (sheet.mask.includes(slot) ? DEFAULT_FTO_EIF_PALETTE.f : FTO_HIDDEN));
      });
    }
  }
  const last = rows.filter(r => r.set === '1l3t');
  for (const { item, evidence: { id } } of last) {
    const { centers, left, right } = recognitionMarks(id[0]);
    const s = ftoEifStickerState(item.setup);
    const [a, b] = centers.map(k => s[k]);
    const odd = 'OV'.includes(id[0]) ? (a === 'd' && b === 'e') || (a === 'e') !== (b === 'd')
      : !['ed', 'di', 'ie'].includes(a + b);
    const leftMatch = left.every(k => s[k] === s[left[0]]);
    const rightMatch = right.every(k => s[k] === s[right[0]]);
    assert(!(leftMatch && rightMatch), id);
    const position = (edge: Key, top: Key) => s[top] === 'f' ? s[edge] : s[top];
    const blue = position('e2', 'f2') === 'd' ? '左' : position('i4', 'f4') === 'd' ? '右' : '无';
    if ('XY'.includes(id[0]) || ('OV'.includes(id[0]) && odd)) assert.equal(blue, '无', id);
    const hint = (odd ? '奇' : '偶') + blue + (rightMatch ? '右' : leftMatch ? '左' : '无');
    assert.equal(recognitionCode(id), hint, id + ' marked groups');
  }
  const tcp = rows.filter(r => r.set === 'tcp');
  for (const { item, evidence } of tcp) {
    const s = ftoEifStickerState(item.setup);
    const pairs = [s.f1 === s.f2, s.f5 === s.f4, s.d9 === s.d7].filter(Boolean).length;
    assert([0, 1, 3].includes(pairs));
    const hint = (pairs === 1 ? '奇' : '偶')
      + (s.f2 === 'd' ? '左' : s.f4 === 'd' ? '右' : '无')
      + (s.l1 === s.l3 ? '左' : s.r1 === s.r3 ? '右' : '无');
    assert.equal(recognitionCode(evidence.id), hint, evidence.id);
  }
  return { shapes: pairShapes.length, tcp: tcp.length, oneLook: last.length };
}

const sig = (alg: string) => Object.values(ftoEifStickerState(alg)).join('');
export function verifyRows(rows: CatalogRow[]) {
  const engine = geometryCheck();
  const checks = new Map<string, number>();
  const next = new Set(rows.filter(r => r.set === 'tcp').map(r => sig(r.item.setup)));
  const grips = ['', 'Fo', "Fo'"].flatMap(a => ['', 'F', "F'"].map(b => a + ' ' + b));
  let mutations = 0, mismaps = 0;
  try {
    for (const { set, item, evidence: c } of rows) {
      const label = set + '/' + c.id;
      const { setup } = item;
      assert(item.sticker.kind === 'raw' && item.sticker.attrs.code === c.id, label);
      assert.deepEqual(ftoEifStickerState(strict(setup)), ftoEifStickerState(c.setup), label + ' setup');
      engine.verify(setup, label);
      verifyDiagram(c, thumb(set, item));
      const other = rows.find(r => r.set === set && r.evidence.id !== c.id)!;
      assert.throws(() => verifyDiagram(c, thumb(set, other.item)), /wrong image/, label + ' accepted swapped diagram');
      mismaps++;
      const seen = new Set<string>();
      for (const { alg, ftoSources } of item.algs.flat()) {
        assert(ftoSources?.length, label + ' missing credit');
        assert(reaches(c, setup, alg), label + ' does not meet stage goal: ' + alg);
        engine.verify(setup + ' ' + alg, label);
        if (set === '1lp') {
          assert(grips.some(g => next.has(sig(g + ' ' + setup + ' ' + alg))), label + ' is not a TCP position');
        }
        const key = technique(alg).key;
        assert(key && !seen.has(key), label + ' duplicate ' + alg);
        seen.add(key);
        for (const { raw, source, prefix, suffix } of ftoSources) {
          const converted = source.startsWith('LowCubes/') ? strict(raw) : toEif(raw);
          const full = [prefix, converted, suffix].join(' ');
          assert.equal(technique(full).key, key, label + ' source ' + source + ' ' + raw);
          assert(reaches(c, setup, full), label + ' source misses goal: ' + raw);
        }
        const turns = alg.split(' ');
        const idx = turns.findIndex(t => !/[to]/.test(t));
        assert(idx >= 0);
        turns[idx] = invertFtoEifAlgorithm(turns[idx]);
        assert(!reaches(c, setup, turns.join(' ')), label + ' accepted reversed turn: ' + alg);
        mutations++;
        checks.set(set, (checks.get(set) ?? 0) + 1);
      }
      assert(seen.size > 0, label);
    }
    assert.throws(() => toEif('R ?'), /Unknown CIF/);
    assert.throws(() => strict('R ?'), /Unknown EIF/);
    return { checks: Object.fromEntries(checks), mutations, mismaps };
  } finally { engine.dispose(); }
}
