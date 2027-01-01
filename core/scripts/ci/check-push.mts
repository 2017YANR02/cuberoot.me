import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { gate } from './push-gate.mts';
import { parseGitChanges } from './client-test-plan.ts';
import { affected, checkDirectives, fileContracts, needsStandalone } from './push-inputs.mts';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const CORE_ROOT = resolve(SCRIPT_DIR, '../..');
export const REPO_ROOT = resolve(CORE_ROOT, '..');
const CLIENT_TESTS_DIR = resolve(CORE_ROOT, 'packages/client/tests');

const EXTRA_STATIC_GUARDS = new Set([
  'account_delete.test.ts',
  'assistant_content_index.test.ts',
  'browser-regexp-compat.test.ts',
  'css-no-bare-interactive-descendant.test.ts',
  'dev-catalog-sync.test.ts',
  'dev-guards-drift.test.ts',
  'dev-schema-api-drift.test.ts',
  'no-stray-images.test.ts',
  'no-raw-checkbox.test.ts',
  'no-raw-localstorage-setitem.test.ts',
  'sort-arrow-unified.test.ts',
  'url-state-no-raw-history.test.ts',
  'workflow-path-contract.test.ts',
]);

// architecture-boundary-guard.test.ts runs 18s of unit tests for the scanner itself;
// use `node scripts/check-architecture-boundaries.mjs` directly when boundaries are checked.
const EXCLUDED_STATIC_GUARDS = new Set(['architecture-boundary-guard.test.ts']);

export interface CheckTask {
  id: string;
  label: string;
  command: string;
  args: string[];
  cwd: string;
}

export interface PlanOptions {
  all?: boolean;
  boundaries?: boolean;
  knip?: boolean;
  noTypecheck?: boolean;
  noRelated?: boolean;
  committedOnly?: boolean;
}

export interface PushCheckPlan {
  tasks: CheckTask[];
  notes: string[];
}

export function discoverStaticGuardTests(testsDir = CLIENT_TESTS_DIR): string[] {
  if (!existsSync(testsDir)) return [];
  return readdirSync(testsDir)
    .filter((name) => {
      if (EXCLUDED_STATIC_GUARDS.has(name)) return false;
      return /-guard\.test\.ts$/.test(name) || EXTRA_STATIC_GUARDS.has(name);
    })
    .sort()
    .map((name) => `tests/${name}`);
}

function normalizePath(filePath: string): string {
  return filePath.replaceAll('\\', '/').replace(/^\.\//, '');
}

function runGit(args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export function resolveDefaultBase(): string | null {
  for (const candidate of ['@{upstream}', 'origin/main', 'main']) {
    if (runGit(['rev-parse', '--verify', '--quiet', candidate])) {
      const head = runGit(['rev-parse', 'HEAD']);
      const target = runGit(['rev-parse', candidate]);
      if (head && target && candidate === 'main' && head === target) continue;
      return candidate;
    }
  }
  return null;
}

export function collectChangedFiles(
  baseOverride?: string,
  options: { committedOnly?: boolean } = {},
): {
  base: string | null;
  files: string[];
  addedOrMoved: string[];
} {
  const base = baseOverride ?? resolveDefaultBase();
  const files = new Set<string>();
  const addedOrMoved = new Set<string>();

  // A missing base or a truncated diff must never turn into "nothing to check".
  const git = (...args: string[]) => execFileSync('git', args, {
    cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  const collectDiff = (...args: string[]) => {
    for (const { status, path } of parseGitChanges(git('diff', '--no-renames', '--name-status', '-z', ...args, '--'))) {
      files.add(path);
      if (status !== 'M') addedOrMoved.add(path);
    }
  };
  if (base) collectDiff(`${base}...HEAD`);
  if (!options.committedOnly) {
    collectDiff();
    collectDiff('--cached');
    for (const path of git('ls-files', '-z', '--others', '--exclude-standard').split('\0').filter(Boolean)) {
      files.add(path);
      addedOrMoved.add(path);
    }
  }

  return {
    base,
    files: [...files].sort(),
    addedOrMoved: [...addedOrMoved].sort(),
  };
}

function pnpmCommand(): string {
  return process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
}

export function buildPushCheckPlan(
  changedFiles: string[],
  addedOrMoved: string[],
  options: PlanOptions = {},
  guardTests: string[] = discoverStaticGuardTests(),
): PushCheckPlan {
  const files = changedFiles.map(normalizePath);
  const structural = addedOrMoved.map(normalizePath);
  const all = Boolean(options.all);
  const tasks: CheckTask[] = [];
  const notes: string[] = [];
  const pnpm = pnpmCommand();

  const hasPrefix = (prefixes: string[]) =>
    files.some((f) => prefixes.some((prefix) => f.startsWith(prefix)));

  const touchesClient = all || affected(files, 'client');
  const touchesServer = all || affected(files, 'server');
  const touchesMini = affected(files, 'miniprogram');
  const touchesMobile = hasPrefix(['core/apps/mobile/']);
  const touchesHarmony = hasPrefix(['core/apps/harmony/']);
  const touchesAppUi = hasPrefix(['core/packages/app-ui/', 'core/packages/timer-ui/', 'core/packages/shared/']);
  const touchesGuardsScope = touchesClient || touchesServer || touchesMini ||
    hasPrefix(['.github/workflows/', '.codex/', 'core/knip.json']) ||
    files.some(path => /^core\/.*\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(path));

  const touchesDevPreview =
    hasPrefix([
      'core/scripts/dev-preview/',
      'core/scripts/local-dev.',
      'core/scripts/device-preview-server.mjs',
      'core/scripts/dev-workbench/launch-record.mjs',
      'core/scripts/check-web-startup-dependencies.mjs',
      'ops/dev-preview/',
      '.github/workflows/dev_preview.yml',
    ]);

  const touchesCiScripts = hasPrefix(['core/scripts/ci/', '.githooks/', '.github/workflows/test.yml', '.github/workflows/deploy_next.yml']);

  const touchesBoundaries =
    Boolean(options.boundaries) ||
    all ||
    files.some(
      (f) =>
        f === 'core/architecture-boundaries.json' ||
        f === 'core/scripts/check-architecture-boundaries.mjs' ||
        f.endsWith('/package.json') ||
        f === 'core/package.json',
    ) ||
    structural.some((f) => f.startsWith('core/scripts/') || f.startsWith('core/apps/') || f.startsWith('core/packages/'));

  if (files.some(file => /^core\/packages\/(shared|visualcube|vendor-sr-puzzlegen|puzzle-render-core|puzzle-solvers)\//.test(file))) {
    tasks.push({ id: 'deps', label: 'Workspace dependency build', command: pnpm,
      args: ['--filter', '@cuberoot/client', 'build:deps'], cwd: CORE_ROOT });
  }

  if (touchesClient) {
    const authFiles = files.filter(f => /^core\/packages\/client\/(?:(?:app|components|hooks)\/.*\.tsx?|lib\/.*\.tsx)$/.test(f)
      && existsSync(resolve(REPO_ROOT, f))).map(f => f.slice('core/packages/client/'.length));
    const full = all || files.includes('core/packages/client/eslint.auth.config.mjs') || authFiles.length > 100;
    if (full || authFiles.length) tasks.push({
      id: 'client-auth', label: 'Client auth rendering boundary', command: pnpm,
      args: ['--filter', '@cuberoot/client', ...(full ? ['lint:auth'] :
        ['exec', 'eslint', '--config', 'eslint.auth.config.mjs', '--quiet', ...authFiles])],
      cwd: CORE_ROOT,
    });
  }

  if (!options.noTypecheck && touchesClient) {
    tasks.push({
      id: 'client-typecheck',
      label: 'Client typecheck (tsgo)',
      command: pnpm,
      args: ['--filter', '@cuberoot/client', 'typecheck'],
      cwd: CORE_ROOT,
    });
  }

  if (!options.noTypecheck && touchesServer) {
    tasks.push({
      id: 'server-typecheck',
      label: 'Server typecheck (tsc)',
      command: pnpm,
      args: ['--filter', '@cuberoot/server', 'typecheck'],
      cwd: CORE_ROOT,
    });
  }

  if (touchesGuardsScope) {
    const contracts = options.noRelated ? [] : fileContracts(files, 'packages/client', ['tests']);
    // Vitest cannot trace a pnpm patch into the installed TwistyPlayer module.
    if (!options.noRelated && hasPrefix(['core/patches/cubing@'])) {
      contracts.push('tests/native-five-geometry.test.ts', 'tests/native-mixed-puzzles-geometry.test.ts');
    }
    const targets = [...new Set([...guardTests, ...contracts])];
    if (targets.length) tasks.push({
      id: 'client-guards',
      label: `Client guards and source contracts (${targets.length} files)`,
      command: pnpm,
      args: ['--filter', '@cuberoot/client', 'exec', 'vitest', 'run', ...targets],
      cwd: CORE_ROOT,
    });
  }

  if (touchesMini) tasks.push({ id: 'miniprogram', label: 'Mini Program verification and builds',
    command: pnpm, args: ['--filter', '@cuberoot/miniprogram', 'check:all'], cwd: CORE_ROOT });

  if (touchesAppUi) {
    if (!options.noTypecheck) tasks.push({ id: 'app-ui-typecheck', label: 'Shared app UI typecheck',
      command: pnpm, args: ['--filter', '@cuberoot/app-ui', 'typecheck'], cwd: CORE_ROOT });
    if (!options.noRelated) {
      const targets = fileContracts(files, 'packages/app-ui', ['src', 'tests']);
      if (targets.length) tasks.push({ id: 'app-ui-contracts', label: 'Shared app UI source contracts',
        command: pnpm, args: ['--filter', '@cuberoot/app-ui', 'exec', 'vitest', 'run', ...targets], cwd: CORE_ROOT });
    }
  }

  if (touchesMobile) {
    if (!options.noTypecheck) tasks.push({ id: 'mobile-typecheck', label: 'Mobile host typecheck',
      command: pnpm, args: ['--filter', '@cuberoot/mobile', 'typecheck'], cwd: CORE_ROOT });
    tasks.push({ id: 'mobile-tests', label: 'Mobile host tests',
      command: pnpm, args: ['--filter', '@cuberoot/mobile', 'test'], cwd: CORE_ROOT });
  }

  if (touchesHarmony) {
    tasks.push({ id: 'harmony-native-config', label: 'HarmonyOS native config check',
      command: process.execPath, args: ['apps/harmony/scripts/check-native-config.mjs'], cwd: CORE_ROOT });
    if (!options.noTypecheck) tasks.push({ id: 'harmony-typecheck', label: 'HarmonyOS host typecheck',
      command: pnpm, args: ['--filter', '@cuberoot/harmony', 'typecheck'], cwd: CORE_ROOT });
    tasks.push({ id: 'harmony-tests', label: 'HarmonyOS host tests',
      command: pnpm, args: ['--filter', '@cuberoot/harmony', 'test'], cwd: CORE_ROOT });
  }

  if (!options.noRelated) {
    if (affected(files, 'formula_layout')) {
      tasks.push({ id: 'formula-layout', label: 'Formula and trainer layout in Chromium',
        command: pnpm, args: ['--filter', '@cuberoot/client', 'test:alg-layout'], cwd: CORE_ROOT });
    }

    const sql = files.filter(file => file.startsWith('core/apps/api/') && file.endsWith('.sql'));
    if (sql.length) {
      const targets = fileContracts(sql, 'apps/api', ['tests']);
      if (targets.length) tasks.push({ id: 'server-sql-contracts', label: 'Server SQL contracts',
        command: pnpm, args: ['--filter', '@cuberoot/server', 'exec', 'vitest', 'run', ...targets], cwd: CORE_ROOT });
    }

    const clientCodeFiles = files
      .filter(f => /^core\/packages\/(?!platform\/).*\.(?:[cm]?[jt]sx?|css)$/.test(f) && !/\.test\.tsx?$/.test(f))
      .filter(f => existsSync(resolve(REPO_ROOT, f)))
      .map(f => normalizePath(relative(resolve(CORE_ROOT, 'packages/client'), resolve(REPO_ROOT, f))));

    if (clientCodeFiles.length > 0) {
      tasks.push({
        id: 'client-related',
        label: `Client related tests (${clientCodeFiles.length} changed files)`,
        command: pnpm,
        args: [
          '--filter',
          '@cuberoot/client',
          'exec',
          'vitest',
          'related',
          ...clientCodeFiles,
          '--run',
          '--passWithNoTests',
          '--exclude',
          'tests/analyzer_worker.test.ts',
          '--exclude',
          'tests/cross_trainer_reach.test.ts',
        ],
        cwd: CORE_ROOT,
      });
    }

    const serverCodeFiles = files
      .filter((f) => f.startsWith('core/apps/api/') && /\.(ts|tsx|mts|mjs|js)$/.test(f))
      .map((f) => f.slice('core/apps/api/'.length))
      .filter((f) => existsSync(resolve(CORE_ROOT, 'apps/api', f)));

    if (serverCodeFiles.length > 0) {
      tasks.push({
        id: 'server-related',
        label: `Server related unit tests (${serverCodeFiles.length} changed files)`,
        command: pnpm,
        args: [
          '--filter',
          '@cuberoot/server',
          'exec',
          'vitest',
          'related',
          ...serverCodeFiles,
          '--run',
          '--passWithNoTests',
          '--exclude',
          'tests/**/*_pg.test.ts',
        ],
        cwd: CORE_ROOT,
      });
    }

    const appUiCodeFiles = files
      .filter((f) => f.startsWith('core/packages/app-ui/') && /\.(ts|tsx|css)$/.test(f))
      .map((f) => f.slice('core/packages/app-ui/'.length))
      .filter((f) => existsSync(resolve(CORE_ROOT, 'packages/app-ui', f)));

    if (appUiCodeFiles.length > 0) {
      tasks.push({
        id: 'app-ui-related',
        label: `App UI related tests (${appUiCodeFiles.length} changed files)`,
        command: pnpm,
        args: ['--filter', '@cuberoot/app-ui', 'exec', 'vitest', 'related', ...appUiCodeFiles, '--run', '--passWithNoTests'],
        cwd: CORE_ROOT,
      });
    }
  }

  if (touchesDevPreview) {
    const devPreviewDir = resolve(CORE_ROOT, 'scripts/dev-preview');
    if (existsSync(devPreviewDir)) {
      const testFiles = readdirSync(devPreviewDir)
        .filter((name) => name.endsWith('.test.ts'))
        .sort()
        .map((name) => `scripts/dev-preview/${name}`);
      if (testFiles.length > 0) {
        tasks.push({
          id: 'dev-preview-tests',
          label: `Dev preview tests (${testFiles.length} files)`,
          command: process.execPath,
          args: ['--test', ...testFiles],
          cwd: CORE_ROOT,
        });
      }
    }
  }

  if (all || hasPrefix(['core/apps/api/src/index.ts', 'core/apps/api/src/routes/',
    'core/packages/shared/src/assistant_resources.ts', 'core/packages/client/app/[lang]/dev/api/page.tsx',
    'core/scripts/assistant-data-', 'core/scripts/assistant-acceptance.'])) {
    tasks.push({ id: 'assistant-data-contracts', label: 'Assistant resource and API catalog contracts',
      command: process.execPath, args: ['--test', 'scripts/assistant-data-audit.test.mts', 'scripts/assistant-acceptance.test.mts'], cwd: CORE_ROOT });
  }

  if (touchesCiScripts) {
    const ciDir = resolve(CORE_ROOT, 'scripts/ci');
    const ciTests = readdirSync(ciDir)
      .filter((name) => name.endsWith('.test.ts'))
      .sort()
      .map((name) => `scripts/ci/${name}`);
    if (ciTests.length > 0) {
      tasks.push({
        id: 'ci-scripts-tests',
        label: `CI script tests (${ciTests.length} files)`,
        command: process.execPath,
        args: ['--test', ...ciTests],
        cwd: CORE_ROOT,
      });
    }
  }

  if (touchesBoundaries) {
    tasks.push({
      id: 'boundaries',
      label: 'Architecture boundaries',
      command: process.execPath,
      args: ['scripts/check-architecture-boundaries.mjs', '--strict-baseline'],
      cwd: CORE_ROOT,
    });
  }

  const scriptChanges = structural.some(f => /^core\/scripts\/.*\.[cm]?[jt]s$/.test(f));
  if (options.knip || scriptChanges) {
    tasks.push({
      id: 'knip',
      label: 'Knip dead-code guard',
      command: pnpm,
      args: ['exec', 'knip', '--include', 'files,dependencies,unlisted,binaries', '--no-config-hints', '--no-progress'],
      cwd: CORE_ROOT,
    });
  }

  if (needsStandalone(files, structural)) {
    // Vercel checks test imports in a separate program. A combined check
    // can mask undeclared ambient types supplied by unrelated app modules.
    if (options.committedOnly && !options.noTypecheck) tasks.push({
      id: 'vercel-test-types', label: 'Vercel isolated test typecheck', command: pnpm,
      args: ['--filter', '@cuberoot/client', 'typecheck', '--singleThreaded', '--incremental', 'false', '--project', 'tsconfig.vercel-tests.json'],
      cwd: CORE_ROOT,
    });
    if (options.committedOnly) tasks.push({ id: 'standalone', label: 'Isolated Next production build',
      command: process.execPath, args: ['scripts/ci/build-snapshot.mts'], cwd: CORE_ROOT });
    else notes.push('High-risk Web inputs: the push hook will build the committed snapshot separately.');
  }

  return { tasks, notes };
}

interface TaskResult {
  task: CheckTask;
  code: number;
  durationMs: number;
  output: string;
}

function runTask(task: CheckTask): Promise<TaskResult> {
  return new Promise((resolveResult) => {
    const start = Date.now();
    const child = spawn(task.command, task.args, {
      cwd: task.cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const chunks: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => chunks.push(chunk));

    child.on('error', (err) => {
      resolveResult({
        task,
        code: 1,
        durationMs: Date.now() - start,
        output: err.stack || err.message,
      });
    });

    child.on('close', (code) => {
      resolveResult({
        task,
        code: code ?? 1,
        durationMs: Date.now() - start,
        output: Buffer.concat(chunks).toString('utf8'),
      });
    });
  });
}

async function runWithConcurrency(tasks: CheckTask[], concurrency: number): Promise<TaskResult[]> {
  const results: TaskResult[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const idx = nextIndex++;
      const task = tasks[idx];
      const result = await runTask(task);
      results[idx] = result;
      const secs = (result.durationMs / 1000).toFixed(1);
      const status = result.code === 0 ? 'PASS' : 'FAIL';
      console.log(`  [${status}] ${task.label} (${secs}s)`);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker()));
  return results;
}

function printHelp() {
  console.log(`Usage: pnpm check:push [options]

Fast pre-push verification: runs affected typechecks, all static guard tests,
and Vitest --related tests for your pending commits and working tree changes.

Options:
  --base <ref>       Compare against an explicit git ref (default: @{upstream} or origin/main)
  --committed-only   Only inspect committed changes pending push (ignore unstaged/untracked files)
  --all              Run client + server typecheck, static guards, and boundaries regardless of diff
  --boundaries       Also run architecture boundary scanner
  --knip             Force Knip even without added, deleted or moved scripts
  --no-typecheck     Skip typecheck steps
  --no-related       Skip Vitest --related steps
  --dry-run          Print planned checks without executing them
  -h, --help         Show this help message
`);
}

async function main() {
  const { values } = parseArgs({
    options: {
      base: { type: 'string' },
      'committed-only': { type: 'boolean', default: false },
      all: { type: 'boolean', default: false },
      boundaries: { type: 'boolean', default: false },
      knip: { type: 'boolean', default: false },
      'no-typecheck': { type: 'boolean', default: false },
      'no-related': { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });

  if (values.help) {
    printHelp();
    return;
  }

  const committedOnly = Boolean(values['committed-only']);
  const { base, files, addedOrMoved } = collectChangedFiles(values.base, { committedOnly });

  if (committedOnly && !values.all && files.length === 0) {
    console.log(`[check:push] No committed changes pending push${base ? ` vs ${base}` : ''}; skipping.`);
    return;
  }

  // A normal check on a clean, committed main revision shares the hook's receipt.
  // Diagnostic flags, partial plans and checks on loose files cannot create one.
  if (process.argv.length === 2 && files.length && base && runGit(['symbolic-ref', '-q', 'HEAD']) === 'refs/heads/main' &&
      runGit(['status', '--porcelain=v1', '-z']) === '') {
    await gate(runGit(['rev-parse', base])!, runGit(['rev-parse', 'HEAD'])!);
    return;
  }
  const effectiveAll = values.all || files.length === 0;
  const plan = buildPushCheckPlan(files, addedOrMoved, {
    committedOnly,
    all: effectiveAll,
    boundaries: values.boundaries,
    knip: values.knip,
    noTypecheck: values['no-typecheck'],
    noRelated: values['no-related'],
  });

  console.log(
    files.length > 0
      ? `[check:push] Detected ${files.length} changed file(s)${base ? ` vs ${base}` : ''}.`
      : `[check:push] No pending changes detected${base ? ` vs ${base}` : ''}; running baseline fast checks (--all).`,
  );

  if (plan.tasks.length === 0) {
    console.log('[check:push] No applicable checks for the current changes.');
    return;
  }

  if (values['dry-run']) {
    console.log('[check:push] Planned checks:');
    for (const task of plan.tasks) {
      const relCwd = relative(REPO_ROOT, task.cwd) || '.';
      console.log(`  - ${task.label}: (${relCwd}) ${task.command} ${task.args.join(' ')}`);
    }
    for (const note of plan.notes) {
      console.log(`[note] ${note}`);
    }
    return;
  }

  checkDirectives(files);
  const startedAt = Date.now();
  console.log(`[check:push] Running ${plan.tasks.length} check(s)...`);
  // Build dist/ before consumers, and reserve the isolated production build for
  // snapshots that passed all cheaper checks.
  const results = await runWithConcurrency(plan.tasks.filter(task => task.id === 'deps'), 1);
  if (results.every(result => result.code === 0)) {
    results.push(...await runWithConcurrency(plan.tasks.filter(task => !['deps', 'standalone'].includes(task.id)), 3));
  }
  if (results.every(result => result.code === 0)) {
    results.push(...await runWithConcurrency(plan.tasks.filter(task => task.id === 'standalone'), 1));
  }
  const failed = results.filter((r) => r.code !== 0);

  for (const res of failed) {
    console.error(`\n================ FAILED: ${res.task.label} ================`);
    console.error(res.output.trim());
    console.error('Failed command arguments:', JSON.stringify([res.task.command, ...res.task.args]));
  }

  for (const note of plan.notes) {
    console.log(`\n[note] ${note}`);
  }

  const totalSecs = ((Date.now() - startedAt) / 1000).toFixed(1);
  if (failed.length > 0) {
    console.error(`\n[check:push] ${failed.length}/${results.length} check(s) failed in ${totalSecs}s.`);
    process.exitCode = 1;
  } else {
    console.log(`\n[check:push] All ${results.length} check(s) passed in ${totalSecs}s.`);
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await main();
}
