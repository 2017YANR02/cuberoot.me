import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const CORE_ROOT = resolve(SCRIPT_DIR, '../..');
export const REPO_ROOT = resolve(CORE_ROOT, '..');
const CLIENT_TESTS_DIR = resolve(CORE_ROOT, 'packages/client/tests');

const EXTRA_STATIC_GUARDS = new Set([
  'account_delete.test.ts',
  'css-no-bare-interactive-descendant.test.ts',
  'dev-catalog-sync.test.ts',
  'dev-guards-drift.test.ts',
  'dev-schema-api-drift.test.ts',
  'no-raw-checkbox.test.ts',
  'no-raw-localstorage-setitem.test.ts',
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

  const collectDiff = (args: string[]) => {
    const out = runGit(args);
    if (!out) return;
    for (const line of out.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const parts = line.split('\t');
      const status = parts[0] ?? '';
      const paths = parts.slice(1).map(normalizePath).filter(Boolean);
      for (const p of paths) {
        files.add(p);
        if (/^[ADR]/.test(status)) addedOrMoved.add(p);
      }
    }
  };

  if (base) {
    collectDiff(['diff', '--name-status', `${base}...HEAD`]);
  }
  if (!options.committedOnly) {
    collectDiff(['diff', '--name-status']);
    collectDiff(['diff', '--cached', '--name-status']);

    const untracked = runGit(['ls-files', '--others', '--exclude-standard']);
    if (untracked) {
      for (const line of untracked.split(/\r?\n/)) {
        const p = normalizePath(line.trim());
        if (p) {
          files.add(p);
          addedOrMoved.add(p);
        }
      }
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

  const touchesClient =
    all ||
    hasPrefix([
      'core/packages/client/',
      'core/packages/shared/',
      'core/packages/app-ui/',
      'core/packages/visualcube/',
      'core/packages/timer-ui/',
      'core/packages/event-icon/',
      'core/packages/puzzle-solvers/',
      'core/packages/puzzle-render-core/',
    ]);

  const touchesServer =
    all ||
    hasPrefix([
      'core/apps/api/',
      'core/packages/shared/',
      'core/packages/visualcube/',
      'core/packages/puzzle-solvers/',
    ]);

  const touchesGuardsScope =
    touchesClient ||
    touchesServer ||
    hasPrefix(['.github/workflows/', '.codex/', 'core/scripts/', 'core/package.json', 'core/knip.json']);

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

  const touchesCiScripts = hasPrefix(['core/scripts/ci/']);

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

  if (touchesGuardsScope && guardTests.length > 0) {
    tasks.push({
      id: 'client-guards',
      label: `Static guards (${guardTests.length} files)`,
      command: pnpm,
      args: ['--filter', '@cuberoot/client', 'exec', 'vitest', 'run', ...guardTests],
      cwd: CORE_ROOT,
    });
  }

  if (!options.noRelated) {
    const clientCodeFiles = files
      .filter((f) => f.startsWith('core/packages/client/') && /\.(ts|tsx|mts|mjs|cjs|js|css)$/.test(f))
      .map((f) => f.slice('core/packages/client/'.length))
      .filter((f) => existsSync(resolve(CORE_ROOT, 'packages/client', f)));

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
      args: ['scripts/check-architecture-boundaries.mjs'],
      cwd: CORE_ROOT,
    });
  }

  if (options.knip) {
    tasks.push({
      id: 'knip',
      label: 'Knip dead-code guard',
      command: pnpm,
      args: ['exec', 'knip', '--include', 'files,dependencies,unlisted,binaries', '--no-config-hints', '--no-progress'],
      cwd: CORE_ROOT,
    });
  }

  if (hasPrefix(['core/packages/shared/src/'])) {
    notes.push('Detected changes in core/packages/shared/src/: run `pnpm --filter @cuberoot/shared build` before committing if dist/ is stale.');
  }
  if (hasPrefix(['core/apps/miniprogram/src/'])) {
    notes.push('Detected changes in core/apps/miniprogram/src/: run `pnpm --filter @cuberoot/miniprogram build` to refresh dist/.');
  }
  if (!options.knip && structural.some((f) => /^core\/scripts\/.*\.(ts|mts|js|mjs|cjs)$/.test(f))) {
    notes.push('Added or moved script under core/scripts/: verify core/knip.json entry points (or run `pnpm check:push --knip`).');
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
      env: { ...process.env, FORCE_COLOR: '1' },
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
  --knip             Also run Knip dead-code guard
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

  const effectiveAll = values.all || files.length === 0;
  const plan = buildPushCheckPlan(files, addedOrMoved, {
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

  const startedAt = Date.now();
  console.log(`[check:push] Running ${plan.tasks.length} check(s)...`);
  const results = await runWithConcurrency(plan.tasks, 3);
  const failed = results.filter((r) => r.code !== 0);

  for (const res of failed) {
    console.error(`\n================ FAILED: ${res.task.label} ================`);
    console.error(res.output.trim());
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
