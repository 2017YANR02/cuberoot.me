import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileContracts, misplacedDirective, needsStandalone } from './push-inputs.mts';
import { checkKey } from './push-gate.mts';
import { buildPushCheckPlan, discoverStaticGuardTests } from './check-push.mts';

test('discoverStaticGuardTests finds static guards and excludes architecture-boundary-guard', () => {
  const guards = discoverStaticGuardTests();
  assert.ok(guards.includes('tests/no-raw-checkbox.test.ts'));
  assert.ok(guards.includes('tests/sort-arrow-unified.test.ts'));
  assert.ok(guards.includes('tests/css-no-bare-interactive-descendant.test.ts'));
  assert.ok(guards.includes('tests/dev-catalog-sync.test.ts'));
  assert.ok(guards.includes('tests/dev-schema-api-drift.test.ts'));
  assert.ok(guards.includes('tests/account_delete.test.ts'));
  assert.ok(guards.includes('tests/browser-regexp-compat.test.ts'));
  assert.ok(!guards.includes('tests/architecture-boundary-guard.test.ts'));
});

test('buildPushCheckPlan selects client typecheck, guards, and related tests for client edits', () => {
  const plan = buildPushCheckPlan(
    ['core/packages/client/app/[lang]/speed-training/SpeedClass.tsx'],
    [],
    {},
    ['tests/no-raw-checkbox.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.deepEqual(ids, ['client-auth', 'client-typecheck', 'client-guards', 'client-related']);
  assert.equal(plan.notes.length, 0);
});

test('buildPushCheckPlan selects server checks and guards for API edits', () => {
  const plan = buildPushCheckPlan(
    ['core/apps/api/src/index.ts'],
    [],
    {},
    ['tests/dev-schema-api-drift.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.deepEqual(ids, ['server-typecheck', 'client-guards', 'server-related', 'assistant-data-contracts']);
});

test('checks schema reads, Chromium layouts and patched TwistyPlayer consumers without import edges', () => {
  const tasksFor = (file: string) => buildPushCheckPlan([file], [], {}, []).tasks;
  const schema = tasksFor('core/apps/api/src/db/schema.pg.sql');
  assert.ok(schema.some(task => task.args.includes('tests/chat_repository.test.ts')));
  const layout = tasksFor('core/packages/client/components/alg-formula-row.css');
  assert.ok(layout.some(task => task.args.includes('test:alg-layout')));
  const patch = tasksFor('core/patches/cubing@0.63.3.patch');
  for (const name of ['native-five-geometry', 'native-mixed-puzzles-geometry']) {
    assert.ok(patch.some(task => task.args.includes(`tests/${name}.test.ts`)));
  }
});

test('buildPushCheckPlan runs boundaries and knip when a new script is added', () => {
  const plan = buildPushCheckPlan(
    ['core/scripts/ci/check-push.ts'],
    ['core/scripts/ci/check-push.ts'],
    {},
    ['tests/workflow-path-contract.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.deepEqual(ids, ['client-typecheck', 'client-guards', 'ci-scripts-tests', 'boundaries', 'knip']);
  assert.ok(plan.tasks.find(task => task.id === 'boundaries')?.args.includes('--strict-baseline'));
});

test('buildPushCheckPlan skips checks for pure docs changes', () => {
  const plan = buildPushCheckPlan(['docs/contributing/development.md'], [], {}, ['tests/no-raw-checkbox.test.ts']);
  assert.deepEqual(plan.tasks, []);
});

test('buildPushCheckPlan selects the shared consumers when shared/src changes', () => {
  const plan = buildPushCheckPlan(
    ['core/packages/shared/src/platform.ts'],
    [],
    {},
    ['tests/no-raw-checkbox.test.ts'],
  );
  const ids = plan.tasks.map((t) => t.id);
  assert.ok(ids.includes('client-typecheck'));
  assert.ok(ids.includes('server-typecheck'));
  assert.ok(ids.includes('miniprogram'));
});

test('buildPushCheckPlan selects mobile and harmony checks when those hosts change', () => {
  const mobile = buildPushCheckPlan(['core/apps/mobile/src/main.tsx'], [], {}, []);
  assert.deepEqual(mobile.tasks.map(t => t.id), ['mobile-typecheck', 'mobile-tests']);

  const harmony = buildPushCheckPlan(['core/apps/harmony/src/harmony-host.ts'], [], {}, []);
  assert.deepEqual(harmony.tasks.map(t => t.id), ['harmony-native-config', 'harmony-typecheck', 'harmony-tests']);
});

test('detects the misplaced forum directive without flagging comments or server actions', () => {
  assert.match(misplacedDirective('forum.ts', "import { save } from './storage';\n'use client';")!, /forum.ts:2/);
  for (const source of ["// header\n'use client'; import 'x'", "import 'x'\n// 'use client'",
    "function action() { 'use server'; }", "const x = 'use client';"]) {
    assert.equal(misplacedDirective('forum.ts', source), undefined);
  }
});

test('covers image and text-reading failures that import tracing misses', () => {
  const images = buildPushCheckPlan(['core/assets/example.png'], []);
  assert.ok(images.tasks.find(t => t.id === 'client-guards')?.args.includes('tests/no-stray-images.test.ts'));
  const client = fileContracts(['_Cube3Solver.tsx', 'ReconSubmitForm.tsx'], 'packages/client', ['tests']);
  assert.ok(client.includes('tests/cube3_solver_actions.test.ts'));
  assert.ok(client.includes('tests/recon-submit-visibility-selector.test.ts'));
  const app = fileContracts(['core/packages/app-ui/src/App.tsx'], 'packages/app-ui', ['src']);
  assert.ok(app.includes('src/mobile-timer-settings-contract.test.ts'));
});

test('high-risk builds target committed inputs, cached results depend on both revisions', () => {
  assert.notEqual(checkKey('one', 'two'), checkKey('one', 'three'));
  assert.notEqual(checkKey('one', 'two'), checkKey('zero', 'two'));
  assert.equal(needsStandalone(['core/packages/client/app/[lang]/layout.tsx'], []), true);
  assert.equal(needsStandalone(['core/packages/client/components/Panel.tsx'], []), false);
  const files = ['core/packages/shared/src/android-release.ts'];
  assert.equal(needsStandalone(files, files), true);
  const ids = buildPushCheckPlan(files, files, { committedOnly: true }).tasks.map(t => t.id);
  for (const id of ['standalone', 'vercel-test-types', 'miniprogram', 'server-typecheck', 'client-typecheck', 'app-ui-typecheck']) assert.ok(ids.includes(id), id);
});

test('the push gate reuses only a successful clean range and fails closed on changed inputs', t => {
  const scratch = process.env.GITHUB_ACTIONS ? tmpdir() : resolve(import.meta.dirname, '../../../.tmp/scratch');
  mkdirSync(scratch, { recursive: true });
  const cwd = mkdtempSync(join(scratch, 'push-gate-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=fixture', '-c', 'user.email=ci@example.invalid',
    '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgSign=false', ...args], { cwd, encoding: 'utf8' }).trim();
  const commit = () => { git('add', '-A'); git('commit', '-qm', 'fixture'); return git('rev-parse', 'HEAD'); };
  const entry = 'core/scripts/ci/push-gate.mts';
  const run = (base: string, head: string, fail = false) =>
    spawnSync(process.execPath, [entry, base, head], { cwd, encoding: 'utf8', env: { ...process.env, FIXTURE_FAIL: String(fail) } });
  git('init', '-q');
  mkdirSync(join(cwd, 'core/scripts/ci'), { recursive: true });
  copyFileSync(join(import.meta.dirname, 'push-gate.mts'), join(cwd, entry));
  writeFileSync(join(cwd, '.gitignore'), '.tmp/\n');
  writeFileSync(join(cwd, 'core/scripts/ci/check-push.mts'),
    "console.log('CHECKING'); if (process.env.FIXTURE_FAIL === 'true') process.exitCode = 1;");
  const base = commit();
  writeFileSync(join(cwd, 'file'), 'first');
  const head = commit();
  assert.equal(run(base, head, true).status, 1);
  assert.match(run(base, head).stdout, /CHECKING/);
  assert.match(run(base, head).stdout, /Reused/);
  utimesSync(join(cwd, '.tmp/cache/check-push/verified'), 1, 1);
  assert.match(run(base, head).stdout, /CHECKING/);
  writeFileSync(join(cwd, 'file'), 'second');
  assert.equal(run(base, head).status, 1);
  const next = commit();
  assert.equal(run(base, head).status, 1);
  assert.match(run(base, next).stdout, /CHECKING/);
  assert.match(run(head, next).stdout, /CHECKING/);
});

test('only a successful archive of the same commit and settings can be reused amid local edits',
  { skip: process.platform === 'win32' }, t => {
    const scratch = process.env.GITHUB_ACTIONS ? tmpdir() : resolve(import.meta.dirname, '../../../.tmp/scratch');
    mkdirSync(scratch, { recursive: true });
    const cwd = mkdtempSync(join(scratch, 'snapshot-gate-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=fixture', '-c', 'user.email=ci@example.invalid',
      '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgSign=false', ...args], { cwd });
    git('init', '-q');
    mkdirSync(join(cwd, 'core/scripts/ci'), { recursive: true });
    for (const file of ['push-gate.mts', 'build-snapshot.mts']) {
      copyFileSync(join(import.meta.dirname, file), join(cwd, 'core/scripts/ci', file));
    }
    writeFileSync(join(cwd, 'ops'), 'fixture');
    writeFileSync(join(cwd, '.node-version'), process.version);
    git('add', 'ops', 'core', '.node-version');
    git('commit', '-qm', 'fixture');
    writeFileSync(join(cwd, 'pnpm'), '#!/bin/sh\ncase "$1" in --version) echo fixture;; install) exit 0;; *) echo BUILD; test "$FAIL_BUILD" = no;; esac\n', { mode: 0o755 });
    const run = (fail = 'no', setting = 'a') => spawnSync(process.execPath, ['core/scripts/ci/build-snapshot.mts'], {
      cwd, encoding: 'utf8', env: { ...process.env, PATH: cwd + ':' + process.env.PATH, FAIL_BUILD: fail, NEXT_PUBLIC_EXAMPLE: setting },
    });
    assert.notEqual(run('yes').status, 0);
    assert.match(run().stdout, /BUILD/);
    writeFileSync(join(cwd, 'core/unrelated'), 'uncommitted');
    assert.match(run().stdout, /Reused/);
    assert.match(run('no', 'b').stdout, /BUILD/);
    git('commit', '--allow-empty', '-qm', 'next');
    assert.match(run('no', 'b').stdout, /BUILD/);
  });
