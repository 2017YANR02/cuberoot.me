import { automationFetch } from '@cuberoot/shared/site-automation';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AlgCase, AlgCatalogSnapshot, AlgFile } from '@cuberoot/shared/alg-types';
import type { CatalogRow } from './catalog';

/** Verify the actual read model, including every original credit. Use GET
 * only. A saved dump can be checked offline with no database credentials. */
export async function verifyInstalled(location: string, expected: CatalogRow[]) {
  async function read<T>(slug: string): Promise<T> {
    if (!/^https?:\/\//.test(location)) return JSON.parse(readFileSync(join(location, slug + '.json'), 'utf8'));
    const url = new URL('/v1/alg/sets/fto/' + slug, location);
    const reply = await automationFetch('fto-verify', url, { cache: 'no-cache', redirect: 'error', signal: AbortSignal.timeout(15000) });
    assert(reply.ok, slug + ' HTTP ' + reply.status);
    return await reply.json() as T;
  }
  const catalog = await read<AlgCatalogSnapshot>('catalog');
  assert.equal(catalog.puzzle, 'fto');
  const ids = new Set<number>();
  const fields = ({ name, subgroup, setup, algs, sticker }: AlgCase) => ({ name, subgroup, setup, algs, sticker });
  for (const set of new Set(expected.map(r => r.set))) {
    const data = await read<AlgFile>(set);
    assert.equal(data.puzzle, 'fto');
    assert.equal(data.set, set);
    const headers = catalog.sets.filter(s => s.slug === set);
    assert.equal(headers.length, 1, set + ' catalog entries');
    assert.equal(headers[0].count, data.cases.length, set + ' catalog count');
    assert(headers[0].first && data.cases[0], set + ' first case');
    assert.deepEqual(fields(headers[0].first), fields(data.cases[0]), set + ' catalog preview');
    const rows = expected.filter(r => r.set === set).sort((a, b) => a.position - b.position);
    const first = set === '1l3t' ? 1 : 0;
    assert.equal(data.cases.length, rows.length + first, set + ' case count');
    for (const [index, actual] of data.cases.entries()) {
      const label = set + '/' + actual.name;
      assert(actual.id && Number.isSafeInteger(actual.id) && actual.id > 0 && !ids.has(actual.id), label + ' invalid or repeated id');
      ids.add(actual.id);
      if (index < first) {
        assert.equal(actual.name, '1.E.1');
        assert.equal(actual.setup, '');
        assert.deepEqual(actual.algs, [[]]);
        continue;
      }
      const { item, evidence } = rows[index - first];
      const context = set + '/' + evidence.id + ' in installed data';
      assert.equal(actual.name, item.name, context + ': unexpected name or order');
      assert.equal(actual.subgroup, item.subgroup, context + ': subgroup');
      assert.equal(actual.setup, item.setup, context + ': starting state');
      assert.deepEqual(actual.sticker, item.sticker, context + ': diagram or visibility mask');
      assert.deepEqual(actual.algs, item.algs, context + ': methods or credits');
    }
  }
  return { practice: ids.size - 1, reference: 1 };
}
