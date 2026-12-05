import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { after, before, test } from 'node:test';
import selector from './affected-jobs.cjs';

// Use real Git trees so additions, deletions and path exclusions are exercised.
let directory: string;
let beforeLayout: string;
let original: string;
let verifiedWeb: string;
function git(...args: string[]) {
  return spawnSync('git', args, { cwd: directory, encoding: 'utf8' });
}
function revision(file: string, value: string | null) {
  const path = join(directory, file);
  if (value === null) rmSync(path);
  else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
  }
  assert.equal(git('add', '-A').status, 0);
  assert.equal(git('-c', 'user.name=fixture', '-c', 'user.email=ci@example.invalid', '-c', 'core.hooksPath=/dev/null',
    '-c', 'commit.gpgSign=false', 'commit', '-qm', 'fixture').status, 0);
  return git('rev-parse', 'HEAD').stdout.trim();
}
before(() => {
  const scratch = process.env.GITHUB_ACTIONS ? tmpdir() : resolve(import.meta.dirname, '../../../.tmp/scratch');
  mkdirSync(scratch, { recursive: true });
  directory = mkdtempSync(join(scratch, 'ci-history-'));
  assert.equal(git('init', '-q').status, 0);
  beforeLayout = revision('README.md', 'fixture');
  revision('core/packages/client/components/alg-formula-row.css', '.row {}');
  original = revision('core/apps/mobile/android/old.gradle', 'old');
  revision('core/packages/client/app/[lang]/page.tsx', 'web');
  verifiedWeb = revision('core/apps/mobile/android/old.gradle', null);
  revision('notes.txt', 'unrelated');
});
after(() => rmSync(directory, { recursive: true, force: true }));

type Job = { name: string; conclusion: string; steps?: { name: string; conclusion: string }[] };
async function select(event: string, jobs: Job[] = [], base?: string, history = true, lastGreen = original) {
  const outputs: Record<string, unknown> = {};
  let gitCalls = 0;
  await selector.selectAffectedJobs({
    context: { eventName: event, runNumber: 3, payload: base ? { pull_request: { base: { sha: base } } } : {} },
    core: { setOutput: (key: string, value: unknown) => { outputs[key] = value; }, warning: () => {} },
    github: { rest: { actions: {
      listWorkflowRuns: async () => ({ data: { workflow_runs: history ? [
        { run_number: 3, conclusion: 'success', head_sha: 'current-run-must-be-ignored' },
        { run_number: 2, conclusion: 'failure', head_sha: verifiedWeb },
        { run_number: 1, conclusion: 'success', head_sha: lastGreen },
      ] : [] } }),
      listJobsForWorkflowRun: async () => ({ data: { jobs } }),
    } } },
    exec: { exec: async (_command: string, args: string[]) => {
      gitCalls++;
      return git(...args).status;
    } },
  });
  return { outputs, gitCalls };
}
test('mobile failure carries native work forward while a verified Web change stays skipped', async () => {
  const { outputs } = await select('push', [
    { name: 'Web checks', conclusion: 'success' }, { name: 'mobile', conclusion: 'failure' },
  ]);
  assert.equal(outputs.client, false);
  assert.equal(outputs.mobile, true);
  assert.equal(outputs.mobile_native, true);
  assert.equal(outputs.desktop_native, false);
});
test('a failed mobile Web bundle retries without a native compilation when native inputs are unchanged', async () => {
  const { outputs } = await select('push', [
    { name: 'mobile', conclusion: 'failure', steps: [{ name: 'Build mobile Web bundle', conclusion: 'failure' }] },
  ], undefined, true, verifiedWeb);
  assert.equal(outputs.mobile, true);
  assert.equal(outputs.mobile_native, false);
});
test('a cancelled macOS build retries without Windows', async () => {
  const { outputs } = await select('push', [
    { name: 'Desktop (windows-latest)', conclusion: 'success' },
    { name: 'Desktop (macos-15-intel)', conclusion: 'cancelled' },
  ]);
  assert.deepEqual(outputs.desktop_oses, ['macos-15-intel']);
});
test('PRs compare with their base and include deleted native inputs', async () => {
  const { outputs } = await select('pull_request', [], original);
  assert.equal(outputs.client, true);
  assert.equal(outputs.mobile_native, true);
  assert.equal(outputs.desktop, false);
  assert.equal(outputs.sha, original);
});
test('missing history, manual and scheduled runs select all platforms without enumerating paths', async () => {
  for (const event of ['workflow_dispatch', 'schedule', 'push']) {
    const { outputs, gitCalls } = await select(event, [], undefined, false);
    assert.equal(gitCalls, 0);
    for (const key of ['full', 'client', 'mobile_native', 'desktop', 'desktop_native', 'analyzer']) assert.equal(outputs[key], true);
    assert.deepEqual(outputs.desktop_oses, ['windows-latest', 'macos-15-intel']);
  }
});

test('a failed client shard retries alone after integration and its sibling pass', async () => {
  const { outputs } = await select('push', [
    { name: 'Web checks', conclusion: 'failure' },
    { name: 'test', conclusion: 'success' },
    { name: 'Client tests (1/2)', conclusion: 'success' },
    { name: 'Client tests (2/2)', conclusion: 'failure' },
    { name: 'analyzer-worker', conclusion: 'success' },
  ]);
  assert.equal(outputs.client_tests, true);
  assert.deepEqual(outputs.client_shards, [2]);
  for (const job of ['client', 'server', 'stats', 'solvers', 'miniprogram', 'formula_layout', 'analyzer']) {
    assert.equal(outputs[job], false, job);
  }
});

test('a failing integration step retries its domain alongside newly affected domains', async () => {
  const { outputs } = await select('push', [
    { name: 'test', conclusion: 'failure', steps: [
      { name: 'Verify stats-build producer contracts (stats)', conclusion: 'failure' },
      { name: 'Typecheck server (server)', conclusion: 'success' },
    ] },
  ]);
  assert.equal(outputs.stats, true);
  assert.equal(outputs.client, true);
  assert.equal(outputs.server, false);
  assert.equal(outputs.solvers, false);
});

test('formula geometry runs for its styles and skips unrelated page changes', async () => {
  assert.equal((await select('pull_request', [], beforeLayout)).outputs.formula_layout, true);
  assert.equal((await select('pull_request', [], original)).outputs.formula_layout, false);
});
