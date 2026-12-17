import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { startFixture } from '../apps/api/scripts/auth-check-fixture.ts';

const dir = mkdtempSync(resolve('../.tmp/scratch/auth-pg-'));
const data = join(dir, 'data');
const pg = (program: string, ...args: string[]) => execFileSync(program, ['-D', data, ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
const secret = () => randomBytes(32).toString('hex');
Object.assign(process.env, {
  DB_HOST: data, DB_PORT: '5432', DB_USER: 'auth_fixture', DB_NAME: 'postgres', DB_PASS: '',
  JWT_SECRET: secret(), AUTH_CODE_PEPPER: secret(), NEXT_PUBLIC_API_ORIGIN: 'https://auth.invalid',
  WECHAT_MINI_APP_ID: 'wxfixture', WECHAT_MINI_APP_SECRET: secret(),
  DOUYIN_MINI_APP_ID: 'ttfixture', DOUYIN_MINI_APP_SECRET: secret(),
  RESEND_API_KEY: 'test', MAIL_FROM: 'Fixture <fixture@example.invalid>',
  ALIYUN_SMS_ACCESS_KEY_ID: 'test', ALIYUN_SMS_ACCESS_KEY_SECRET: 'test',
  ALIYUN_SMS_SIGN_NAME: 'test', ALIYUN_SMS_TEMPLATE_CODE: 'SMS_123',
});
let started = false;
function cleanup() {
  if (started) pg('pg_ctl', '-m', 'fast', '-w', 'stop');
  rmSync(dir, { recursive: true, force: true });
}
process.once('exit', cleanup);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => process.exit(1));
pg('initdb', '--auth-local=trust', '--auth-host=reject', '-U', 'auth_fixture', '--no-locale', '--encoding=UTF8');
pg('pg_ctl', '-l', join(dir, 'pg.log'), '-o', "-h '' -k .", '-w', 'start');
started = true;
const localFetch = globalThis.fetch;
const fixture = await startFixture();
try {
  const target = process.argv[2];
  if (target === 'device' || target === 'device-check' || target === 'safari' || target === 'mac-app') {
    const { deviceRun } = await import('./auth-device/run.mts');
    await deviceRun(fixture, target);
  } else if (target === 'installed' || target === 'wechat' || target === 'douyin') {
    const { nativeJourney } = await import('./auth-native.mts');
    await nativeJourney(target, fixture);
  } else {
    const { journey } = await import('../packages/client/scripts/auth-journey.mts');
    await journey(fixture, localFetch);
  }
} finally {
  await fixture.close();
}
