// Build only committed inputs. Never share a dev server's .next or node_modules.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { checkKey, freshReceipt } from './push-gate.mts';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const env = { ...process.env, CI: 'true', GITHUB_SHA: head, NEXT_TELEMETRY_DISABLED: '1', VERCEL: '0' };

// Only the immutable archive can be reused with unrelated edits. A success
// here never certifies checks that read files from the current checkout.
const receipt = join(root, '.tmp/cache/check-push/standalone');
const pnpm = execFileSync('pnpm', ['--version'], { encoding: 'utf8' }).trim();
const inputs = Object.entries(process.env).filter(([key]) =>
  /^(NEXT_|VERCEL_|CUBEROOT_|TURBO_|RAYON_|GOMEMLIMIT|GOMAXPROCS)/.test(key)).sort();
const key = createHash('sha256').update(JSON.stringify([checkKey('standalone', head), pnpm, inputs])).digest('hex');
if (freshReceipt(receipt, key)) {
  console.log(`Reused isolated production build for ${head.slice(0, 12)}.`);
  process.exit(0);
}
const scratch = join(root, '.tmp/scratch');
mkdirSync(scratch, { recursive: true });
const dir = mkdtempSync(join(scratch, 'next-preflight-'));
const archive = join(dir, 'source.tar');
const options = { cwd: join(dir, 'core'), stdio: 'inherit' as const, env };
try {
  execFileSync('git', ['archive', '--format=tar', '--output', archive, head, '--', 'core', 'ops', '.node-version'], { cwd: root });
  execFileSync('tar', ['-xf', archive], { cwd: dir });
  rmSync(archive);
  execFileSync('pnpm', ['install', '--offline', '--frozen-lockfile'], options);
  execFileSync('pnpm', ['--filter', '@cuberoot/client', 'build:profile'], {
    ...options, env: { ...env, NODE_ENV: 'production', NODE_OPTIONS: '--max-old-space-size=8192' },
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
mkdirSync(join(root, '.tmp/cache/check-push'), { recursive: true });
writeFileSync(receipt, key);
