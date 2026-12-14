// Build only committed inputs. Never share a dev server's .next or node_modules.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..');
const scratch = join(root, '.tmp/scratch');
mkdirSync(scratch, { recursive: true });
const dir = mkdtempSync(join(scratch, 'next-preflight-'));
const archive = join(dir, 'source.tar');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const env = { ...process.env, CI: 'true', GITHUB_SHA: head, NEXT_TELEMETRY_DISABLED: '1', VERCEL: '0' };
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
