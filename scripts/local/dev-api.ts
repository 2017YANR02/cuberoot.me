import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const apiDir = resolve(repoRoot, 'core/apps/api');
const envFile = resolve(apiDir, '.env');
const localDevelopment = process.env.CUBEROOT_LOCAL_DB === '1';
// Load only the local enterprise key; do not activate unrelated services from .env.
const enterpriseKey = process.env.ENTERPRISE_VERIFICATION_KEY
  ?? (existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')).ENTERPRISE_VERIFICATION_KEY : undefined);
const env = {
  ...process.env,
  ...(enterpriseKey ? { ENTERPRISE_VERIFICATION_KEY: enterpriseKey } : {}),
  ...(localDevelopment ? {
    DRIVE_STORAGE_DIR: resolve(repoRoot, '.local-data/local-dev/storage'),
    COMPETITION_ACCESS_ENFORCE: '0',
  } : {}),
  DB_HOST: '127.0.0.1',
  DB_PORT: '5433',
  DB_USER: 'postgres',
  DB_PASS: 'dev',
  DB_NAME: 'cuberoot_db',
  PORT: '3001',
  JWT_SECRET: 'dev-secret-local-only',
  NODE_ENV: 'development',
  COMPETITION_WRITE_LOCAL: '1',
  COMPETITION_WRITE_SIGNING_KEY: '',
};

if (localDevelopment) {
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/seed-local-development.ts'], {
    cwd: apiDir, env, stdio: 'inherit', timeout: 30000,
  });
}
console.log('Hono API -> PostgreSQL (127.0.0.1:5433/cuberoot_db) on http://127.0.0.1:3001');
if (!localDevelopment) {
  console.log('Set LOCAL_DOMAINS=alg,wiki when starting the client to route only those /v1 domains here.');
  console.log('For isolated competition testing use NEXT_PUBLIC_API_ORIGIN=http://127.0.0.1:3001 and a local test account.');
}
const assetLoader = resolve(repoRoot, 'scripts/local/inline-api-assets.mjs');
const tsx = createRequire(resolve(apiDir, 'package.json')).resolve('tsx/cli');
// Node's watch mode prevents cubing.js from starting its scramble worker.
const child = spawn(process.execPath, [tsx, 'watch', '--clear-screen=false', '--import', assetLoader, 'src/index.ts'], {
  cwd: apiDir,
  env,
  stdio: 'inherit',
});
child.on('error', error => {
  console.error(error);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => child.kill(signal));
}
