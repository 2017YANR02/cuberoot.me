// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { mobileEmbedAccountManageMessage } from '@cuberoot/shared/mobile-embed';
import { ACCOUNT_MANAGEMENT_OPEN_TIMEOUT_MS, openInstalledAccountManagement } from './account-management';

const user = { uid: 42, wcaId: null, name: 'CubeRoot', avatar: '', avatarSource: 'auto' as const, avatarPreset: null, isAdmin: false };
const session = { token: 'long-lived-native-token', user };
const request = mobileEmbedAccountManageMessage(42, 'request-1234');

const browser = 'b'.repeat(43);
const claim = 'c'.repeat(43);
afterEach(() => vi.unstubAllGlobals());

function setup(provider = 'apple') {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', async (href: string, options: RequestInit) => {
    const path = new URL(href).pathname.replace('/v1/auth', '');
    const body = JSON.parse(String(options.body || '{}'));
    calls.push({ path, body });
    if (path === '/providers') return Response.json({
      googleClientId: 'client', googleRelayUrl: 'https://relay.example.com/verify',
      nativeSocial: { ios: { wechat: 'mockappid', douyin: 'mockappid' } },
    });
    if (path === '/verify') return Response.json({ assertion: 'relay' });
    expect((options.headers as Record<string,string>).Authorization).toBe('Bearer ' + session.token);
    expect(body.expectedUid).toBe(42);
    if (path === '/app-link/start') return Response.json({ browser, claim, expiresIn: 600 });
    if (path === '/app-link/status') return Response.json({ provider, ready: true, label: 'test' });
    return Response.json({ ok: true });
  });
  return {
    calls, language: 'zh' as const, signal: new AbortController().signal,
    waiting: vi.fn(), confirm: vi.fn(async () => true),
    currentSession: vi.fn(() => session),
    openExternal: vi.fn(async (_href: string): Promise<void> => undefined),
  };
}

describe('installed account management Browser handoff', () => {
  it('keeps the receipt in memory and requires explicit confirmation after return', async () => {
    const deps = setup('wca');
    const receipt = 'r'.repeat(43);
    const release = vi.fn();
    let receive!: (value: string) => void;
    deps.openExternal.mockImplementation(async () => { receive(receipt); });
    const link = mobileEmbedAccountManageMessage(42, 'request-1234', 'wca');
    const result = await openInstalledAccountManagement(link, 'https://cuberoot.me/account', {
      ...deps, appScheme: async () => 'me.cuberoot.app',
      listenForLinkReturn: callback => { receive = callback; return release; },
    });
    expect(result).toBe(true);
    expect(deps.calls[0].body).toMatchObject({ language: 'zh', autoReturn: true, returnScheme: 'me.cuberoot.app' });
    expect(deps.confirm).toHaveBeenCalledOnce();
    expect(deps.calls.slice(1)).toEqual(['/app-link/status', '/app-link/confirm'].map(path => ({
      path, body: { claim, expectedUid: 42, receipt },
    })));
    expect(release).toHaveBeenCalledOnce();
  });

  it('releases a hung native browser request before the embedded acknowledgement expires', async () => {
    vi.useFakeTimers();
    try {
      const deps = setup();
      let finish!: () => void;
      deps.openExternal.mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
      const opening = openInstalledAccountManagement(request, 'https://cuberoot.me/account', deps);
      const assertion = expect(opening).rejects.toThrow('timed out');
      await vi.advanceTimersByTimeAsync(ACCOUNT_MANAGEMENT_OPEN_TIMEOUT_MS);
      await assertion;
      await openInstalledAccountManagement(request, 'https://cuberoot.me/account', deps);
      finish();
      expect(deps.openExternal).toHaveBeenCalledTimes(2);
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it('does not acknowledge success for an account changed during browser opening', async () => {
    const deps = setup();
    deps.openExternal.mockImplementation(async () => {
      deps.currentSession.mockReturnValue({ ...session, user: { ...user, uid: 7 } });
    });
    await expect(openInstalledAccountManagement(request, 'https://cuberoot.me/account', deps)).rejects.toThrow('account changed');
  });
  it('opens only a browser grant, then confirms with the private claim in the originating App', async () => {
    const deps = setup('wca');
    const wca = mobileEmbedAccountManageMessage(42, 'request-1234', 'wca');
    expect(await openInstalledAccountManagement(wca, 'https://cuberoot.me/zh/account', deps)).toBe(true);
    expect(deps.openExternal).toHaveBeenCalledExactlyOnceWith('https://cuberoot.me/auth/callback#app_link=' + browser);
    expect(deps.confirm).toHaveBeenCalledWith('test');
    expect(deps.calls.at(-1)).toEqual({ path: '/app-link/confirm', body: { expectedUid: 42, claim } });
  });

  it('cancels the claim if the account changes in the confirmation dialog', async () => {
    const deps = setup();
    deps.confirm.mockImplementation(async () => {
      deps.currentSession.mockReturnValue({ ...session, token: 'another-session' });
      return true;
    });
    await expect(openInstalledAccountManagement(request, 'https://cuberoot.me/account', deps)).rejects.toThrow('account changed');
    expect(deps.calls.map(c => c.path)).toEqual(['/app-link/start', '/app-link/status', '/app-link/cancel']);
  });

  it.each(['apple','google','douyin','wechat'] as const)('binds %s via SDK without calling login', async provider => {
    const deps = setup(provider);
    const link = mobileEmbedAccountManageMessage(42, 'request-1234', provider);
    await openInstalledAccountManagement(link, 'https://cuberoot.me/account', {
      ...deps, nativeAuth: { socialPlatform: 'ios',
        signInWithApple: async () => ({ identityToken: 'id', authorizationCode: 'code' }),
        signInWithGoogle: async () => ({ idToken: 'token' }),
        signInWithSocial: async ({ state }) => ({ code: 'code', state }),
      },
    });
    expect(deps.openExternal).not.toHaveBeenCalled();
    expect(deps.calls.at(-1)?.path).toBe('/link/' + (provider === 'apple' ? 'apple/native'
      : provider === 'google' ? 'google' : 'native-social/' + provider));
  });

  it('uses browser fallback only when the SDK is unavailable, never after cancel or rejection', async () => {
    const deps = setup();
    const run = (signInWithApple: NonNullable<import('../platform').InstalledNativeAuth['signInWithApple']>) =>
      openInstalledAccountManagement(request, 'https://cuberoot.me/account', { ...deps, nativeAuth: { signInWithApple } });
    expect(await run(async () => ({ cancelled: true }))).toBe(false);
    await expect(run(async () => { throw new Error('rejected'); })).rejects.toThrow('rejected');
    expect(deps.openExternal).not.toHaveBeenCalled();
    expect(await run(async () => { throw new Error('UNAVAILABLE'); })).toBe(true);
    expect(deps.openExternal).toHaveBeenCalledTimes(1);
  });

  it('rejects a different iframe account', async () => {
    const deps = setup();
    await expect(openInstalledAccountManagement({ ...request, expectedUid: 7 }, 'https://cuberoot.me/account', deps)).rejects.toThrow('account changed');
    expect(deps.openExternal).not.toHaveBeenCalled();
  });

  it('never opens an untrusted account-management origin', async () => {
    const deps = setup();
    await expect(openInstalledAccountManagement(request, 'https://evil.test/account', deps)).rejects.toThrow('invalid account origin');
    expect(deps.openExternal).not.toHaveBeenCalled();
  });
});
