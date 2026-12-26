// A device retains its own storage across process restarts. Only the OS boundary is faked.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { InstalledAuthClient } from '../packages/app-ui/src/auth/installed-auth.ts';
import { accountRequest, credentialSession } from '../packages/app-ui/src/auth/credential-api.ts';
import type { startFixture } from '../apps/api/scripts/auth-check-fixture.ts';
import { miniRuntime, checkHandoff } from './auth-native.mts';

export type Fixture = Awaited<ReturnType<typeof startFixture>>;
export function device(appId = 'me.cuberoot.app') {
  const values = new Map<string, string>();
  let opened: URL | undefined;
  let now = Date.now();
  let network: 'online' | 'offline' = 'online';
  const reboot = () => new InstalledAuthClient({
    storage: {
      async getItem(key) { return values.get(key) ?? null; },
      async setItem(key, value) { values.set(key, value); },
      async removeItem(key) { values.delete(key); },
    },
    now: () => now,
    async fetcher(input, init) {
      if (network === 'offline') throw new TypeError('offline');
      return fetch(input, init);
    },
    getAppId: async () => appId, randomBytes,
    digestSha256: async input => createHash('sha256').update(input).digest(),
    openBrowser: async url => { opened = new URL(url); },
    closeBrowser: async () => {},
  });
  return {
    reboot,
    advance(ms: number) { now += ms; },
    setNetwork(next: typeof network) { network = next; },
    browser() { assert.ok(opened); return opened.searchParams; },
  };
}

export async function miniChoice(app: ReturnType<Awaited<ReturnType<typeof miniRuntime>>>, wechat: boolean) {
  try {
    await app.loginWithMiniProgram(wechat ? { phoneCode: 'test-phone' } : {});
    throw new Error('Expected identity confirmation');
  } catch (error) {
    const failure = error as { code?: string; pending?: { ticket: string; phoneAccount?: { id: number } } };
    assert.equal(failure.code, 'ACCOUNT_CHOICE_REQUIRED');
    assert.ok(failure.pending?.ticket);
    return failure.pending;
  }
}

export async function phoneToMiniAndApp(fixture: Fixture, phone: string, uid: number) {
  const before = await fixture.users();
  fixture.mini.phone = phone;
  const load = await miniRuntime('wechat');
  const mini = load();
  await assert.rejects(mini.loginWithMiniProgram(), { code: 'WECHAT_PHONE_REQUIRED' });
  const choice = await miniChoice(mini, true);
  assert.equal(choice.phoneAccount?.id, uid);
  assert.equal(mini.getStoredSession(), null);
  const linked = await mini.completeMiniProgramIdentity(choice.ticket, 'link_verified_phone', { expectedUid: uid, isCurrent: () => true });
  assert.equal(linked.user.uid, uid);
  assert.equal(load().getStoredSession()?.user.uid, uid);
  mini.clearStoredSession();
  assert.equal((await load().loginWithMiniProgram()).user.uid, uid);
  await fixture.advanceCooldown();
  await accountRequest('/phone/send', 'zh', { body: { phone } });
  const session = await credentialSession('/phone/verify', 'zh', { phone, code: fixture.code(phone) }, AbortSignal.timeout(5000));
  const app = device();
  assert.equal((await app.reboot().installCredentialSession(session, () => true))?.user.uid, uid);
  const restored = app.reboot();
  assert.equal((await restored.restore())?.user.uid, uid);
  await checkHandoff((await restored.issueWebSessionTicket()).ticket, uid, false);
  await restored.logout();
  assert.equal(await app.reboot().restore(), null);
  assert.equal((await load().validateStoredSession(linked)).user.uid, uid);
  assert.deepEqual(await fixture.users(), before);
}
