import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

function walkJava(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJava(full));
    else if (entry.name.endsWith('.java')) out.push(full);
  }
  return out;
}

it('keeps Android native UI free of legacy AlertDialog popups', () => {
  const javaDir = resolve(process.cwd(), 'android/app/src/main/java');
  const legacy = walkJava(javaDir).filter(file => /\bAlertDialog\b/.test(readFileSync(file, 'utf8')));
  expect(legacy).toEqual([]);
});
