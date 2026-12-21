import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, matchesGlob, resolve } from 'node:path';
import inputs from './affected-paths.json' with { type: 'json' };

const core = resolve(import.meta.dirname, '../..');
const root = resolve(core, '..');
const require = createRequire(import.meta.url);

export function affected(files: string[], domain: keyof typeof inputs) {
  return files.some(file => inputs[domain].some(pattern => matchesGlob(file, pattern)));
}

// Vitest related follows imports. A number of our contracts instead read a source
// file as text, sometimes assembling its path with join(..., 'name.tsx').
export function fileContracts(files: string[], workspace: string, roots: string[]) {
  const names = new Set(files.map(file => basename(file)));
  const tests: string[] = [];
  for (const dir of roots) {
    const base = resolve(core, workspace, dir);
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base, { recursive: true, encoding: 'utf8' })) {
      const test = dir + '/' + entry.replaceAll('\\', '/');
      if (!/\.test\.tsx?$/.test(test) ||
          /(?:_solver|analyzer_worker|cross_trainer_reach|(?:alg-formula|trainer)-layout\.browser|architecture-boundary-guard|_pg)\.test\.ts$/.test(test)) continue;
      const path = 'core/' + workspace + '/' + test;
      if (files.includes(path)) {
        tests.push(test);
        continue;
      }
      const source = readFileSync(resolve(root, path), 'utf8');
      if (!/\breadFile(?:Sync)?\b/.test(source)) continue;
      for (const match of source.matchAll(/['"`/]([^/'"`\n]+\.[\w-]+)['"`]/g)) {
        if (names.has(match[1])) {
          tests.push(test);
          break;
        }
      }
    }
  }
  return tests.sort();
}

// Inspect top-level statements, so comments, strings and function-local
// 'use server' directives don't get mistaken for a module directive.
export function misplacedDirective(path: string, source: string): string | undefined {
  if (!/['"]use (client|server)['"]/.test(source)) return;
  const { ts } = require('ts-morph') as typeof import('ts-morph');
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
  let prologue = true;
  for (const stmt of file.statements) {
    if (!ts.isExpressionStatement(stmt) || !ts.isStringLiteral(stmt.expression)) {
      prologue = false;
      continue;
    }
    if (!prologue && ['use client', 'use server'].includes(stmt.expression.text)) {
      const { line } = file.getLineAndCharacterOfPosition(stmt.getStart(file));
      return `${path}:${line + 1}: move "${stmt.expression.text}" before imports and other statements`;
    }
  }
}

export function checkDirectives(files: string[]) {
  const failures: string[] = [];
  for (const path of files) {
    if (!/^core\/(packages|apps\/web)\/.*\.[cm]?[jt]sx?$/.test(path) || !existsSync(resolve(root, path))) continue;
    const error = misplacedDirective(path, readFileSync(resolve(root, path), 'utf8'));
    if (error) failures.push(error);
  }
  if (failures.length) throw new Error(failures.join('\n'));
}

export function needsStandalone(files: string[], structural: string[]) {
  const critical = [
    '.node-version', 'core/pnpm-lock.yaml', 'core/pnpm-workspace.yaml', 'core/patches/**',
    'core/turbo.json', 'core/tsconfig.base.json', 'core/package.json',
    'core/packages/client/next.config.*', 'core/packages/client/tsconfig.json',
    'core/packages/client/package.json', 'core/packages/client/proxy.ts',
    'core/packages/client/app/layout.tsx', 'core/packages/client/app/*/layout.tsx',
  ];
  return files.some(file => critical.some(pattern => matchesGlob(file, pattern)))
    || structural.some(file => /^core\/packages\/(?:shared|visualcube|puzzle-render-core|puzzle-solvers)\/src\/.*\.[cm]?[jt]sx?$/.test(file));
}
