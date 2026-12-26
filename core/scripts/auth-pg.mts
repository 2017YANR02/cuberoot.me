import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function startCluster() {
  const dir = mkdtempSync(resolve('../.tmp/scratch/auth-pg-'));
  const data = join(dir, 'data');
  const pg = (program: string, ...args: string[]) => execFileSync(program, ['-D', data, ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
  let started = false, closed = false;
  function cleanup() {
    if (closed) return;
    closed = true;
    if (started) pg('pg_ctl', '-m', 'fast', '-w', 'stop');
    rmSync(dir, { recursive: true, force: true });
  }
  process.once('exit', cleanup);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => process.exit(1));
  pg('initdb', '--auth-local=trust', '--auth-host=reject', '-U', 'auth_fixture', '--no-locale', '--encoding=UTF8');
  pg('pg_ctl', '-l', join(dir, 'pg.log'), '-o', "-h '' -k .", '-w', 'start');
  started = true;
  return { data, cleanup };
}
