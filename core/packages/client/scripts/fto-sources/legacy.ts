import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ftoEifStickerState, invertFtoEifAlgorithm, isFtoEifSolved } from '@cuberoot/shared/fto-notation';
import { strict } from './common';
import { priorCases, type CatalogRow } from './catalog';
import { geometryCheck } from './geometry';
import { thumb, verifyDiagram } from './verify';

/** These three pre-existing groups have no new source files. Read them
 * independently of the generated SQL, with the two prior setup fixes. */
export function legacyCases(baseline: string, migrations: string) {
  const result: CatalogRow[] = [];
  for (const set of ['pf', 'tl', 'lt']) {
    const cases = priorCases(baseline, set);
    const correction = set === 'pf' ? '0157_fix_fto_pair_formation_setups.sql'
      : set === 'tl' ? '0159_fix_fto_top_layer_setups.sql' : null;
    if (correction) {
      const text = readFileSync(join(migrations, correction), 'utf8');
      const fixes: { name: string; setup: string }[] = JSON.parse(text.split('$fto_' + set + '_stage_setups$')[1]);
      assert.equal(fixes.length, cases.length);
      for (const c of cases) {
        c.setup = fixes.find(f => f.name === c.name)!.setup;
        c.algs[0][0].setup = c.setup;
      }
    }
    for (const item of cases) {
      assert.equal(item.algs.flat().length, 1);
      const { name: id, setup, position } = item;
      const entry = item.algs[0][0];
      assert.equal(entry.setup, setup, id);
      assert(entry.source, id);
      result.push({ set, item, position, evidence: {
        set, id, group: set, setup, algs: [{ raw: entry.alg, eif: entry.alg, source: entry.source }],
      } });
    }
  }
  assert.equal(result.length, 18);
  return result;
}

/** The next stage's first case defines the required intermediate position.
 * A mere full solve would give PF and TL false positives. */
export function reachesLegacy(row: CatalogRow, alg: string, legacy: CatalogRow[]) {
  if (!alg.trim()) return false;
  const end = strict(row.item.setup + ' ' + alg);
  if (row.set === 'lt') return isFtoEifSolved(end);
  const target = legacy.find(r => r.item.name === (row.set === 'pf' ? 'TL 1' : 'LT 1'))!;
  const state = ftoEifStickerState(end);
  return Object.entries(ftoEifStickerState(target.item.setup)).every(([k, v]) => state[k as keyof typeof state] === v);
}

export function verifyLegacy(rows: CatalogRow[]) {
  const model = geometryCheck();
  try {
    for (const row of rows) {
      const { set, item, evidence } = row;
      const alg = item.algs[0][0].alg;
      model.verify(item.setup, item.name);
      model.verify(item.setup + ' ' + alg, item.name);
      verifyDiagram(evidence, thumb(set, item));
      assert(reachesLegacy(row, alg, rows), item.name);
      const tokens = strict(alg).split(' ');
      const index = tokens.findIndex(t => !/[ot]/.test(t));
      assert(index >= 0);
      tokens[index] = invertFtoEifAlgorithm(tokens[index]);
      assert(!reachesLegacy(row, tokens.join(' '), rows), item.name);
    }
    return rows.length;
  } finally { model.dispose(); }
}
