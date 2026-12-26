import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { POST as establishSession } from '../packages/client/app/api/web-session/route.ts';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { InstalledAuthClient } from '../packages/app-ui/src/auth/installed-auth.ts';
import { accountRequest, credentialSession, InstalledAccountChoiceRequired } from '../packages/app-ui/src/auth/credential-api.ts';
import type { startFixture } from '../apps/api/scripts/auth-check-fixture.ts';

type Fixture = Awaited<ReturnType<typeof startFixture>>;
type Mini = typeof import('../apps/miniprogram/src/lib/auth.ts');

export async function checkHandoff(ticket: string, id: number, log = true) {
  if (log) console.log('STEP', '网页会话交接和一次性票据核销');
  const exchanged = await credentialSession('/web-session/exchange', 'zh', { ticket }, AbortSignal.timeout(5000));
  assert.equal(exchanged.user.uid, id);
  const origin = 'http://127.0.0.1';
  const response = await establishSession(new Request(origin + '/api/web-session', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: exchanged.token, generation: randomUUID() }),
  }));
  assert.equal(response.status, 200);
  assert.ok(response.headers.getSetCookie().some(value => value.startsWith('cuberoot-web-session=') && value.includes('HttpOnly')));
  assert.equal((await response.json()).user.uid, id);
  const replay = await fetch('https://auth.invalid/v1/auth/web-session/exchange', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket }),
  });
  assert.equal(replay.status, 401);
}

async function installed(fixture: Fixture) {
  const values = new Map<string, string>();
  let verified = false;
  const client = () => new InstalledAuthClient({
    storage: {
      async getItem(key) { return values.get(key) ?? null; },
      async setItem(key, value) { values.set(key, value); },
      async removeItem(key) { values.delete(key); },
    },
    now: Date.now,
    async fetcher(input, init) {
      const res = await fetch(input, init);
      if (String(input).endsWith('/v1/auth/me')) verified = res.ok;
      return res;
    },
    getAppId: async () => 'me.cuberoot.app',
    randomBytes: () => assert.fail(), digestSha256: async () => assert.fail(),
    openBrowser: async () => assert.fail(), closeBrowser: async () => {},
  });
  const email = 'installed@example.com';
  const verify = async () => {
    await accountRequest('/email/send', 'zh', { body: { email } });
    return credentialSession('/email/verify', 'zh', { email, code: fixture.code(email) }, AbortSignal.timeout(5000));
  };
  console.log('STEP', 'App 验证码和创建账号');
  const pending = await verify().then(() => assert.fail(), (e) => {
    assert.ok(e instanceof InstalledAccountChoiceRequired);
    return e.pending;
  });
  assert.deepEqual(await fixture.users(), []);
  const session = await credentialSession('/identity/complete', 'zh',
    { ticket: pending.ticket, action: 'create', acceptedPolicies: true }, AbortSignal.timeout(5000));
  const id = session.user.uid;
  assert.equal((await client().installCredentialSession(session, () => true))?.user.uid, id);
  console.log('STEP', 'App 会话恢复、网页交接和退出');
  const next = client();
  assert.equal((await next.restore())?.user.uid, id);
  assert.ok(verified, 'restore must revalidate the stored account online');
  await checkHandoff((await next.issueWebSessionTicket()).ticket, id);
  await next.logout();
  assert.ok(await client().restore() === null);
  await fixture.advanceCooldown();
  const login = await verify();
  assert.equal(login.user.uid, id);
  assert.equal(login.isNew, false);
  assert.deepEqual(await fixture.users(), [id]);
}

// Compile the same target-specific platform branches as the two mini programs.
export async function miniRuntime(target: 'wechat' | 'douyin') {
  const bundle = await build({
    entryPoints: ['apps/miniprogram/src/lib/auth.ts'], bundle: true, write: false,
    platform: 'browser', format: 'iife', globalName: 'mini', define: { __MINI_PROGRAM_TARGET__: JSON.stringify(target) },
  });
  const values = new Map<string, unknown>();
  const native = {
    getStorageInfoSync: () => ({ keys: [...values.keys()] }),
    getStorageSync: (key: string) => values.get(key) ?? '',
    setStorageSync: (key: string, value: unknown) => values.set(key, value),
    removeStorageSync: (key: string) => values.delete(key),
    login: ({ success }: { success: (v: object) => void }) => success({ code: 'test-login' }),
    async request(req: { url: string; method: string; header: HeadersInit; data: unknown; success(v: object): void; fail(): void }) {
      try {
        const res = await fetch(req.url, { method: req.method, headers: req.header, body: JSON.stringify(req.data) });
        req.success({ statusCode: res.status, data: await res.json() });
      } catch { req.fail(); }
    },
  };
  const load = (): Mini => {
    const sandbox = { [target === 'wechat' ? 'wx' : 'tt']: native, setTimeout, clearTimeout, mini: undefined };
    runInNewContext(bundle.outputFiles[0].text, sandbox);
    return sandbox.mini as unknown as Mini;
  };
  return load;
}

async function mini(target: 'wechat' | 'douyin', fixture: Fixture) {
  const load = await miniRuntime(target);
  console.log('STEP', '平台授权与注册确认');
  const app = load();
  if (target === 'wechat') await assert.rejects(app.loginWithMiniProgram(), { code: 'WECHAT_PHONE_REQUIRED' });
  const pending = await app.loginWithMiniProgram(target === 'wechat' ? { phoneCode: 'test-phone' } : {})
    .then(() => assert.fail(), (e) => {
      assert.equal(e.code, 'ACCOUNT_CHOICE_REQUIRED');
      return e.pending;
    });
  assert.ok(pending?.ticket);
  assert.deepEqual(await fixture.users(), []);
  const created = await app.completeMiniProgramIdentity(pending.ticket, 'create', { isCurrent: () => true });
  const id = created.user.uid;
  assert.ok(id);
  console.log('STEP', '小程序冷启动、会话校验、退出和再次登录');
  const next = load();
  const stored = next.getStoredSession();
  assert.ok(stored);
  assert.equal((await next.validateStoredSession(stored)).user.uid, id);
  await checkHandoff((await next.createWebSessionTicket(stored)).ticket, id);
  next.clearStoredSession();
  assert.ok(!next.getStoredSession());
  const login = await next.loginWithMiniProgram();
  assert.equal(login.isNew, false);
  assert.equal(login.user.uid, id);
  assert.deepEqual(await fixture.users(), [id]);
}

export async function nativeJourney(target: 'installed' | 'wechat' | 'douyin', fixture: Fixture) {
  if (target === 'installed') await installed(fixture);
  else await mini(target, fixture);
}
