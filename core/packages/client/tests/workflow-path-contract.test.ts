import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { STAGE_SOLVER_ASSETS } from '../../../scripts/copy-stage-solver-assets.mts';
import { buildStages } from '../scripts/profile-build.mts';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

function repoPath(...segments: string[]): string {
  return segments.join('/');
}

function corePath(...segments: string[]): string {
  return repoPath('core', ...segments);
}

function packagePath(packageName: string, ...segments: string[]): string {
  return corePath('packages', packageName, ...segments);
}

function appPath(appName: string, ...segments: string[]): string {
  return corePath('apps', appName, ...segments);
}

function jobPath(jobName: string, ...segments: string[]): string {
  return corePath('jobs', jobName, ...segments);
}

function readWorkflow(workflowName: string): string {
  return readFileSync(join(REPO_ROOT, '.github', 'workflows', workflowName), 'utf8');
}

function workflowNames(): string[] {
  return readdirSync(join(REPO_ROOT, '.github', 'workflows'))
    .filter((name) => name.endsWith('.yml') || name.endsWith('.yaml'));
}

function readWorkspacePackage(packageName: string): {
  root: string;
  manifest: {
    dependencies?: Record<string, string>;
    optionalDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
  };
} {
  const directoryName = packageName.slice('@cuberoot/'.length);
  const matches = [appPath(directoryName), packagePath(directoryName), jobPath(directoryName)]
    .filter((root) => {
      const manifestPath = join(REPO_ROOT, ...root.split('/'), 'package.json');
      if (!existsSync(manifestPath)) return false;
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { name?: string };
      return manifest.name === packageName;
    });
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one ${packageName} workspace, found ${matches.length}`);
  }
  const root = matches[0];
  if (!root) throw new Error(`Missing ${packageName} workspace after validation`);
  return {
    root,
    manifest: JSON.parse(readFileSync(
      join(REPO_ROOT, ...root.split('/'), 'package.json'),
      'utf8',
    )) as {
      dependencies?: Record<string, string>;
      optionalDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    },
  };
}

function workspaceDependencyClosure(packageName: string): string[] {
  const pending = [packageName];
  const roots = new Set<string>();
  const visited = new Set<string>();

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    const { root, manifest } = readWorkspacePackage(current);
    roots.add(`${root}/**`);
    for (const [dependency, version] of Object.entries({ ...manifest.dependencies, ...manifest.optionalDependencies })) {
      if (dependency.startsWith('@cuberoot/') && version.startsWith('workspace:')) {
        pending.push(dependency);
      }
    }
  }

  return [...roots].sort();
}

function readStepLines(workflowName: string, stepName: string): { lines: string[]; stepIndent: number } {
  const lines = readWorkflow(workflowName).split(/\r?\n/);
  const header = `- name: ${stepName}`;
  const stepStart = lines.findIndex((line) => line.trim() === header || line.trim().replace(/ \(\w+\)$/, '') === header);
  if (stepStart < 0) throw new Error(`Missing workflow step ${stepName} in ${workflowName}`);
  const stepIndent = indentation(lines[stepStart]);
  const stepEnd = lines.findIndex((line, index) => (
    index > stepStart
    && line.trim()
    && (
      indentation(line) < stepIndent
      || (line.trim().startsWith('- ') && indentation(line) === stepIndent)
    )
  ));
  const end = stepEnd < 0 ? lines.length : stepEnd;
  return { lines: lines.slice(stepStart + 1, end), stepIndent };
}

function readStepRun(workflowName: string, stepName: string): string {
  const { lines, stepIndent } = readStepLines(workflowName, stepName);
  const run = lines.findIndex((line) => (
    indentation(line) === stepIndent + 2
    && line.trim() === 'run: |'
  ));
  if (run < 0) throw new Error(`Missing run block for ${stepName} in ${workflowName}`);
  const runIndent = indentation(lines[run]);
  return lines.slice(run + 1)
    .filter((line) => line.trim() && !line.trimStart().startsWith('#'))
    .map((line) => line.slice(Math.min(line.length, runIndent + 2)))
    .join('\n');
}

function readStepEnv(workflowName: string, stepName: string): Record<string, string> {
  const { lines, stepIndent } = readStepLines(workflowName, stepName);
  const envStart = lines.findIndex((line) => (
    indentation(line) === stepIndent + 2
    && line.trim() === 'env:'
  ));
  if (envStart < 0) throw new Error(`Missing env block for ${stepName} in ${workflowName}`);
  const envIndent = indentation(lines[envStart]);
  const envEndOffset = lines.slice(envStart + 1).findIndex((line) => (
    line.trim() && indentation(line) <= envIndent
  ));
  const envEnd = envEndOffset < 0 ? lines.length : envStart + 1 + envEndOffset;
  return Object.fromEntries(lines.slice(envStart + 1, envEnd)
    .filter((line) => line.trim())
    .map((line) => {
      const entry = line.trim().match(/^([A-Z0-9_]+):\s*(.+)$/);
      if (!entry) throw new Error(`Unsupported env YAML for ${stepName}: ${line.trim()}`);
      return [entry[1], entry[2]];
    }));
}

const affectedPaths: Record<string, string[]> = JSON.parse(
  readFileSync(join(REPO_ROOT, 'core/scripts/ci/affected-paths.json'), 'utf8'),
);

const WORKSPACE_INPUT_OVERRIDES: Readonly<Record<string, readonly string[]>> = {
  '@cuberoot/stack-kernel': [
    packagePath('stack-kernel', 'package.json'),
    packagePath('stack-kernel', 'pkg', '**'),
  ],
};

const CONSUMER_WORKSPACE_ROOTS = {
  client: [packagePath('client'), appPath('web')],
  server: [packagePath('server'), appPath('api')],
} as const;

function readConsumerPackageJson(consumer: keyof typeof CONSUMER_WORKSPACE_ROOTS): {
  dependencies?: Record<string, string>;
} {
  const expectedName = `@cuberoot/${consumer}`;
  const matches = CONSUMER_WORKSPACE_ROOTS[consumer].filter((root) => {
    const manifestPath = join(REPO_ROOT, ...root.split('/'), 'package.json');
    if (!existsSync(manifestPath)) return false;
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { name?: string };
    return manifest.name === expectedName;
  });
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one ${expectedName} workspace, found ${matches.length}`);
  }
  const workspaceRoot = matches[0];
  if (!workspaceRoot) throw new Error(`Missing ${expectedName} workspace after validation`);
  return JSON.parse(readFileSync(join(REPO_ROOT, ...workspaceRoot.split('/'), 'package.json'), 'utf8')) as {
    dependencies?: Record<string, string>;
  };
}

function workspaceDependencyInputs(consumer: keyof typeof CONSUMER_WORKSPACE_ROOTS): string[] {
  return Object.entries(readConsumerPackageJson(consumer).dependencies ?? {})
    .filter(([name, version]) => name.startsWith('@cuberoot/') && version.startsWith('workspace:'))
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([name]) => WORKSPACE_INPUT_OVERRIDES[name] ?? [packagePath(name.slice('@cuberoot/'.length), '**')]);
}

const CORE_PATHS = [
  repoPath('.node-version'),
  packagePath('server', '**'),
  appPath('api', '**'),
  corePath('vendor', 'app-foundation', 'app-foundation-employee-workspace-*.tgz'),
  ...workspaceDependencyInputs('server'),
  corePath('cube555-daemon', 'Daemon.java'),
  corePath('package.json'),
  corePath('pnpm-lock.yaml'),
  corePath('pnpm-workspace.yaml'),
  corePath('tsconfig.base.json'),
  corePath('patches', '**'),
  corePath('scripts', 'build-cubing-worker.mjs'),
  corePath('scripts', 'resolve-workspace-path.mjs'),
  repoPath('ops', 'systemd', 'cuberoot-drive-compression.service'),
  repoPath('ops', 'bin', 'provision-assistant-reader.sql'),
  repoPath('ops', 'nginx', 'purge-api-cache.ts'),
  repoPath('ops', 'maintenance', 'prune-api-releases.ts'),
  repoPath('ops', 'systemd', 'cuberoot-assistant-knowledge.service'),
  repoPath('ops', 'systemd', 'cuberoot-assistant-knowledge.timer'),
  repoPath('.github', 'workflows', 'deploy_core.yml'),
] as const;

const NEXT_PATHS = [
  repoPath('.node-version'),
  packagePath('client', '**'),
  `!${packagePath('client', 'tests', '**')}`,
  appPath('web', '**'),
  // The Web renderer consumes stack-kernel through puzzle-render-core now;
  // moving that import must not remove its versioned WASM from deploy inputs.
  ...([...workspaceDependencyInputs('client'), ...WORKSPACE_INPUT_OVERRIDES['@cuberoot/stack-kernel']].sort()),
  corePath('package.json'),
  corePath('pnpm-lock.yaml'),
  corePath('pnpm-workspace.yaml'),
  corePath('tsconfig.base.json'),
  corePath('turbo.json'),
  corePath('patches', '**'),
  corePath('vendor', 'continuous-corners-*.tgz'),
  corePath('vendor', 'xlsx-*.tgz'),
  ...['careers-ui', 'collaborative-documents', 'employee-workspace', 'icons', 'image-compression', 'navigation-ui', 'registration-ui', 'space-viewer', 'ui-controls']
    .map(name => corePath('vendor', 'app-foundation', `app-foundation-${name}-*.tgz`)),
  corePath('scripts', 'resolve-workspace-path.mjs'),
  corePath('scripts', 'build-cubing-worker.mjs'),
  corePath('scripts', 'build-video-recon-workers.mjs'),
  corePath('scripts', 'copy-maplibre-assets.mts'),
  corePath('scripts', 'vercel-ignore-build.ts'),
  corePath('scripts', 'ci', 'wait-web-checks.ts'),
  repoPath('ops', 'systemd', 'cuberoot-next.service'),
  repoPath('.github', 'workflows', 'deploy_next.yml'),
] as const;

const STATS_PATHS = [
  packagePath('stats-build', 'src', '**', '*.ts'),
  jobPath('stats-build', 'src', '**', '*.ts'),
  corePath('scripts', 'resolve-workspace-path.mjs'),
  repoPath('ops', 'maintenance', 'stats-capacity.ts'),
  repoPath('.github', 'workflows', 'stats.yml'),
] as const;

const TEST_PATHS = [
  repoPath('.node-version'),
  repoPath('.githooks', 'pre-commit'),
  repoPath('.githooks', 'post-commit'),
  repoPath('.githooks', 'pre-push'),
  repoPath('.codex', 'hooks', 'recon-ground-truth-gate.mts'),
  repoPath('.codex', 'hooks.json'),
  corePath('**'),
  `!${packagePath('platform', '**')}`,
  repoPath('solver', '333opt', 'inject.mjs'),
  repoPath('solver', '333opt', 'data_paths.mjs'),
  repoPath('docs', 'compliance', 'filing-and-identity.md'),
  repoPath('docs', 'product', 'apps', 'mobile-app-roadmap.md'),
  repoPath('docs', 'product', 'platform', 'platform-capability-manifest.json'),
  repoPath('docs', 'product', 'platform', 'history', 'platform-unification-plan.md'),
  'sync_upstream.ts',
  repoPath('.sync', '**'),
  repoPath('scripts', 'upstream', '**'),
  repoPath('ops', 'nginx', '**'),
  repoPath('ops', 'maintenance', '**'),
  repoPath('ops', 'vercel-ban-relay', 'competition-rule.json'),
  repoPath('ops', 'systemd', 'cuberoot-drive-compression.service'),
  repoPath('ops', 'bin', 'pg-dump-recon.sh'),
  repoPath('ops', 'bin', 'provision-assistant-reader.sql'),
  repoPath('ops', 'systemd', 'pg-dump-recon.service'),
  repoPath('.github', 'workflows', 'backup_recon.yml'),
  repoPath('.github', 'workflows', 'best2x2_drift.yml'),
  repoPath('.github', 'workflows', 'deploy_core.yml'),
  repoPath('.github', 'workflows', 'cleanup_api_staging.yml'),
  repoPath('.github', 'workflows', 'deploy_next.yml'),
  repoPath('.github', 'workflows', 'icons_drift.yml'),
  repoPath('.github', 'workflows', 'regulation_drift.yml'),
  repoPath('.github', 'workflows', 'sq1_pbl_drift.yml'),
  repoPath('.github', 'workflows', 'stats.yml'),
  repoPath('.github', 'workflows', 'test.yml'),
  repoPath('.github', 'workflows', 'app_release.yml'),
  repoPath('.github', 'workflows', 'manual_app_build.yml'),
  repoPath('.github', 'workflows', 'update_upcoming.yml'),
] as const;

const DESKTOP_PATHS = [
  repoPath('.node-version'),
  repoPath('.github', 'workflows', 'test.yml'),
  corePath('package.json'),
  corePath('pnpm-lock.yaml'),
  corePath('pnpm-workspace.yaml'),
  corePath('tsconfig.base.json'),
  corePath('patches', '**'),
  corePath('scripts', 'build-cubing-worker.mjs'),
  ...workspaceDependencyClosure('@cuberoot/desktop'),
] as const;

function indentation(line: string): number {
  return line.length - line.trimStart().length;
}

function blockEnd(lines: string[], start: number, parentIndent: number): number {
  for (let index = start + 1; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed && !trimmed.startsWith('#') && indentation(lines[index]) <= parentIndent) {
      return index;
    }
  }
  return lines.length;
}

function findMappingKey(
  lines: string[],
  key: string,
  start: number,
  end: number,
  expectedIndent: number,
): number {
  const needle = `${key}:`;
  for (let index = start; index < end; index += 1) {
    if (indentation(lines[index]) === expectedIndent && lines[index].trim() === needle) {
      return index;
    }
  }
  throw new Error(`Missing YAML mapping key ${key}`);
}

function parseYamlScalar(source: string): string {
  if (source.startsWith("'")) {
    if (!source.endsWith("'")) throw new Error(`Unterminated single-quoted YAML scalar: ${source}`);
    return source.slice(1, -1).replaceAll("''", "'");
  }
  if (source.startsWith('"')) return JSON.parse(source) as string;
  if (/\s+#/.test(source)) return source.replace(/\s+#.*$/, '');
  return source;
}

function readEventPaths(workflowName: string, eventName: 'pull_request' | 'push'): string[] {
  const source = readWorkflow(workflowName);
  const lines = source.split(/\r?\n/);
  const on = findMappingKey(lines, 'on', 0, lines.length, 0);
  const onEnd = blockEnd(lines, on, 0);
  const event = findMappingKey(lines, eventName, on + 1, onEnd, 2);
  const eventEnd = blockEnd(lines, event, 2);
  const paths = findMappingKey(lines, 'paths', event + 1, eventEnd, 4);
  const pathsEnd = blockEnd(lines, paths, 4);

  const values: string[] = [];
  for (let index = paths + 1; index < pathsEnd; index += 1) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (indentation(lines[index]) <= 4 || !trimmed.startsWith('- ')) {
      throw new Error(`Unsupported paths YAML at ${workflowName}:${index + 1}`);
    }
    values.push(parseYamlScalar(trimmed.slice(2).trim()));
  }
  if (!values.length) throw new Error(`No on.${eventName}.paths entries in ${workflowName}`);
  return values;
}

function globPattern(pattern: string): RegExp {
  let source = '^';
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === '*' && pattern[index + 1] === '*') {
      if (pattern[index + 2] === '/') {
        source += '(?:.*/)?';
        index += 2;
      } else {
        source += '.*';
        index += 1;
      }
    } else if (char === '*') {
      source += '[^/]*';
    } else if (char === '?') {
      source += '[^/]';
    } else {
      source += char.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
    }
  }
  return new RegExp(`${source}$`);
}

function workflowTriggers(patterns: string[], changedPaths: string[]): boolean {
  if (!patterns.some((pattern) => !pattern.startsWith('!'))) {
    throw new Error('GitHub paths filters require at least one positive pattern');
  }
  return changedPaths.some((changedPath) => {
    const normalizedPath = changedPath.replaceAll('\\', '/');
    let included = false;
    for (const entry of patterns) {
      const excluded = entry.startsWith('!');
      const pattern = excluded ? entry.slice(1) : entry;
      if (globPattern(pattern).test(normalizedPath)) included = !excluded;
    }
    return included;
  });
}

describe('deployment workflow path contracts', () => {
  it('serializes workflows that share mutable server staging or backup paths', () => {
    const groups = {
      'deploy_nginx.yml': 'deploy-web-ops-config',
      'deploy_ops_bin.yml': 'deploy-ops-bin',
      'deploy_fmc.yml': 'deploy-fmc',
      'deploy_traffic_guard.yml': 'deploy-traffic-guard',
      'sync_toolkit.yml': 'sync-static-toolkit',
      'dump_comps.yml': 'dump-comp-snapshots',
      'backup_recon.yml': 'backup-recon-data',
    };
    for (const [workflow, group] of Object.entries(groups)) {
      expect(readWorkflow(workflow)).toContain(`concurrency:\n  group: ${group}\n  cancel-in-progress: false`);
    }
    expect(readWorkflow('sor.yml')).toContain("group: ${{ github.event_name == 'push' && 'sor-check' || 'sor-production' }}");
  });

  it('queues every core-api writer without evicting unrelated pending releases', () => {
    const members = workflowNames().filter(name => readWorkflow(name).includes('group: deploy-core-production'));
    expect(members.sort()).toEqual(['cleanup_api_staging.yml', 'cube555_native.yml', 'deploy_core.yml', 'deploy_cubeopt_native.yml', 'wca_data_maintenance.yml', 'wca_data_release.yml']);
    for (const name of members) {
      const block = readWorkflow(name).match(/group: deploy-core-production\n(?:\s+(?:#.*|cancel-in-progress: false|queue: max)\n)+/)?.[0] ?? '';
      expect(block).toContain('cancel-in-progress: false');
      expect(block).toContain('queue: max');
    }
    const native = readWorkflow('cube555_native.yml');
    expect(native).toContain('id: stop_core_api');
    expect(native).toContain("if: (failure() || cancelled()) && steps.stop_core_api.outcome != '' && steps.stop_core_api.outcome != 'skipped'");
  });

  it('confines ops staging and cleanup to the directory created by that workflow run', () => {
    for (const [name, prefix] of [
      ['deploy_ops_bin.yml', 'cuberoot-ops-bin'],
      ['deploy_nginx.yml', 'cuberoot-web-ops'],
    ]) {
      const source = readWorkflow(name);
      expect(source).toContain(`DEPLOY_STAGE: /tmp/${prefix}-${'${{ github.run_id }}'}-${'${{ github.run_attempt }}'}`);
      expect(source).toContain("always() && steps.staging.outputs.created == 'true'");
      expect(source).not.toMatch(/\/tmp\/\*\.(?:sh|conf\.new)/);
      const cleanup = readStepRun(name, "Remove this run's staging files");
      expect(cleanup).toContain('[[ ! -L "$DEPLOY_STAGE" ]]');
      expect(cleanup).toContain('"$(realpath -e -- "$DEPLOY_STAGE")" = "$DEPLOY_STAGE"');
      expect(cleanup).toContain('find "$DEPLOY_STAGE" -xdev -mindepth 1 -maxdepth 1 -type f -delete');
      expect(cleanup).toContain('rmdir -- "$DEPLOY_STAGE"');
      expect(cleanup).not.toContain('rm -r');
    }
  });

  const corePaths = readEventPaths('deploy_core.yml', 'push');
  const nextPaths = readEventPaths('deploy_next.yml', 'push');
  const statsPaths = readEventPaths('stats.yml', 'push');
  const testPushPaths = readEventPaths('test.yml', 'push');
  const testPullRequestPaths = readEventPaths('test.yml', 'pull_request');

  it('checks and deploys changes to the shared chat UI', () => {
    const path = packagePath('app-ui', 'src', 'chat', 'ChatPanel.tsx');
    expect(workflowTriggers(testPushPaths, [path])).toBe(true);
    expect(workflowTriggers(affectedPaths['client'], [path])).toBe(true);
    expect(workflowTriggers(nextPaths, [path])).toBe(true);
  });

  it('runs client regressions when the automatic reconstruction gate changes', () => {
    const clientPaths = affectedPaths['client'];
    for (const path of ['.githooks/pre-commit', '.codex/hooks/recon-ground-truth-gate.mts',
      '.codex/hooks.json', 'core/scripts/recon-ground-truth-gate.mjs',
      'core/packages/client/tests/fixtures/recon-workbook/new-record.json']) {
      expect(workflowTriggers(testPushPaths, [path]), path).toBe(true);
      expect(workflowTriggers(clientPaths, [path]), path).toBe(true);
    }
  });

  it('keeps a pending web release verifiable across a later non-deploying push', () => {
    const apple = ['core/scripts/apple-review.mjs'];
    expect(workflowTriggers(testPushPaths, apple)).toBe(true);
    expect(workflowTriggers(nextPaths, apple)).toBe(false);
    const concurrency = readWorkflow('test.yml').split('\nconcurrency:\n')[1].split('\njobs:')[0];
    expect(concurrency).toContain("github.event_name == 'push' && github.run_id || github.ref");
    expect(concurrency).toContain("cancel-in-progress: ${{ github.event_name == 'pull_request' }}");
    for (const hook of ['.githooks/post-commit', '.githooks/pre-push']) {
      expect(workflowTriggers(testPushPaths, [hook])).toBe(true);
      expect(workflowTriggers(affectedPaths.client, [hook])).toBe(true);
    }
  });

  it('bounds Next transfers and reuses live bytes without modifying the live release', () => {
    const transfer = readStepRun('deploy_next.yml', 'rsync standalone + systemd unit');
    const step = readStepLines('deploy_next.yml', 'rsync standalone + systemd unit').lines.join('\n');
    expect(step).toContain('timeout-minutes: 27');
    expect(transfer.trimStart()).toMatch(/^set -o pipefail\n/);
    expect(transfer).toContain('for i in 1 2; do');
    expect(transfer).toContain('timeout --kill-after=15s 480s rsync -az --checksum');
    expect(transfer).toContain("split -t '\\0' -n r/8");
    expect(transfer).toContain('--from0 --files-from="$1"');
    expect(transfer).toContain('xargs -0 -n 1 -P 8');
    expect(transfer).toContain('timeout --kill-after=15s 480s rsync -az --checksum --delete-delay');
    expect(transfer.indexOf('xargs -0 -n 1 -P 8')).toBeLessThan(transfer.indexOf('--delete-delay'));
    expect(transfer).toContain('--partial --timeout=60 --stats --copy-dest=/www/wwwroot/toolkit-next');
    expect(transfer).toContain(':/www/wwwroot/toolkit-next.new/');
    expect(transfer).not.toMatch(/--(?:inplace|link-dest)|tar\.gz/);
    const deploy = readStepRun('deploy_next.yml', 'Deploy + restart');
    expect(deploy).not.toContain('rm -rf "$STAGE"');
    expect(deploy).toContain('mv "$LIVE" "$BACKUP"');
    expect(deploy).toContain('mv "$STAGE" "$LIVE"');
    expect(deploy).toContain('mv "$BACKUP" "$LIVE"');
    expect(readWorkflow('deploy_next.yml')).toContain('cancel-in-progress: false');
  });

  it('keeps the Core deploy boundary limited to real API production inputs', () => {
    expect(corePaths).toEqual(CORE_PATHS);

    const cases = [
      [packagePath('server', 'src', 'index.ts'), true],
      [appPath('api', 'src', 'index.ts'), true],
      [packagePath('shared', 'src', 'account.ts'), true],
      [packagePath('visualcube', 'src', 'index.ts'), true],
      [packagePath('vendor-sr-puzzlegen', 'src', 'index.ts'), true],
      [packagePath('puzzle-render-core', 'src', 'index.ts'), true],
      [packagePath('puzzle-solvers', 'src', 'clock.ts'), true],
      [packagePath('puzzle-solvers', 'src', 'sq2.ts'), true],
      [corePath('cube555-daemon', 'Daemon.java'), true],
      [corePath('package.json'), true],
      [corePath('pnpm-lock.yaml'), true],
      [corePath('pnpm-workspace.yaml'), true],
      [corePath('tsconfig.base.json'), true],
      [corePath('patches', 'cubing@0.63.3.patch'), true],
      [corePath('scripts', 'build-cubing-worker.mjs'), true],
      [corePath('scripts', 'resolve-workspace-path.mjs'), true],
      [repoPath('.github', 'workflows', 'deploy_core.yml'), true],
      [packagePath('client', 'app', '[lang]', 'page.tsx'), false],
      [appPath('web', 'app', '[lang]', 'page.tsx'), false],
      [packagePath('mobile', 'src', 'App.tsx'), false],
      [appPath('mobile', 'src', 'App.tsx'), false],
      [packagePath('miniprogram', 'src', 'app.ts'), false],
      [appPath('miniprogram', 'src', 'app.ts'), false],
      [packagePath('stack-kernel', 'src', 'lib.rs'), false],
      [repoPath('ops', 'nginx', 'api.cuberoot.me.conf'), false],
    ] as const;

    for (const [path, expected] of cases) {
      expect(workflowTriggers(corePaths, [path]), path).toBe(expected);
    }
  });

  it('keeps the Next deploy boundary aligned with its build and runtime inputs', () => {
    expect(nextPaths).toEqual(NEXT_PATHS);
    const renderer = JSON.parse(readFileSync(
      join(REPO_ROOT, packagePath('puzzle-render-core', 'package.json')), 'utf8',
    ));
    expect(renderer.dependencies['@cuberoot/stack-kernel']).toBe('workspace:*');

    const cases = [
      [packagePath('client', 'app', '[lang]', 'page.tsx'), true],
      [packagePath('client', 'tests', 'workflow-path-contract.test.ts'), false],
      [appPath('web', 'app', '[lang]', 'page.tsx'), true],
      [packagePath('shared', 'src', 'account.ts'), true],
      [packagePath('visualcube', 'src', 'index.ts'), true],
      [packagePath('vendor-sr-puzzlegen', 'src', 'index.ts'), true],
      [packagePath('stack-kernel', 'pkg', 'stack_kernel_bg.wasm'), true],
      [packagePath('stack-kernel', 'src', 'lib.rs'), false],
      [packagePath('puzzle-render-core', 'src', 'index.ts'), true],
      [packagePath('puzzle-solvers', 'src', 'clock.ts'), true],
      [packagePath('puzzle-solvers', 'src', 'sq2.ts'), true],
      [corePath('package.json'), true],
      [corePath('pnpm-lock.yaml'), true],
      [corePath('pnpm-workspace.yaml'), true],
      [corePath('tsconfig.base.json'), true],
      [corePath('patches', 'cubing@0.63.3.patch'), true],
      [corePath('vendor', 'xlsx-0.20.3.tgz'), true],
      [corePath('scripts', 'resolve-workspace-path.mjs'), true],
      [corePath('scripts', 'build-cubing-worker.mjs'), true],
      [repoPath('ops', 'systemd', 'cuberoot-next.service'), true],
      [repoPath('.github', 'workflows', 'deploy_next.yml'), true],
      [packagePath('server', 'src', 'index.ts'), false],
      [appPath('api', 'src', 'index.ts'), false],
      [packagePath('mobile', 'src', 'App.tsx'), false],
      [appPath('mobile', 'src', 'App.tsx'), false],
      [packagePath('miniprogram', 'src', 'app.ts'), false],
      [appPath('miniprogram', 'src', 'app.ts'), false],
      [repoPath('ops', 'nginx', 'www.cuberoot.me.conf'), false],
    ] as const;

    for (const [path, expected] of cases) {
      expect(workflowTriggers(nextPaths, [path]), path).toBe(expected);
    }
  });

  it('checks and deploys every script in the actual client build plan and its Turbo config', () => {
    const { root, manifest } = readWorkspacePackage('@cuberoot/client');
    const stages = buildStages(manifest.scripts!);
    const inputs = stages.flat()
      .filter(argument => /(?:^|\/)scripts\/.*\.[cm]?[jt]s$/.test(argument))
      .map(argument => relative(REPO_ROOT, resolve(REPO_ROOT, root, argument)).replaceAll('\\', '/'));
    expect(inputs.length).toBeGreaterThan(0);
    const clientPaths = affectedPaths['client'];
    for (const path of [...inputs, corePath('turbo.json')]) {
      expect(workflowTriggers(nextPaths, [path]), `deploy: ${path}`).toBe(true);
      expect(workflowTriggers(testPushPaths, [path]), `test workflow: ${path}`).toBe(true);
      expect(workflowTriggers(clientPaths, [path]), `client checks: ${path}`).toBe(true);
    }
  });

  it('checks and deploys local packages consumed by the client dependency closure', () => {
    const clientPaths = affectedPaths['client'];
    const inputs = workspaceDependencyClosure('@cuberoot/client').flatMap(pattern => {
      const root = pattern.slice(0, -3);
      const manifest = JSON.parse(readFileSync(join(REPO_ROOT, root, 'package.json'), 'utf8'));
      return Object.values<string>({ ...manifest.dependencies, ...manifest.optionalDependencies })
        .filter(version => version.startsWith('file:'))
        .map(version => relative(REPO_ROOT, resolve(REPO_ROOT, root, version.slice(5))).replaceAll('\\', '/'));
    });
    expect(inputs.length).toBeGreaterThan(0);
    for (const path of new Set(inputs)) {
      expect(workflowTriggers(nextPaths, [path]), `deploy: ${path}`).toBe(true);
      expect(workflowTriggers(clientPaths, [path]), `client checks: ${path}`).toBe(true);
    }
    for (const path of ['core/vendor/app-foundation/README.md',
      'core/vendor/app-foundation/app-foundation-payments-0.1.3.tgz',
      'core/vendor/app-foundation/app-foundation-workspace-ui-0.1.0.tgz']) {
      expect(workflowTriggers(nextPaths, [path]), `unconsumed deploy input: ${path}`).toBe(false);
      expect(workflowTriggers(clientPaths, [path]), `unconsumed client input: ${path}`).toBe(false);
    }
  });

  it('keeps the stats workflow limited to stats-build source changes in either layout', () => {
    expect(statsPaths).toEqual(STATS_PATHS);

    const cases = [
      [packagePath('stats-build', 'src', 'elevation.ts'), true],
      [packagePath('stats-build', 'src', 'bin', 'compute.ts'), true],
      [jobPath('stats-build', 'src', 'elevation.ts'), true],
      [jobPath('stats-build', 'src', 'bin', 'compute.ts'), true],
      [corePath('scripts', 'resolve-workspace-path.mjs'), true],
      [jobPath('wb-build', 'src', 'index.ts'), false],
      [jobPath('alg-build', 'src', 'index.ts'), false],
      [appPath('web', 'app', '[lang]', 'page.tsx'), false],
      [appPath('api', 'src', 'index.ts'), false],
    ] as const;

    for (const [path, expected] of cases) {
      expect(workflowTriggers(statsPaths, [path]), path).toBe(expected);
    }
  });

  it('builds stats runtime dependencies before every workflow tsx entrypoint', () => {
    const { manifest } = readWorkspacePackage('@cuberoot/stats-build');
    expect(manifest.scripts?.['build:deps']).toBe(
      'pnpm --filter "@cuberoot/stats-build^..." -r run build',
    );

    const statsWorkflows = workflowNames()
      .map((name) => [name, readWorkflow(name)] as const)
      .filter(([, workflow]) => (
        workflow.includes('resolve-workspace-path.mjs @cuberoot/stats-build')
        && /npx tsx src\/bin\//.test(workflow)
      ));

    expect(statsWorkflows.length).toBeGreaterThan(0);
    for (const [name, workflow] of statsWorkflows) {
      const dependencyBuild = workflow.indexOf(
        'pnpm --filter @cuberoot/stats-build build:deps',
      );
      const firstRuntimeEntrypoint = workflow.search(/npx tsx src\/bin\//);
      expect(dependencyBuild, name).toBeGreaterThan(-1);
      expect(firstRuntimeEntrypoint, name).toBeGreaterThan(dependencyBuild);
    }
  });

  it('fails workspace resolution before publishing an empty workflow output', () => {
    const expectedResolverCalls = {
      'backup_recon.yml': 1,
      'best2x2_drift.yml': 1,
      'deploy_core.yml': 1,
      'deploy_next.yml': 1,
      'icons_drift.yml': 1,
      'regulation_drift.yml': 1,
      'sq1_pbl_drift.yml': 1,
      'stats.yml': 2,
      'test.yml': 4,
      'update_upcoming.yml': 1,
    } as const;

    for (const [workflowName, expectedCalls] of Object.entries(expectedResolverCalls)) {
      const workflow = readWorkflow(workflowName);
      expect(workflow).not.toMatch(
        /echo\s+"(?:api|icons|mobile|stats|web)=\$\(node scripts\/resolve-workspace-path\.mjs/,
      );
      const assignments = [...workflow.matchAll(
        /^[ \t]+(api|icons|mobile|stats|web)="\$\(node scripts\/resolve-workspace-path\.mjs (@cuberoot\/[^)]+)\)"$/gm,
      )];
      expect(assignments, workflowName).toHaveLength(expectedCalls);
      const assignmentOutputPairs = [...workflow.matchAll(
        /^[ \t]+(api|icons|mobile|stats|web)="\$\(node scripts\/resolve-workspace-path\.mjs @cuberoot\/[^)]+\)"\n[ \t]+echo "\1=\$\1" >> "\$GITHUB_OUTPUT"$/gm,
      )];
      expect(assignmentOutputPairs, workflowName).toHaveLength(expectedCalls);
    }
  });

  it('runs cross-layer contract tests when their nginx evidence changes', () => {
    expect(testPushPaths).toEqual(TEST_PATHS);
    expect(testPullRequestPaths).toEqual(['**']);
    for (const paths of [testPushPaths]) {
      expect(workflowTriggers(paths, [repoPath('ops', 'nginx', 'www.cuberoot.me.conf')])).toBe(true);
      expect(workflowTriggers(paths, [repoPath('ops', 'nginx', 'api.cuberoot.me.conf')])).toBe(true);
      expect(workflowTriggers(paths, [repoPath('ops', 'vercel-ban-relay', 'competition-rule.json')])).toBe(true);
      expect(workflowTriggers(paths, [repoPath('.github', 'workflows', 'stats.yml')])).toBe(true);
      expect(workflowTriggers(paths, [repoPath('sync_upstream.ts')])).toBe(true);
      expect(workflowTriggers(paths, [repoPath('nested', 'sync_upstream.ts')])).toBe(false);
      expect(workflowTriggers(paths, [repoPath('.sync', 'page_config.json')])).toBe(true);
      expect(workflowTriggers(paths, [repoPath('scripts', 'upstream', 'sync-all.ts')])).toBe(true);
      expect(workflowTriggers(paths, [packagePath('platform', 'README.md')])).toBe(false);
      expect(workflowTriggers(paths, [packagePath('server', 'src', 'index.ts')])).toBe(true);
    }
  });

  it('always reports PR checks and gates on the required jobs', () => {
    const workflow = readWorkflow('test.yml');
    const jobSource = workflow.slice(workflow.indexOf('\njobs:\n'));
    const jobIds = [...jobSource.matchAll(/^  ([a-z][a-z0-9-]*):$/gm)].map(match => match[1]);
    const gate = jobSource.slice(jobSource.indexOf('\n  pr-checks:\n'));
    const dependencies = gate.match(/needs: \[([^\]]+)\]/)?.[1].split(',').map(name => name.trim());
    expect(dependencies?.sort()).toEqual(jobIds.filter(id => !['pr-checks', 'client-selection-audit'].includes(id)).sort());
    expect(gate).toContain('if: ${{ always() }}');
    expect(testPullRequestPaths).toEqual(['**']);
    expect(workflowTriggers(testPullRequestPaths, ['CONTRIBUTING.md'])).toBe(true);

    const run = readStepRun('test.yml', 'Require successful affected checks');
    const script = run.split('\n').slice(1, -1).join('\n');
    const pass = Object.fromEntries(dependencies!.map(name => [name, { result: 'success' }]));
    const execute = (jobs: Record<string, { result: string }>) => {
      let status = 0;
      runInNewContext(script, {
        process: {
          env: { NEEDS_JSON: JSON.stringify(jobs) },
          exit: (code: number) => { status = code; },
        },
        console: { log: () => {} },
      });
      return status;
    };
    expect(execute(pass)).toBe(0);
    const docsOnly = Object.fromEntries(dependencies!.map(name => [name, {
      result: ['changes', 'test'].includes(name) ? 'success' : 'skipped',
    }]));
    expect(execute(docsOnly)).toBe(0);
    for (const name of dependencies!) {
      for (const result of ['failure', 'cancelled']) {
        expect(execute({ ...pass, [name]: { result } }), name + ': ' + result).toBe(1);
      }
    }
    for (const name of ['changes', 'test']) {
      expect(execute({ ...docsOnly, [name]: { result: 'skipped' } }), name).toBe(1);
    }
  });

  it('gates web deployment on complete same-SHA web evidence without native jobs', () => {
    const workflow = readWorkflow('test.yml');
    const gate = workflow.split('\n  web-checks:\n')[1].split('\n  pr-checks:\n')[0];
    expect(gate).toContain('needs: [changes, test, client-tests, analyzer-worker]');
    expect(gate).not.toContain('desktop');
    expect(gate).not.toContain('mobile');
    const run = readStepRun('test.yml', 'Require successful web checks');
    const script = run.split('\n').slice(1, -1).join('\n');
    const pass = {
      changes: { result: 'success', outputs: { client_tests: 'true', analyzer: 'false' } },
      test: { result: 'success' }, 'client-tests': { result: 'success' },
      'analyzer-worker': { result: 'skipped' },
    };
    const execute = (jobs: Record<string, unknown>) => {
      let status = 0;
      runInNewContext(script, { process: { env: { NEEDS_JSON: JSON.stringify(jobs) }, exit: (code: number) => { status = code; } } });
      return status;
    };
    expect(execute(pass)).toBe(0);
    for (const name of Object.keys(pass)) {
      const missing = { ...pass } as Record<string, unknown>;
      delete missing[name];
      expect(execute(missing), `missing ${name}`).toBe(1);
      for (const result of ['failure', 'cancelled']) expect(execute({ ...pass, [name]: { result } })).toBe(1);
    }
    expect(execute({ ...pass, 'client-tests': { result: 'skipped' } })).toBe(1);
    expect(execute({ ...pass, 'client-selection-audit': { result: 'failure' } })).toBe(0);
    const audit = readStepRun('test.yml', 'Verify complete shadow evidence');
    expect(audit).toContain('i <= SHARD_COUNT');
    expect(audit).toContain('--plan ".local-data/ci/client-plan-$i.json" --results ".local-data/ci/client-results-$i.json"');
    expect(audit).toContain('"${args[@]}"');
    expect(readStepLines('test.yml', 'Compare shadow selection with actual results').lines.join('\n')).toContain('--partial');
    const deploy = readWorkflow('deploy_next.yml');
    expect(deploy.indexOf('Require successful Web checks for this commit')).toBeGreaterThan(0);
    expect(deploy.indexOf('Require successful Web checks for this commit')).toBeLessThan(deploy.indexOf('rsync standalone + systemd unit'));
  });

  it('reserves the production check name for main pushes so later audits cannot overwrite it', () => {
    const gate = readWorkflow('test.yml').split('\n  web-checks:\n')[1].split('\n  pr-checks:\n')[0];
    const expression = gate.match(/^\s+name: \$\{\{ (.+) \}\}$/m)?.[1];
    expect(expression).toBeDefined();
    const name = (event_name: string, ref = 'refs/heads/main') => runInNewContext(expression!, { github: { event_name, ref } });
    expect(name('push')).toBe('Web checks');
    for (const event of ['schedule', 'workflow_dispatch', 'pull_request']) {
      expect(name(event), event).toBe('Web audit');
    }
    expect(name('push', 'refs/heads/feature')).toBe('Web audit');
  });

  it('runs desktop UI checks when its dependency closure or workflow changes', () => {
    const workflow = readWorkflow('test.yml');
    const desktopPaths = affectedPaths['desktop'];
    expect(desktopPaths).toEqual(DESKTOP_PATHS);
    expect(workflow).toContain(
      "if: ${{ inputs.scope != 'core' && (github.event_name == 'workflow_dispatch' || github.event_name == 'schedule' || needs.changes.outputs.desktop == 'true') }}",
    );

    const cases = [
      [appPath('desktop', 'src', 'main.tsx'), true],
      [packagePath('app-ui', 'src', 'App.tsx'), true],
      [packagePath('timer-ui', 'src', 'Timer.tsx'), true],
      [packagePath('event-icon', 'src', 'event.tsx'), true],
      [packagePath('puzzle-render-core', 'src', 'index.ts'), true],
      [packagePath('stack-kernel', 'src', 'lib.rs'), true],
      [corePath('pnpm-lock.yaml'), true],
      [repoPath('.github', 'workflows', 'test.yml'), true],
      [packagePath('client', 'app', '[lang]', 'page.tsx'), false],
      [appPath('api', 'src', 'index.ts'), false],
      [appPath('mobile', 'src', 'App.tsx'), false],
      [repoPath('.github', 'workflows', 'deploy_next.yml'), false],
      [repoPath('docs', 'product', 'platform', 'history', 'platform-unification-plan.md'), false],
    ] as const;

    for (const [path, expected] of cases) {
      expect(workflowTriggers(desktopPaths, [path]), path).toBe(expected);
    }
  });

  it('uses affected-job conditions for the expensive platform and analyzer jobs', () => {
    const workflow = readWorkflow('test.yml');
    expect(workflow).toContain(
      "if: ${{ inputs.scope != 'core' && (github.event_name == 'workflow_dispatch' || github.event_name == 'schedule' || needs.changes.outputs.mobile == 'true') }}",
    );
    expect(workflow).toContain(
      "if: ${{ inputs.scope != 'core' && (github.event_name == 'workflow_dispatch' || github.event_name == 'schedule' || needs.changes.outputs.analyzer == 'true') }}",
    );
  });

  it('skips unrelated domains and native compilers for Web-only changes', () => {
    for (const domain of ['server', 'stats', 'solvers', 'scramble_stats', 'video_recon', 'miniprogram', 'desktop_native', 'mobile_native']) {
      const paths = affectedPaths[domain];
      expect(workflowTriggers(paths, [packagePath('client', 'app', '[lang]', 'page.tsx')]), domain).toBe(false);
      expect(workflowTriggers(paths, [repoPath('.github', 'workflows', 'test.yml')]), domain).toBe(false);
    }
    for (const domain of ['desktop_native', 'mobile_native']) {
      const paths = affectedPaths[domain];
      expect(workflowTriggers(paths, [packagePath('app-ui', 'src', 'App.tsx')]), domain).toBe(false);
      expect(workflowTriggers(paths, [packagePath('shared', 'src', 'forum.ts')]), domain).toBe(false);
    }
    expect(workflowTriggers(affectedPaths['desktop_native'], [
      appPath('desktop', 'src-tauri', 'src', 'lib.rs'),
    ])).toBe(true);
    expect(workflowTriggers(affectedPaths['mobile_native'], [
      appPath('mobile', 'capacitor.config.ts'),
    ])).toBe(true);
    for (const domain of ['server', 'stats', 'scramble_stats', 'miniprogram']) {
      expect(workflowTriggers(affectedPaths[domain], [
        packagePath('shared', 'src', 'forum.ts'),
      ]), domain).toBe(true);
    }
    const gatedSteps = {
      'Test server': 'server',
      'PostgreSQL 13 final schema snapshot': 'server',
      'Teaching PostgreSQL 13 business regressions': 'server',
      'Verify stats-build producer contracts': 'stats',
      'Verify puzzle solvers package': 'solvers',
      'Test pose fitting and move search golden fixtures': 'video_recon',
      'Verify Clock analyzer runtime': 'scramble_stats',
      'Verify SQ2 sampled builder runtime': 'scramble_stats',
      'Verify Mini Program': 'miniprogram',
      'Build and sync Android and iOS Capacitor assets': 'mobile_native',
    };
    for (const [step, domain] of Object.entries(gatedSteps)) {
      expect(readStepLines('test.yml', step).lines.join('\n'), step)
        .toContain(`needs.changes.outputs.${domain} == 'true'`);
    }
  });

  it('enables Platform database business tests in the existing CI PostgreSQL service', () => {
    const server = readStepLines('test.yml', 'Test server').lines.join('\n');
    for (const variable of [
      'PLATFORM_QR_TEST_DATABASE_URL', 'PLATFORM_COMMERCE_TEST_DATABASE_URL',
      'PLATFORM_LEARNING_TEST_DATABASE_URL', 'PLATFORM_MEDIA_TEST_DATABASE_URL',
      'COMPETITION_TEST_DATABASE_URL', 'PRODUCT_ANALYTICS_TEST_DATABASE_URL',
      'WCA_TEAMS_PG_TEST_URL', 'WORKSPACE_TEST_DATABASE_URL',
    ]) {
      expect(server, variable).toContain(`${variable}: postgres://postgres:postgres@127.0.0.1:5432/cuberoot_test`);
    }
    const teaching = readStepLines('test.yml', 'Teaching PostgreSQL 13 business regressions').lines.join('\n');
    for (const fixture of ['learner_portal', 'weekly_reports', 'credit_adjustments', 'leave_makeups', 'conversations']) {
      expect(teaching, fixture).toContain(fixture);
    }
    expect(teaching).toContain('tests/fixtures/teaching_${fixture}_pg.ts');
    expect(teaching).toContain('tests/fixtures/teaching_daily_board_sql.mts');
    expect(teaching).toContain('ON_ERROR_STOP=1');
  });

  it('limits Vercel rebuilds to the canonical frontend build inputs', () => {
    const config = JSON.parse(readFileSync(join(REPO_ROOT, packagePath('client', 'vercel.json')), 'utf8')) as { ignoreCommand: string };
    const expectedPaths = nextPaths
      .filter((path) => !path.startsWith('ops/') && !path.startsWith('.github/'))
      .map((path) => path.startsWith('!')
        ? `:(exclude)${path.slice(1).replace(/\/\*\*$/, '')}`
        : path.replace(/\/\*\*$/, ''));
    expect(config.ignoreCommand).toBe('node ../../scripts/vercel-ignore-build.ts');
    expect(config.ignoreCommand.length).toBeLessThanOrEqual(256);
    const script = readFileSync(join(REPO_ROOT, corePath('scripts', 'vercel-ignore-build.ts')), 'utf8');
    expect(script).toContain("new URL('../../.github/workflows/deploy_next.yml', import.meta.url)");
    expect(script).toContain("['-C', root, 'diff', '--quiet', base, 'HEAD', '--', ...paths]");
    expect(expectedPaths).toContain(':(exclude)core/packages/client/tests');
    expect(expectedPaths).not.toContain('.');
  });

  it('uses the same page-only filters for the Vitest inventory and every shard', () => {
    const workflow = readWorkflow('test.yml');
    expect(workflow).toContain('client_page_excludes: ${{ steps.filter.outputs.client_page_excludes }}');
    expect(workflow).toContain('PAGE_EXCLUDES: ${{ needs.changes.outputs.client_page_excludes }}');
    expect(readStepLines('test.yml', 'Select page-only checks').lines.join('\n')).toContain("env.PAGE_EXCLUDES != ''");
    for (const step of ['Plan affected client tests', 'Test client shard']) {
      const run = readStepRun('test.yml', step);
      expect(run).toContain('read -ra files <<< "$PAGE_EXCLUDES"');
      expect(run).toContain('excludes+=(--exclude "$file")');
      expect(run).toMatch(/pnpm .*"\$\{excludes\[@\]\}"/);
    }
  });

  it('shards the scheduled client suite without duplicating the isolated cross trainer test', () => {
    const workflow = readWorkflow('test.yml');
    const shardRun = readStepRun('test.yml', 'Test client shard');
    const shard = '${{ matrix.shard }}/${{ needs.changes.outputs.client_shard_count }}';
    expect(workflow).toContain(`name: Client tests (${shard})`);
    expect(workflow).toContain('shard: ${{ fromJSON(needs.changes.outputs.client_shards) }}');
    expect(shardRun).toContain(`turbo run test:ci --filter=@cuberoot/client -- --shard=${shard}`);
    expect(shardRun).toContain('--reporter=json');
    expect(readWorkspacePackage('@cuberoot/client').manifest.scripts?.['test:ci']).toBe('vitest run --exclude tests/cross_trainer_reach.test.ts');
    expect(readStepRun('test.yml', 'Test cross trainer reachability')).toBe(
      'pnpm --filter @cuberoot/client exec vitest run tests/cross_trainer_reach.test.ts',
    );
    expect(workflow).toMatch(
      /- name: Test cross trainer reachability\n\s+if: \$\{\{ !cancelled\(\) && matrix\.shard == 1 \}\}/,
    );
    expect(workflow).not.toContain('- name: Test fast suite');
  });

  it('applies GitHub path patterns in order, including exclusion and re-inclusion', () => {
    const clientPath = packagePath('client');
    const patterns = [corePath('**'), `!${clientPath}/**`, `${clientPath}/public/server-owned/**`];
    expect(workflowTriggers(patterns, [packagePath('server', 'src', 'index.ts')])).toBe(true);
    expect(workflowTriggers(patterns, [packagePath('client', 'app', 'page.tsx')])).toBe(false);
    expect(workflowTriggers(patterns, [packagePath('client', 'public', 'server-owned', 'manifest.json')])).toBe(true);
  });

  it('hydrates published offline data before the API deployment test suite', () => {
    const workflow = readWorkflow('deploy_core.yml');
    expect(workflow).toMatch(/sparse-checkout: \|[\s\S]*?\n +scripts\/wca-data\n/);
    const hydrate = 'Hydrate verified published statistics fixtures';
    expect(readStepRun('deploy_core.yml', hydrate)).toBe('node scripts/wca-data/snapshot-cli.ts hydrate-ci stats');
    expect(workflow.indexOf(hydrate)).toBeLessThan(workflow.indexOf('- name: Test server'));
  });

  it('builds every workspace package consumed through Node exports in clean CI', () => {
    const renderBuild = 'pnpm --filter @cuberoot/puzzle-render-core build';
    const solverBuild = 'pnpm --filter @cuberoot/puzzle-solvers build';
    const clientPackage = JSON.parse(readFileSync(
      join(REPO_ROOT, 'core', 'packages', 'client', 'package.json'),
      'utf8',
    )) as { scripts: Record<string, string> };
    const coreBuilds = readStepRun('deploy_core.yml', 'Build shared deps').split('\n');
    const mobileBuilds = readStepRun('test.yml', 'Build mobile workspace dependencies').split('\n');

    expect(readStepRun('test.yml', 'Build shared deps')).toBe(
      'pnpm --filter @cuberoot/client build:deps',
    );
    expect(clientPackage.scripts.build).toMatch(/^pnpm run build:deps && /);
    expect(clientPackage.scripts['build:deps']).toBe('turbo run build:ci --filter=@cuberoot/client^...');
    for (const name of ['shared', 'visualcube', 'vendor-sr-puzzlegen', 'puzzle-render-core', 'puzzle-solvers']) {
      expect(readWorkspacePackage(`@cuberoot/${name}`).manifest.scripts?.['build:ci'], name).toBe('pnpm run build');
    }
    expect(readWorkspacePackage('@cuberoot/stack-kernel').manifest.scripts?.['build:ci']).toBeUndefined();
    const turbo = JSON.parse(readFileSync(join(REPO_ROOT, 'core/turbo.json'), 'utf8'));
    expect(turbo.tasks['build:ci'].dependsOn).toEqual(['^build:ci']);
    expect(turbo.tasks['build:ci'].outputs).toEqual(['dist/**', '*.tsbuildinfo']);
    expect(turbo.tasks['@cuberoot/client#test:ci'].cache).toBe(false);
    expect(coreBuilds).toContain(renderBuild);
    expect(coreBuilds).toContain(solverBuild);
    // The app-ui timer tests resolve render-core's Node SVG exports. A local
    // dist cannot stand in for this prerequisite in the separate mobile job.
    expect(mobileBuilds).toEqual([
      solverBuild,
      'pnpm --filter @cuberoot/shared build',
      'pnpm --filter @cuberoot/visualcube build',
      renderBuild,
    ]);
  });

  it('checks out all installed solver assets in every host build job', () => {
    const workflow = readWorkflow('test.yml');
    for (const job of ['mobile', 'desktop-ui', 'desktop']) {
      const start = workflow.indexOf(`\n  ${job}:\n`);
      expect(start, job).toBeGreaterThan(-1);
      const next = workflow.slice(start + 1).search(/\n  [a-z][a-z-]*:\n/);
      const block = workflow.slice(start, next < 0 ? undefined : start + 1 + next);
      for (const asset of [
        '/tools/cstimer-scramble/',
        ...STAGE_SOLVER_ASSETS.map(asset => `/tools/solver/rust-cross/${asset}`),
      ]) expect(block, `${job}: ${asset}`).toContain(asset);
    }
    for (const name of ['app_release.yml', 'manual_app_build.yml']) {
      const buildJob = readWorkflow(name).split('\n  build:\n')[1]?.split('\n  publish:\n')[0];
      expect(buildJob, name).toBeDefined();
      // Release jobs use cone mode and select the complete vendored directories.
      expect(buildJob, name).toMatch(/^\s+tools\/solver\/rust-cross\s*$/m);
      expect(buildJob, name).toMatch(/^\s+tools\/cstimer-scramble\s*$/m);
    }
    for (const domain of ['mobile', 'desktop']) {
      expect(workflowTriggers(affectedPaths[domain], [
        repoPath('.github', 'workflows', 'test.yml'),
      ]), domain).toBe(true);
    }
  });

  it('checks out the real Cross startup fixtures in both client test jobs', () => {
    const startup = readFileSync(join(REPO_ROOT, packagePath('client', 'tests', 'rust_cross_startup.test.ts')), 'utf8');
    const fixtures = [...startup.matchAll(/readFileSync\(path\.join\(assets, '([^']+)'\)/g)].map(match => match[1]);
    expect(fixtures).toEqual(['cross-solver-worker.js', 'tables/pt_cross.bin.gz']);
    const workflow = readWorkflow('test.yml');
    for (const job of ['test', 'client-tests']) {
      const start = workflow.indexOf(`\n  ${job}:\n`);
      expect(start, job).toBeGreaterThan(-1);
      const next = workflow.slice(start + 1).search(/\n  [a-z][a-z-]*:\n/);
      const block = workflow.slice(start, next < 0 ? undefined : start + 1 + next);
      for (const fixture of fixtures) expect(block, `${job}: ${fixture}`).toContain(`/tools/solver/rust-cross/${fixture}`);
    }
  });

  it('keeps native packaging manual and separate from publishing', () => {
    for (const step of ['Create ephemeral CI upload key', 'Compile Android APK and signed release AAB', 'Build native desktop host']) {
      expect(readStepLines('test.yml', step).lines.join('\n'), step)
        .toContain("if: ${{ github.event_name == 'workflow_dispatch' && inputs.scope == 'all' }}");
    }
    expect(readStepLines('test.yml', 'Check desktop host and test sources').lines.join(' ')).toContain('cargo check --tests --locked');
    const manual = readWorkflow('manual_app_build.yml');
    expect(manual).toContain('workflow_dispatch:');
    expect(manual).not.toMatch(/^  (push|pull_request|schedule|workflow_run):|secrets\.|distribute\.ts|contents: write/m);
    expect(manual).toContain('assembleDebug');
    expect(manual).toContain('--no-sign --bundles nsis');
  });

  it('includes shared downstream jobs for full manual and scheduled runs', () => {
    const workflow = readWorkflow('test.yml');
    for (const job of ['test', 'client-tests', 'mobile', 'desktop-ui', 'analyzer-worker']) {
      const start = workflow.indexOf(`\n  ${job}:\n`);
      expect(start).toBeGreaterThan(-1);
      const next = workflow.slice(start + 1).search(/\n  [a-z][a-z-]*:\n/);
      const block = workflow.slice(start, next < 0 ? undefined : start + 1 + next);
      expect(block).toContain("github.event_name == 'workflow_dispatch' || github.event_name == 'schedule'");
    }
  });

  it('can rerun core integration without native builds or client shards', () => {
    const workflow = readWorkflow('test.yml');
    expect(workflow).toContain('options: [all, core]');
    for (const job of ['client-tests', 'mobile', 'desktop-ui', 'desktop', 'analyzer-worker']) {
      const start = workflow.indexOf(`\n  ${job}:\n`);
      const next = workflow.slice(start + 1).search(/\n  [a-z][a-z-]*:\n/);
      const block = workflow.slice(start, next < 0 ? undefined : start + 1 + next);
      expect(block, job).toContain("if: ${{ inputs.scope != 'core' && (");
    }
    expect(readStepLines('test.yml', 'Test server').lines.join('\n')).toContain("github.event_name == 'workflow_dispatch'");
    expect(readStepLines('test.yml', 'Verify stats-build producer contracts').lines.join('\n')).toContain("github.event_name == 'workflow_dispatch'");
  });

  it('materializes research hook and architecture evidence in sparse client test jobs', () => {
    const workflow = readWorkflow('test.yml');
    for (const job of ['test', 'client-tests']) {
      const start = workflow.indexOf(`\n  ${job}:\n`);
      expect(start, job).toBeGreaterThan(-1);
      const next = workflow.slice(start + 1).search(/\n  [a-z][a-z-]*:\n/);
      const block = workflow.slice(start, next < 0 ? undefined : start + 1 + next);
      // spawnSync needs a real cwd even though the hook classifies commands
      // without executing the solver. One tracked text fixture is sufficient.
      expect(block, job).toMatch(/^\s+\/solver\/experiments\/cube48opt-rust\/README\.md\s*$/m);
      expect(block, job).toMatch(/^\s+\/ops\/nginx\/dev-machines\.conf\s*$/m);
      expect(block, job).toMatch(/^\s+\/ops\/dev-preview\/machines\.json\s*$/m);
    }
  });

  it('checks out ancestor Git ignore rules for native Cargo fingerprinting', () => {
    const workflow = readWorkflow('test.yml');
    const start = workflow.indexOf('\n  desktop:\n');
    expect(start).toBeGreaterThan(-1);
    const next = workflow.slice(start + 1).search(/\n  [a-z][a-z-]*:\n/);
    const block = workflow.slice(start, next < 0 ? undefined : start + 1 + next);
    // Partial clones omit the root blob unless selected. Cargo cannot lazily
    // fetch it when its Git reader computes the package source fingerprint.
    expect(block).toMatch(/sparse-checkout: \|[\s\S]*?^\s+\/\.gitignore\s*$/m);
    expect(block).toMatch(/^\s+\/core\/\s*$/m);
  });

  it('prepares dist-only dependencies through the canonical desktop entrypoints', () => {
    const desktop = JSON.parse(readFileSync(join(REPO_ROOT, appPath('desktop', 'package.json')), 'utf8'));
    const tauri = JSON.parse(readFileSync(join(REPO_ROOT, appPath('desktop', 'src-tauri', 'tauri.conf.json')), 'utf8'));
    // Visualcube's Node bundle resolves shared's dist exports; render-core
    // likewise consumes both. A dirty local dist must not hide a broken order.
    // stack-kernel is intentionally not rebuilt: its WASM/pkg is versioned.
    expect(desktop.scripts['build:deps'].split(' && ')).toEqual([
      'pnpm --filter @cuberoot/puzzle-solvers build',
      'pnpm --filter @cuberoot/shared build',
      'pnpm --filter @cuberoot/visualcube build',
      'pnpm --filter @cuberoot/puzzle-render-core build',
    ]);
    for (const script of ['dev', 'build', 'typecheck', 'test']) {
      expect(desktop.scripts[script], script).toMatch(/^pnpm run build:deps && /);
    }
    expect(tauri.build.beforeBuildCommand).toBe('pnpm build');
    expect(tauri.build.beforeDevCommand).toBe('pnpm dev');
    expect(readStepRun('test.yml', 'Build native desktop host'))
      .toContain('pnpm --filter @cuberoot/desktop exec tauri build --no-bundle');
  });

  it('uses the clean client dependency build and non-failing summary channel for pnpm bumps', () => {
    const workflow = readWorkflow('pnpm_bump.yml');
    const verify = readStepRun('pnpm_bump.yml', '拿候选 pnpm 真跑一遍');
    expect(verify).toContain('pnpm --filter @cuberoot/client build:deps');
    expect(workflow).toContain('$GITHUB_STEP_SUMMARY');
    expect(workflow).not.toContain('$GITHUB_SUMMARY');
  });

  it('runs the package and analyzer gates explicitly in CI', () => {
    const packageGate = readStepRun('test.yml', 'Verify puzzle solvers package');
    expect(packageGate).toContain('pnpm --filter @cuberoot/puzzle-solvers typecheck');
    expect(packageGate).toContain('pnpm --filter @cuberoot/puzzle-solvers test');
    expect(packageGate).toContain('pnpm --filter @cuberoot/client test:solvers clock_solver');
    expect(readStepRun('test.yml', 'Verify Clock analyzer runtime')).toBe(
      'pnpm --filter @cuberoot/scramble-stats-build test:clock',
    );
    const sq2Step = 'Verify SQ2 sampled builder runtime';
    expect(readStepEnv('test.yml', sq2Step)).toEqual({
      SCRAMBLE_STATS_OUT_DIR: '${{ runner.temp }}/cuberoot-sq2-sampled',
      SCRAMBLE_STATS_STAMP: '2000-01-01T00:00:00.000Z',
    });
    const sq2Run = readStepRun('test.yml', sq2Step);
    expect(sq2Run).toContain(
      'pnpm --filter @cuberoot/scramble-stats-build exec tsx src/build_puzzle_sampled_dist.ts sq2 1',
    );
    expect(sq2Run).toContain("node --input-type=module <<'NODE'");
    expect(sq2Run).toMatch(
      /dist_sq2\.json[\s\S]*event:\s*'sq2'[\s\S]*sampleCount:\s*1[\s\S]*generated_at:\s*process\.env\.SCRAMBLE_STATS_STAMP/,
    );
    expect(sq2Run).toContain('before=$(sha256sum ../stats/scramble/dist_sq2.json)');
    expect(sq2Run).toContain('test "$before" = "$(sha256sum ../stats/scramble/dist_sq2.json)"');
  });

  it('checks server capacity before computation and prunes releases only after healthy activation', () => {
    const cleanup = readWorkflow('cleanup_api_staging.yml');
    expect(cleanup).toContain("workflows: ['Deploy Core']");
    expect(cleanup).toContain('types: [completed]');
    expect(cleanup).toContain("cron: '23 */6 * * *'");
    expect(cleanup).toContain('ref: main');
    expect(cleanup.indexOf('- name: Verify cleanup safety before deletion')).toBeLessThan(cleanup.indexOf('- name: Remove verified completed deployment staging'));
    expect(affectedPaths['client']).toContain('.github/workflows/cleanup_api_staging.yml');
    const stats = readWorkflow('stats.yml');
    const preflight = stats.indexOf('- name: Check server capacity before computation');
    expect(preflight).toBeGreaterThan(-1);
    for (const name of ['Activate MySQL', 'Download and import WCA database', 'Compute all statistics']) {
      expect(preflight).toBeLessThan(stats.indexOf(`- name: ${name}`));
    }
    expect(stats.match(/id: stats_ssh/g)).toHaveLength(1);
    expect(readStepRun('stats.yml', 'Check server capacity before computation')).toContain("node '$stage/stats-capacity.ts'");
    const run = readStepRun('deploy_core.yml', 'Deploy server');
    expect(run.indexOf('node "$final/prune-api-releases.ts" --apply --previous "$previous_dist"')).toBeGreaterThan(run.indexOf('pm2 save\ntrap - ERR'));
    expect(run.indexOf('flock -n 9')).toBeGreaterThan(-1);
    expect(run.indexOf('flock -n 9')).toBeLessThan(run.indexOf('mv -Tf "$pending_link" dist'));
    const coreWorkflow = readWorkflow('deploy_core.yml');
    expect(coreWorkflow.indexOf('- name: Verify release retention before deployment')).toBeGreaterThan(-1);
    expect(coreWorkflow.indexOf('- name: Verify release retention before deployment')).toBeLessThan(coreWorkflow.indexOf('- name: Deploy server'));
    expect(affectedPaths['client']).toContain('ops/maintenance/**');
    expect(readWorkflow('test.yml')).toContain('/ops/maintenance/');
  });

  it('atomically deploys CubeOpt with the same dotenv gate and rollback contract', () => {
    const run = readStepRun('deploy_core.yml', 'Deploy server');
    expect(readStepEnv('deploy_core.yml', 'Deploy server')).toEqual({
      API_DIR: 'core/${{ steps.workspace.outputs.api }}',
    });
    const enabledBranch = run.match(/if \[ "\$disk_only" != true \] && node --env-file=\.env -e '[^']+'; then([\s\S]*?)\n\s*else/)?.[1] ?? '';
    const provisionArtifact = '$API_DIR/dist/cubeopt/provision.mjs';
    const verifyArtifact = '$API_DIR/dist/cubeopt/verify.mjs';
    const prepareArtifact = '$API_DIR/dist/cubeopt/prepare.mjs';
    const promoteArtifact = '$API_DIR/dist/cubeopt/promote.mjs';
    const prepareCopied = run.indexOf(prepareArtifact);
    const provisionCopied = run.indexOf(provisionArtifact);
    const verifyCopied = run.indexOf(verifyArtifact);
    const promoteCopied = run.indexOf(promoteArtifact);
    const provisioned = run.indexOf('node --env-file=.env "$staging/dist/cubeopt/provision.mjs"');
    const verified = run.indexOf('node --env-file=.env "$staging/dist/cubeopt/verify.mjs"', provisioned);
    const immutable = run.indexOf('chmod -R a-w "$final"', verified);
    const switched = run.indexOf('mv -Tf "$pending_link" dist', immutable);
    const reloaded = run.indexOf('reload_core_without_cubeopt_warm', switched);
    const healthy = run.indexOf('curl -fsS http://127.0.0.1:3001/v1/health', reloaded);
    const smoked = run.indexOf('node --env-file=.env dist/cubeopt/smoke.mjs', healthy);
    const residentReloaded = run.indexOf('reload_core_with_cubeopt_warm', smoked);
    const residentReady = run.indexOf('/v1/scramble/optimal-solve/ready', residentReloaded);

    expect(prepareCopied).toBeGreaterThan(-1);
    expect(provisionCopied).toBeGreaterThan(prepareCopied);
    expect(verifyCopied).toBeGreaterThan(provisionCopied);
    expect(promoteCopied).toBeGreaterThan(verifyCopied);
    expect(provisioned).toBeGreaterThan(promoteCopied);
    expect(verified).toBeGreaterThan(provisioned);
    expect(immutable).toBeGreaterThan(verified);
    expect(switched).toBeGreaterThan(immutable);
    expect(reloaded).toBeGreaterThan(switched);
    expect(healthy).toBeGreaterThan(reloaded);
    expect(smoked).toBeGreaterThan(healthy);
    expect(residentReloaded).toBeGreaterThan(smoked);
    expect(residentReady).toBeGreaterThan(residentReloaded);
    // PM2 silently restarts a forked process on reload, leaving Nginx without
    // a listener. Guard both the existing process and the first-start path.
    const modeCheck = run.indexOf('env.exec_mode !== "cluster_mode"');
    expect(modeCheck).toBeGreaterThan(-1);
    expect(modeCheck).toBeLessThan(switched);
    expect(run).toContain('pm2 start dist/server.bundle.js --name core-api -i 1 --merge-logs');
    expect(run).toContain('--listen-timeout 60000 --kill-timeout 10000 --node-args="--env-file=$root/.env"');
    expect(run).toContain('CUBEOPT_WARM_ON_BOOT=0 start_core');
    expect(run).toContain('CUBEOPT_WARM_ON_BOOT="$cubeopt_warm_on_boot" start_core');
    expect(run).toContain('CUBEOPT_WARM_ON_BOOT=0 pm2 reload core-api --update-env');
    expect(run).toContain('CUBEOPT_WARM_ON_BOOT="$cubeopt_warm_on_boot" pm2 reload core-api --update-env');
    expect(run).toContain('CUBEOPT_SOLVE_ENABLED="$cubeopt_during_smoke" CUBEOPT_WARM_ON_BOOT=0 pm2 reload');
    expect(run).toContain('CUBEOPT_SOLVE_ENABLED="$cubeopt_enabled" CUBEOPT_WARM_ON_BOOT="$cubeopt_warm_on_boot" pm2 reload');
    expect(run).toContain('cubeopt_during_smoke="$cubeopt_enabled"');
    expect(run).toContain('if [ "$disk_only" != true ]; then cubeopt_during_smoke=0; fi');
    expect(run).toContain('if [ "$cubeopt_during_smoke" != "$cubeopt_enabled" ]; then\n  reload_core_with_cubeopt_warm\nfi\nif [ "$cubeopt_warm_on_boot" = 1 ]; then');
    expect(run).toContain('if [ "$disk_only" = true ]; then cubeopt_warm_on_boot=0; fi');
    expect(run).toContain('if [ "${{ inputs.clear_api_cache }}" = true ]; then');
    const scope = readStepRun('deploy_core.yml', 'Identify disk dashboard only release');
    expect(scope).toContain('git diff --name-only "$active_sha" HEAD');
    expect(scope).toContain('*) allowed=false ;;');
    expect(scope).toContain('if [ "$allowed" = true ] && [ "$disk_changed" = true ]; then disk_only=true; fi');
    expect(run).toContain('node --env-file=.env -e \'process.exit(process.env.CUBEOPT_SOLVE_ENABLED === "1" ? 0 : 1)\'');
    expect(enabledBranch).toContain('node --env-file=.env "$staging/dist/cubeopt/provision.mjs"');
    expect(enabledBranch).toContain('--env-file /root/core-api/.env');
    expect(enabledBranch).toContain('--default-store /root/core-api/artifacts/cubeopt');
    expect(enabledBranch).toContain('--bundle-suffix legacy-runtime-v1');
    expect(enabledBranch).toContain('--source-url legacy-runtime://cubeopt');
    expect(enabledBranch).toContain('--source-revision pre-api-artifact-store');
    expect(enabledBranch).toContain('--source-build-command "byte-for-byte migration from legacy production paths"');
    expect(enabledBranch).toContain('node --env-file=.env "$staging/dist/cubeopt/verify.mjs"');
    expect(run).not.toMatch(/CUBEOPT_ENABLED=.*sed/);
    expect(run).toContain('rollback_link=".dist.rollback.${release_id}.$$"');
    expect(run).toContain('mv -Tf "$rollback_link" dist');
    expect(run).toContain('unlink "$pending_link"');
    expect(run).toContain('mv "$legacy_moved" dist');
    expect(run).toContain('refusing a switch without rollback state');
    expect(run).toContain('chmod -R a-w "$final"');
    expect(readWorkflow('deploy_core.yml')).toContain('group: deploy-core-production');
  });
});
