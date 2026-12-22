import { readFileSync } from 'node:fs';
import { matchesGlob, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import ts from 'typescript';
import { buildStages, profileBuild } from '../scripts/profile-build.mts';

describe('build profiling', () => {
  it('keeps published static trees out of the Vercel catch-all functions', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');
    try {
      const { default: config } = await import('../next.config');
      const client = fileURLToPath(new URL('../', import.meta.url));
      for (const tree of ['stats', 'tools']) {
        const route = `/${tree}/[...slug]`;
        const snapshot = resolve(client, '../../..', tree, 'nested', 'asset.json');
        const rules = Object.entries(config.outputFileTracingExcludes ?? {});
        expect(rules.some(([key, excludes]) => matchesGlob(route, key)
          && excludes.some(glob => matchesGlob(snapshot, resolve(client, glob))))).toBe(true);
      }
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it('expands the real dependency plan without changing the remaining build order', () => {
    const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    const commands = buildStages(scripts).map(parts => parts.join(' '));
    expect(commands).toEqual([
      ...scripts['build:deps'].split(' && '),
      ...scripts.build.split(' && ').slice(1),
    ]);
    expect(() => buildStages({ build: 'node "path with spaces.mts"' })).toThrow('Unsupported build command');
    expect(() => buildStages({ build: 'pnpm run build:deps', 'build:deps': 'pnpm run build:deps' })).toThrow();
  });

  it('uses Webpack only on Vercel and preserves every release check', () => {
    const read = (file: string) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
    const { scripts } = read('../package.json');
    const command = read('../vercel.json').buildCommand;
    expect(command).toMatch(/pnpm run build:profile$/);
    expect(command).toContain('TURBO_TASKS_AVAILABLE_PARALLELISM=1');
    const expected = buildStages(scripts).map(parts => parts.join(' '));
    const index = expected.indexOf('next build');
    expect(index).toBeGreaterThan(-1);
    expect(command).toContain('--max-old-space-size=4200');
    expected[index] = 'next build --webpack';
    const typecheck = expected.indexOf('pnpm run typecheck');
    expect(typecheck).toBeGreaterThan(index + 1);
    const check = 'pnpm run typecheck --singleThreaded --incremental false --project';
    expected.splice(typecheck, 1, check + ' tsconfig.vercel-app.json', check + ' tsconfig.vercel-tests.json');
    expect(() => buildStages({ build: 'next build' }, { vercel: true })).toThrow('Expected a typecheck stage');
    expect(buildStages(scripts, { vercel: true }).map(parts => parts.join(' '))).toEqual(expected);
    expect(() => buildStages({ build: 'next start' }, { vercel: true })).toThrow('Expected a next build stage');
  });

  it('keeps every original typecheck root in the two Vercel programs', () => {
    const client = fileURLToPath(new URL('../', import.meta.url));
    const roots = (name: string) => {
      const config = ts.getParsedCommandLineOfConfigFile(resolve(client, name), {}, {
        ...ts.sys,
        onUnRecoverableConfigFileDiagnostic: diagnostic => { throw new Error(String(diagnostic.messageText)); },
      });
      expect(config?.errors).toEqual([]);
      return config!.fileNames;
    };
    const app = roots('tsconfig.vercel-app.json');
    const tests = roots('tsconfig.vercel-tests.json');
    expect(new Set([...app, ...tests])).toEqual(new Set(roots('tsconfig.json')));
  });

  it('passes Turbo dependency selectors intact while rejecting shell operators', () => {
    expect(buildStages({ build: 'turbo run build:ci --filter=@cuberoot/client^...' }))
      .toEqual([['turbo', 'run', 'build:ci', '--filter=@cuberoot/client^...']]);
    for (const build of ['node build.mjs | cat', 'node build.mjs; echo done', 'node $(echo build.mjs)', 'node build.mjs > output']) {
      expect(() => buildStages({ build })).toThrow('Unsupported build command');
    }
  });

  it.each([
    { status: 7, signal: null },
    { status: null, signal: 'SIGTERM' as const },
    { status: null, signal: null, error: new Error('ENOENT') },
  ])('stops on failure and reports completed work: %j', failure => {
    const run = vi.fn().mockReturnValueOnce({ status: 0, signal: null }).mockReturnValueOnce(failure);
    const report = vi.fn();
    const result = profileBuild([['first'], ['second'], ['must-not-run']], run, report);
    expect(run.mock.calls).toEqual([['first', []], ['second', []]]);
    expect(result).toEqual({ status: failure.status ?? 1, signal: failure.signal });
    expect(report.mock.calls[0][0]).toContain('`first`');
    expect(report.mock.calls[0][0]).toContain('`second`');
    expect(report.mock.calls[0][0]).not.toContain('must-not-run');
  });
});
