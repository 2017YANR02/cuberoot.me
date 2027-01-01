import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { watchStructure } from '../next-dev.mts';
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

test('stylesheet paths and exports restart; JS/TS modules, edits and generated output do not', async () => {
  const scratch = resolve(import.meta.dirname, '../../../.tmp/scratch');
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, 'structure-'));
  mkdirSync(join(root, 'src')); mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'package.json'), '{"exports":{}}');
  writeFileSync(join(root, 'src/existing.css'), '.before {}');
  let changes = 0;
  const errors: Error[] = [];
  const close = watchStructure(() => [root], () => changes++, e => errors.push(e), 60);
  const changed = async (expected: number) => {
    for (let i = 0; i < 50 && changes < expected; i++) await pause(20);
    assert.equal(changes, expected);
  };
  try {
    writeFileSync(join(root, 'src/existing.css'), '.edited {}');
    writeFileSync(join(root, 'src/.save'), '.atomic {}');
    renameSync(join(root, 'src/.save'), join(root, 'src/existing.css'));
    writeFileSync(join(root, 'dist/generated.js'), 'generated');
    await pause(180); assert.equal(changes, 0);
    mkdirSync(join(root, 'src/features'));
    writeFileSync(join(root, 'src/features/replay.tsx'), 'export default 1');
    await pause(180); assert.equal(changes, 0);
    renameSync(join(root, 'src/features/replay.tsx'), join(root, 'src/features/player.js'));
    await pause(180); assert.equal(changes, 0);
    rmSync(join(root, 'src/features'), { recursive: true });
    await pause(180); assert.equal(changes, 0);
    // A burst becomes one restart, including a previously missing directory.
    mkdirSync(join(root, 'src/new'));
    writeFileSync(join(root, 'src/new/a.css'), '.a {}');
    writeFileSync(join(root, 'src/new/b.css'), '.b {}');
    await changed(1);
    writeFileSync(join(root, 'package.json'), '{"exports":{"./a.css":"./src/new/a.css"}}');
    await changed(2);
    rmSync(join(root, 'src/new/a.css')); await changed(3);
    assert.deepEqual(errors, []);
  } finally { close(); rmSync(root, { recursive: true, force: true }); }
});

test('a restart survives Next disappearing before and during shutdown', { skip: process.platform === 'win32' }, async () => {
  const scratch = resolve(import.meta.dirname, '../../../.tmp/scratch');
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, 'next-relink-'));
  const bin = join(root, 'node_modules/next/dist/bin/next');
  const cache = join(root, '.next/dev/keep');
  mkdirSync(dirname(bin), { recursive: true });
  mkdirSync(dirname(cache), { recursive: true });
  writeFileSync(cache, '');
  writeFileSync(join(root, 'package.json'), '{}');
  writeFileSync(bin, `
    const fs = require('node:fs');
    process.on('SIGTERM', () => {
      if (fs.existsSync(__filename)) fs.renameSync(__filename, __filename + '.moving');
      process.exit(0);
    });
    console.log('fixture started');
    setInterval(() => {}, 1000);
  `);
  const moduleUrl = new URL('../next-dev.mts', import.meta.url).href;
  const runner = spawn(process.execPath, ['--input-type=module', '-e', `
    import { runNextDev } from ${JSON.stringify(moduleUrl)};
    await runNextDev({ client: process.cwd(), roots: () => [process.cwd()] });
  `], { cwd: root, env: { ...process.env, CI: '1', NEXT_DEV_DIST_DIR: '.next' } });
  let output = '';
  runner.stdout.on('data', data => output += data);
  runner.stderr.on('data', data => output += data);
  const closed = new Promise(resolve => runner.once('close', resolve));
  async function until(ready: () => boolean) {
    for (let i = 0; i < 250 && !ready() && runner.exitCode === null; i++) await pause(20);
    assert.ok(ready(), output);
    assert.equal(runner.exitCode, null, output);
  }
  try {
    await until(() => output.includes('fixture started'));
    renameSync(bin, bin + '.installing');
    writeFileSync(join(root, 'package.json'), '{"exports":{}}');
    await until(() => output.includes('Waiting for Next'));
    assert.ok(existsSync(cache));
    renameSync(bin + '.installing', bin);
    await until(() => output.split('Waiting for Next').length === 3);
    assert.ok(!existsSync(cache));
    renameSync(bin + '.moving', bin);
    await until(() => output.split('fixture started').length === 3);
  } finally {
    runner.kill();
    await closed;
    rmSync(root, { recursive: true, force: true });
  }
});
