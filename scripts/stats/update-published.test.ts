import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parsePublishedArgs, runLocalForPublish } from './update-published.js';
import { CommandExitError, coreDir, run, tsx } from './common.js';
import { baselineArtifactAction, baselineArtifactChanges, finalizedInventory, sameExampleData } from './shared-publication-baseline.js';
import { sha } from '../wca-data/common.ts';
import { dispatchPublication, waitForPublication } from '../wca-data/statistics-run.ts';

test('only the generation time may differ when restoring example files', () => {
  const example = (time: string, length: number) => JSON.stringify({ meta: { generated_at: time }, lengths: [length] });
  const old = example('2026-12-08', 4);
  assert.ok(sameExampleData(old, example('2026-12-09', 4)));
  assert.equal(sameExampleData(old, example('2026-12-09', 5)), false);
  assert.equal(sameExampleData(old, example('invalid', 4)), false);
});

test('recovery binds the inventory and archive to the completed publication receipt', () => {
  const archive = 'a'.repeat(64);
  const inventory = JSON.stringify({ schema: 1, kind: 'snapshot', sourceCommit: 'a'.repeat(40), generatedAt: '2026-12-09', files: [] });
  const receipt = JSON.stringify({ schema: 1, archiveSha256: archive, inventoryVersion: sha(Buffer.from('[]')) });
  assert.deepEqual(finalizedInventory(archive, receipt, inventory).files, []);
  assert.throws(() => finalizedInventory('b'.repeat(64), receipt, inventory));
  assert.throws(() => finalizedInventory(archive, receipt.replace(sha(Buffer.from('[]')), 'f'.repeat(64)), inventory));
});

test('a status read interrupted by EOF retries the original GitHub run', async () => {
  const receipt = { request: 'stats-1796803872842-85025', runId: '48258528750' };
  let attempts = 0;
  const run = await waitForPublication(receipt, pending => {
    assert.deepEqual(pending, receipt);
    if (++attempts === 1) throw Error('Get GitHub: EOF');
    return { displayTitle: 'WCA data ' + receipt.request, status: 'completed', conclusion: 'success', url: 'test' };
  }, async () => {});
  assert.equal(run.conclusion, 'success');
  assert.equal(attempts, 2);
});

test('a lost dispatch response is resolved by request without a second write', async () => {
  const request = `stats-${Date.now()}-42`;
  let writes = 0;
  const receipt = await dispatchPublication(request, async () => { writes++; throw Error('connection reset'); });
  assert.deepEqual(receipt, { request, awaitingAcknowledgment: true });
  let reads = 0;
  const run = await waitForPublication(receipt, async pending => {
    assert.equal(pending.request, request);
    if (++reads === 1) return undefined;
    return { displayTitle: 'WCA data ' + request, status: 'completed', conclusion: 'success', url: 'test' };
  }, async () => {});
  assert.equal(run.conclusion, 'success');
  assert.equal(writes, 1);
  await assert.rejects(dispatchPublication(request, async () => { throw Error('HTTP 403'); }), /403/);
});

test('initial 404 and a long queue never exhaust completed-title retries', async () => {
  const request = `stats-${Date.now()}-42`;
  const receipt = await dispatchPublication(request, async () => 'https://github.com/example/repo/actions/runs/123');
  let reads = 0;
  const run = await waitForPublication(receipt, async pending => {
    assert.equal(pending.runId, '123');
    if (++reads === 1) throw Error('HTTP 404');
    if (reads === 2) throw Object.assign(Error('stalled'), { killed: true });
    if (reads === 3) throw Error('failed to get run: Get "https://api.github.com/": Service Unavailable');
    if (reads < 20) return { displayTitle: 'Publish WCA data', status: 'queued', conclusion: '', url: 'test' };
    return { displayTitle: 'WCA data ' + request, status: 'completed', conclusion: 'success', url: 'test' };
  }, async () => {});
  assert.equal(run.conclusion, 'success');
  assert.equal(reads, 20);
});

test('a provisional title cannot confirm success until the same run matches the dispatch', async () => {
  const receipt = { request: 'stats-1797737160420-34512', runId: '50575572432' };
  let attempts = 0;
  const result = await waitForPublication(receipt, pending => {
    assert.deepEqual(pending, receipt);
    const matched = ++attempts === 3;
    return { displayTitle: matched ? 'WCA data ' + receipt.request : 'Publish WCA data',
      status: 'completed', conclusion: matched ? 'failure' : 'success', url: 'test' };
  }, async () => {});
  assert.equal(attempts, 3);
  assert.equal(result.conclusion, 'failure');
});

test('a different completed run is rejected after bounded title retries', async () => {
  const receipt = { request: 'stats-1797737160420-34512', runId: '50575572432' };
  let pauses = 0;
  await assert.rejects(waitForPublication(receipt, () => ({
    displayTitle: 'WCA data stats-1797737160420-34513', status: 'completed', conclusion: 'success', url: 'test',
  }), async () => { pauses++; }), /title mismatch.*50575572432/);
  assert.equal(pauses, 8);
});

test('daily command publishes through Release; local command remains explicit', () => {
  const packageJson = JSON.parse(readFileSync(fileURLToPath(new URL('../../core/package.json', import.meta.url)), 'utf8'));
  assert.equal(packageJson.scripts['stats:scramble'], 'tsx ../scripts/stats/update-published.ts --publish');
  assert.equal(packageJson.scripts['stats:scramble:local'], 'tsx ../scripts/stats/update-local.ts');
});

test('production entry requires explicit publish flag and forwards only local options', () => {
  assert.throws(() => parsePublishedArgs(['--jobs', 'puzzles']), /--publish/);
  assert.throws(() => parsePublishedArgs(['--publish', '--unknown']), /Unknown/);
  assert.deepEqual(parsePublishedArgs(['--publish', '--publish-only', '--jobs', 'stages,puzzles', '--puzzles', 'sq1']), {
    jobs: ['stages', 'puzzles'], publishOnly: true, push: false,
    localArgs: ['--jobs', 'stages,puzzles', '--puzzles', 'sq1'],
  });
});

test('completed local artifacts with pending puzzle states can proceed to publish', async () => {
  const warnings: string[] = [];
  const warn = console.warn;
  console.warn = message => { warnings.push(String(message)); };
  try {
    await runLocalForPublish(['--jobs', 'puzzles'], async (script, args, cwd) => {
      assert.deepEqual(args, ['--jobs', 'puzzles']);
      assert.equal(cwd, coreDir);
      throw new CommandExitError(tsx, [script, ...args], 2);
    });
  } finally { console.warn = warn; }
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /待解\/待定/);
});

test('fatal errors and unrelated exit 2 still block publishing', async () => {
  for (const kind of ['failed', 'other-script', 'other-command', 'untyped']) {
    let failure: Error;
    await assert.rejects(runLocalForPublish([], async (script) => {
      failure = kind === 'untyped' ? new Error('tsx exited with 2')
        : new CommandExitError(kind === 'other-command' ? 'other' : tsx,
          [kind === 'other-script' ? 'other.ts' : script], kind === 'failed' ? 1 : 2);
      throw failure;
    }), error => error === failure);
  }
});

test('command failures preserve the actual exit code and script identity', async () => {
  const args = ['-e', 'process.exit(2)'];
  await assert.rejects(run(process.execPath, args, coreDir), error => {
    assert.ok(error instanceof CommandExitError);
    assert.equal(error.code, 2);
    assert.equal(error.command, process.execPath);
    assert.deepEqual(error.args, args);
    return true;
  });
});

test('cross-machine baseline refresh replaces old published artifacts and protects local work', () => {
  const before = new Map([['same.json', 'same'], ['replace.json', 'old'], ['retired.json', 'known']]);
  const after = new Map([['same.json', 'same'], ['replace.json', 'new'], ['added.json', 'present']]);
  const changes = new Map(baselineArtifactChanges(before, after).map(change => [change.path, change]));
  assert.equal(changes.size, 3);
  assert.equal(baselineArtifactAction(changes.get('replace.json')!, 'old'), 'fetch');
  assert.equal(baselineArtifactAction(changes.get('replace.json')!, 'new'), 'keep');
  assert.equal(baselineArtifactAction(changes.get('replace.json')!), 'fetch');
  assert.equal(baselineArtifactAction(changes.get('retired.json')!, 'known'), 'archive');
  assert.equal(baselineArtifactAction(changes.get('retired.json')!), 'keep');
  assert.equal(baselineArtifactAction(changes.get('added.json')!), 'fetch');
  assert.throws(() => baselineArtifactAction(changes.get('replace.json')!, 'unpublished'), /unpublished changes/);
  assert.throws(() => baselineArtifactAction(changes.get('retired.json')!, 'unpublished'), /unpublished changes/);
  assert.throws(() => baselineArtifactAction(changes.get('added.json')!, 'unpublished'), /unpublished changes/);
});
