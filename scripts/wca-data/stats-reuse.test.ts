import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { sha } from './common.ts';
import { BASELINE, inventory } from './snapshot.ts';
import { canReuse, recordDelivery } from './stats-reuse.ts';

test('only a fully published, identical same-day export can skip the imports', async t => {
  const root = mkdtempSync(join(tmpdir(), 'wca-reuse-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'stats-build-manifest.json');
  const output = Buffer.from('{"rows":[]}');
  const env = {
    STATS_DAY: new Date().toISOString().slice(0, 10),
    STATS_BUILD_CODE: 'a'.repeat(64), STATS_DUMP_SHA256: 'b'.repeat(64),
    SNAPSHOT: 'c'.repeat(64), BINARY: 'd'.repeat(64), PIPELINE: 'full',
    GITHUB_RUN_NUMBER: '18', HISTORY_SHA: 'e'.repeat(64), EXTRA_SHA: 'f'.repeat(64),
  };
  const m = { schema: 1, complete: true, codeFingerprint: env.STATS_BUILD_CODE,
    stats: { example: { input: env.STATS_DUMP_SHA256, output: sha(output) } } };
  writeFileSync(join(root, 'example.json'), output);
  writeFileSync(file, JSON.stringify(m));
  const noProbe = (): never => assert.fail('ineligible build should not contact production');
  assert.equal(canReuse(root, env, noProbe), false);
  const record = async (day: string) => {
    recordDelivery(root, { ...env, STATS_DAY: day, BINARY: 'candidate-' + env.BINARY + '.json' });
    const base = await inventory(root, '1'.repeat(40));
    writeFileSync(join(root, BASELINE), JSON.stringify(base));
    return [
      'datasets/' + env.BINARY, 'datasets/' + env.SNAPSHOT, env.SNAPSHOT,
      base.files.find(f => f.path === 'stats-build-manifest.json')!.sha256,
      'saved_import_extra\t18:' + env.EXTRA_SHA, 'saved_import_history\t18:' + env.HISTORY_SHA,
    ];
  };
  await record('2000-01-01');
  assert.equal(canReuse(root, env, noProbe), false);
  const live = await record(env.STATS_DAY);
  assert.equal(canReuse(root, env, () => live.join('\n')), true);
  for (const delta of [{ STATS_FILTER: 'example' }, { PIPELINE: 'wca_stats_extra' },
    { STATS_BUILD_CODE: 'e'.repeat(64) }, { STATS_DUMP_SHA256: 'f'.repeat(64) }, { BINARY: '' }]) {
    assert.equal(canReuse(root, { ...env, ...delta }, noProbe), false);
  }
  for (const index of live.keys()) {
    assert.equal(canReuse(root, env, () => live.map((s, i) => i === index ? 'stale' : s).join('\n')), false);
  }
  writeFileSync(join(root, 'example.json'), '{}');
  await record(env.STATS_DAY);
  assert.equal(canReuse(root, env, noProbe), false);
});
