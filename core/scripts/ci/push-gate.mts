import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = resolve(import.meta.dirname, '../../..');
const cache = join(root, '.tmp/cache/check-push');
const ttl = 15 * 60_000;
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const clean = () => !git('status', '--porcelain=v1', '-z', '--untracked-files=normal');

export function checkKey(base: string, head: string) {
  const installed = join(root, 'core/node_modules/.modules.yaml');
  return createHash('sha256').update(JSON.stringify([base, head, process.version, process.platform,
    process.arch, statSync(installed, { throwIfNoEntry: false })?.mtimeMs])).digest('hex');
}

export function freshReceipt(file: string, key: string) {
  try {
    const age = Date.now() - statSync(file).mtimeMs;
    return age >= 0 && age < ttl && readFileSync(file, 'utf8') === key;
  } catch { return false; }
}

export async function gate(base: string, head: string, mode?: string) {
  if (![base, head].every(ref => /^[a-f0-9]{40}$/.test(ref))) throw new Error('Expected exact base and outgoing commit');
  const background = mode === '--warm';
  if (mode === '--start') {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), base, head, '--warm'],
      { cwd: root, stdio: 'ignore', detached: true });
    child.unref();
    return;
  }
  if (background) await sleep(3000); // coalesce a burst of commits
  const current = () => git('rev-parse', 'HEAD').trim() === head;
  if (background && (!current() || !clean())) return;
  if (!current()) throw new Error('Push the checked-out commit so the checks cover the outgoing code.');
  git('merge-base', '--is-ancestor', base, head);
  const files = git('diff', '--no-renames', '--name-only', '-z', base, head, '--').split('\0').filter(Boolean);
  if (!files.length) return;
  const key = checkKey(base, head);
  mkdirSync(cache, { recursive: true });
  const receipt = join(cache, 'verified');
  const lock = join(cache, key + '.running');
  const valid = () => freshReceipt(receipt, key) && current() && clean();
  if (existsSync(lock) && !background) {
    console.log('[check:push] Waiting for checks already running on this commit...');
    const start = Date.now();
    while (existsSync(lock) && Date.now() - start < ttl) {
      try { process.kill(Number(readFileSync(lock, 'utf8')), 0); } catch { break; }
      await sleep(300);
    }
  }
  if (valid()) {
    console.log(`[check:push] Reused successful checks for ${base.slice(0, 10)}..${head.slice(0, 10)}.`);
    return;
  }
  let ownsLock = false;
  try {
    try {
      writeFileSync(lock, String(process.pid), { flag: 'wx' });
      ownsLock = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (background) return;
    }
    const pristine = clean();
    if (!pristine) {
      const edits = new Set(git('diff', '--name-only', '--no-renames', '-z', 'HEAD', '--').split('\0'));
      if (files.some(file => edits.has(file))) throw new Error('Uncommitted edits overlap the outgoing change. Check the intended revision before pushing.');
      console.warn('[check:push] Unrelated edits are present. Rechecking all checks that read this checkout.');
    }
    // Hook environment variables must not leak into git fixtures created by CI tests.
    const env = { ...process.env };
    for (const name of git('rev-parse', '--local-env-vars').trim().split('\n')) delete env[name];
    execFileSync(process.execPath, ['scripts/ci/check-push.mts', '--base', base, '--committed-only'],
      { cwd: join(root, 'core'), stdio: 'inherit', env });
    if (!current() || (pristine && !clean()) || key !== checkKey(base, head)) {
      throw new Error('Inputs changed during verification. Check the updated revision.');
    }
    if (pristine) writeFileSync(receipt, key);
  } finally {
    if (ownsLock) rmSync(lock, { force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await gate(process.argv[2], process.argv[3], process.argv[4]); }
  catch (error) {
    console.error('[check:push]', (error as Error).message);
    process.exitCode = 1;
  }
}
