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
let beforeTrainer: string;
let poseFixture: string;
let geometry: string;
let original: string;
let verifiedWeb: string;
let pageBase: string;
const page = 'core/packages/client/app/[lang]/timer/page.tsx';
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
  revision(page, 'old page');
  const golden = 'core/packages/client/lib/video-recon/pose-fitter/tests/fixtures/move-search-golden.json';
  const poseGeometry = 'core/packages/client/public/vendor/video-recon/pose/geometry.sample.json';
  poseFixture = revision(golden, '{}');
  revision(golden, null);
  geometry = revision(poseGeometry, '{}');
  revision(poseGeometry, null);
  beforeLayout = revision('README.md', 'fixture');
  revision('core/packages/client/components/alg-formula-row.css', '.row {}');
  // Removing the toolbar fixture isolates its diff from the formula-only diff above.
  const toolbar = 'core/packages/client/app/[lang]/timer/_shell/timer-toolbar-spacing.css';
  beforeTrainer = revision(toolbar, '.toolbar {}');
  revision(toolbar, null);
  original = revision('core/apps/mobile/android/old.gradle', 'old');
  revision('core/packages/client/app/[lang]/page.tsx', 'web');
  verifiedWeb = revision('core/apps/mobile/android/old.gradle', null);
  revision('notes.txt', 'unrelated');
  pageBase = revision(page, 'first version');
  revision(page, 'old page');
});
after(() => rmSync(directory, { recursive: true, force: true }));

type Job = { name: string; conclusion: string; steps?: { name: string; conclusion: string }[] };
async function select(event: string, jobs: Job[] = [], base?: string, history = true, lastGreen = original, previous = verifiedWeb) {
  const outputs: Record<string, unknown> = {};
  let gitCalls = 0;
  await selector.selectAffectedJobs({
    context: { eventName: event, runNumber: 3, ref: 'refs/heads/main',
      payload: base ? { pull_request: { base: { sha: base } } } : { before: previous } },
    core: { setOutput: (key: string, value: unknown) => { outputs[key] = value; }, warning: () => {} },
    github: { rest: { actions: {
      listWorkflowRuns: async () => ({ data: { workflow_runs: history ? [
        { run_number: 3, conclusion: 'success', head_sha: 'current-run-must-be-ignored' },
        { run_number: 2, conclusion: 'failure', head_sha: previous },
        { run_number: 1, conclusion: 'success', head_sha: lastGreen },
      ] : [] } }),
      listJobsForWorkflowRun: async () => ({ data: { jobs } }),
    } } },
    exec: {
      exec: async (_command: string, args: string[]) => {
        gitCalls++;
        return git(...args).status;
      },
      getExecOutput: async (_command: string, args: string[]) => {
        gitCalls++;
        const result = git(...args);
        return { exitCode: result.status, stdout: result.stdout };
      },
    },
  });
  return { outputs, gitCalls };
}
test('only existing route presentation files qualify for incremental checks', () => {
  const edit = 'M\0' + page + '\0';
  assert.equal(selector.onlyPageEdits(edit + 'M\0core/packages/client/app/[lang]/alg/[slug]/alg.css\0'), true);
  assert.equal(selector.onlyPageEdits('M\0core/packages/client/app/[lang]/predict/_components/PredictBoard.tsx\0'), true);
  for (const file of ['core/packages/shared/src/comp.ts', 'core/pnpm-lock.yaml', 'core/packages/client/vitest.config.ts',
    'core/packages/client/app/[lang]/timer/_lib/foo.ts', 'core/packages/client/app/[lang]/account/page.tsx',
    'core/packages/client/tests/cross_trainer_multi.test.ts', '.github/workflows/test.yml']) {
    assert.equal(selector.onlyPageEdits(edit + 'M\0' + file + '\0'), false, file);
  }
  for (const diff of ['', edit.slice(0, -1), ...['A', 'D', 'R', 'T'].map(kind => kind + edit.slice(1))]) {
    assert.equal(selector.onlyPageEdits(diff), false);
  }
});

test('only an immediately verified main push can reuse isolated checks', async () => {
  const green = [{ name: 'Web checks', conclusion: 'success' }];
  const { outputs } = await select('push', green, undefined, true, original, pageBase);
  assert.equal(outputs.client_all_shards, true);
  assert.equal(outputs.client, true);
  assert.deepEqual(String(outputs.client_page_excludes).split(' '), [
    'tests/native-mixed-puzzles-geometry.test.ts', 'tests/codex_hook_adapters.test.ts',
    'tests/cross_trainer_multi.test.ts', 'tests/cross_trainer_frames.test.ts',
    'tests/cross_trainer_eo.test.ts', 'tests/cross_trainer_scramble.test.ts',
  ]);
  assert.equal((await select('pull_request', [], pageBase)).outputs.client_page_excludes, '');
  assert.equal((await select('push', [], undefined, true, pageBase)).outputs.client_page_excludes, '');
});

test('a failed incremental run retries all shards without exclusions', async () => {
  const { outputs } = await select('push', [
    { name: 'Web checks', conclusion: 'failure' },
    { name: 'Client tests (1/5)', conclusion: 'success', steps: [{ name: 'Select page-only checks', conclusion: 'success' }] },
    { name: 'Client tests (2/5)', conclusion: 'failure' },
  ], undefined, true, verifiedWeb);
  assert.equal(outputs.client_all_shards, true);
  assert.equal(outputs.client_page_excludes, '');
});

test('mobile failure carries native work forward while a verified Web change stays skipped', async () => {
  const { outputs } = await select('push', [
    { name: 'Web checks', conclusion: 'success' }, { name: 'mobile', conclusion: 'failure' },
  ]);
  assert.equal(outputs.client, false);
  assert.equal(outputs.client_tests, false);
  assert.equal(outputs.client_all_shards, false);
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
  assert.equal(outputs.client_all_shards, true);
  assert.deepEqual(outputs.client_shards, [1, 2, 3, 4, 5]);
  assert.equal(outputs.mobile_native, true);
  assert.equal(outputs.desktop, false);
  assert.equal(outputs.sha, original);
});
test('missing history, manual and scheduled runs select all platforms without enumerating paths', async () => {
  for (const event of ['workflow_dispatch', 'schedule', 'push']) {
    const { outputs, gitCalls } = await select(event, [], undefined, false);
    assert.equal(gitCalls, 0);
    assert.equal(outputs.client_page_excludes, '');
    assert.equal(outputs.client_shard_count, 5);
    assert.equal(outputs.client_all_shards, true);
    assert.deepEqual(outputs.client_shards, [1, 2, 3, 4, 5]);
    for (const key of ['full', 'client', 'mobile_native', 'desktop', 'desktop_native', 'analyzer']) assert.equal(outputs[key], true);
    assert.deepEqual(outputs.desktop_oses, ['windows-latest', 'macos-15-intel']);
  }
});

test('a failed client shard retries with its original index and denominator', async () => {
  const { outputs } = await select('push', [
    { name: 'Web checks', conclusion: 'failure' },
    { name: 'test', conclusion: 'success' },
    ...[1, 2, 3, 4].map(index => ({ name: `Client tests (${index}/5)`, conclusion: 'success' })),
    { name: 'Client tests (5/5)', conclusion: 'failure' },
    { name: 'analyzer-worker', conclusion: 'success' },
  ]);
  assert.equal(outputs.client_tests, true);
  assert.deepEqual(outputs.client_shards, [5]);
  assert.equal(outputs.client_shard_count, 5);
  assert.equal(outputs.client_all_shards, false);
  for (const job of ['client', 'server', 'stats', 'solvers', 'miniprogram', 'formula_layout', 'analyzer']) {
    assert.equal(outputs[job], false, job);
  }
});

test('a failing integration step retries its domain alongside newly affected domains', async () => {
  const { outputs } = await select('push', [
    { name: 'test', conclusion: 'failure', steps: [
      { name: 'Verify stats-build producer contracts (stats)', conclusion: 'failure' },
      { name: 'Test pose fitting and move search golden fixtures (video_recon)', conclusion: 'failure' },
      { name: 'Typecheck server (server)', conclusion: 'success' },
    ] },
  ]);
  assert.equal(outputs.stats, true);
  assert.equal(outputs.video_recon, true);
  assert.equal(outputs.client, true);
  assert.equal(outputs.server, false);
  assert.equal(outputs.solvers, false);
});

test('pose regression checks include the bundled geometry and golden inputs but skip unrelated edits', async () => {
  for (const base of [poseFixture, geometry]) {
    assert.equal((await select('pull_request', [], base)).outputs.video_recon, true);
  }
  assert.equal((await select('pull_request', [], beforeLayout)).outputs.video_recon, false);
});

test('browser geometry runs for formula and trainer styles and skips unrelated page changes', async () => {
  assert.equal((await select('pull_request', [], beforeLayout)).outputs.formula_layout, true);
  assert.equal((await select('pull_request', [], beforeTrainer)).outputs.formula_layout, true);
  assert.equal((await select('pull_request', [], original)).outputs.formula_layout, false);
});
