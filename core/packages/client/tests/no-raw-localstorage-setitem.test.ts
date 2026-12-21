// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checksStorageWrites, rawStorageWrites, storageRoots } from '../scripts/raw-localstorage-guard.mts';

const root = resolve(import.meta.dirname, '..');
const file = join(root, 'components/Probe.tsx');

describe('storage convention — use persistItem for browser writes', () => {
  it('flags direct writes across lines, optional access and literal member names', () => {
    expect(rawStorageWrites(file, [
      'localStorage.setItem(k, v);',
      'window.localStorage?.setItem(k, v);',
      'window["localStorage"]',
      '  ["setItem"](k, v);',
      '// allow-raw-localstorage:',
      'globalThis.localStorage.setItem(k, v);',
    ].join('\n'))).toEqual([1, 2, 3, 6]);
  });

  it('ignores examples, other storage and only the documented call', () => {
    expect(rawStorageWrites(file, [
      '// localStorage.setItem(k, v)',
      'const example = "localStorage.setItem(k, v)";',
      'sessionStorage.setItem(k, localStorage.getItem(k));',
      '// allow-raw-localstorage: independent retry loop',
      'localStorage.setItem(k, v);',
      'localStorage.setItem(k, v);',
    ].join('\n'))).toEqual([6]);
    expect(checksStorageWrites('core\\packages\\client\\hooks\\useStorage.ts')).toBe(true);
    expect(checksStorageWrites(join(root, 'lib/safe-storage.ts'))).toBe(false);
    expect(checksStorageWrites(join(root, 'lib/probe.test.ts'))).toBe(false);
  });

  it('checks production sources with the same scanner as the write hook', () => {
    const violations: string[] = [];
    for (const folder of storageRoots) {
      const dir = join(root, folder);
      for (const name of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
        const path = join(dir, name);
        if (!checksStorageWrites(path)) continue;
        for (const line of rawStorageWrites(path, readFileSync(path, 'utf8'))) violations.push(path + ':' + line);
      }
    }
    expect(violations, '请使用 @/lib/safe-storage 的 persistItem。特殊入口须注明 allow-raw-localstorage: 具体理由。').toEqual([]);
  });
});
