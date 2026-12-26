import { startCluster } from './auth-pg.mts';
import { randomBytes } from 'node:crypto';
import { startFixture } from '../apps/api/scripts/auth-check-fixture.ts';

const { data } = startCluster();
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
const localFetch = globalThis.fetch;
const target = process.argv[2];
const scenario = target === 'matrix' || target === 'random';
const fixture = await startFixture(scenario || ['chromium', 'webkit', 'firefox'].includes(target));
try {
  if (scenario) {
    const { runScenarios } = await import('./auth-matrix.mts');
    await runScenarios(fixture, target, process.argv.slice(3));
  } else if (target === 'device' || target === 'device-check' || target === 'safari' || target === 'mac-app') {
    const { deviceRun } = await import('./auth-device/run.mts');
    await deviceRun(fixture, target);
  } else if (target === 'installed' || target === 'wechat' || target === 'douyin') {
    const { nativeJourney } = await import('./auth-native.mts');
    await nativeJourney(target, fixture);
  } else {
    const { journey } = await import('../packages/client/scripts/auth-journey.mts');
    const { phoneToMiniAndApp } = await import('./auth-clients.mts');
    await journey(fixture, localFetch, (phone, uid) => phoneToMiniAndApp(fixture, phone, uid));
  }
} finally {
  await fixture.close();
}
