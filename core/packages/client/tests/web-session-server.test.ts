import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PATCH, POST as establish } from '@/app/api/web-session/route';
import { DEFAULT_SITE_SETTINGS } from '@cuberoot/shared/appearance';
import * as account from '@/lib/account-api';
import { sessionFetch } from '@/lib/session-fetch';
import { GET, PUT, POST, DELETE, PATCH as accountPatch } from '@/app/api/web-session/account/[...path]/route';
vi.mock('@/lib/auth-store', () => ({ getSessionToken: () => 'web-session:marker' }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: vi.fn() }));
const generation = '00000000-0000-4000-8000-000000000001';
const nextGeneration = '00000000-0000-4000-8000-000000000002';
const user = (uid = 7) => ({ uid, wcaId: null, name: 'Canonical', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false });
const short = (uid = 7) => `header.${Buffer.from(JSON.stringify({ uid, browserAccess: true })).toString('base64url')}.signature`;
const long = 'durable-token-must-never-be-in-response';
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
function request(path: string, method = 'POST', body?: unknown, extra: Record<string, string> = {}) {
  return new Request(`https://example.com/api/web-session${path}`, {
    method, headers: { Origin: 'https://example.com', 'X-Web-Session': generation, 'Content-Type': 'application/json',
      Cookie: `__Host-cuberoot-web-session=${encodeURIComponent(JSON.stringify({ token: long, generation }))}`, ...extra },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const context = (path: string) => ({ params: Promise.resolve({ path: path.split('/') }) });
let fetcher: ReturnType<typeof vi.fn<typeof fetch>>;
beforeEach(() => {
  fetcher = vi.fn<typeof fetch>().mockImplementation(async input => {
    if (String(input).endsWith('/browser-access')) return json({ token: short(), user: user(), sessionExpiresAt: Date.now() + 86400_000 });
    if (String(input).endsWith('/me')) return json({ user: user() });
    return json({ ok: true, token: long, user: user() });
  });
  vi.stubGlobal('fetch', fetcher);
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('same-origin account bridge', () => {
  it('keeps tools and account generations independent even when WebKit sends both cookies', async () => {
    const cookie = (name: string, value: string) => `__Host-cuberoot-web-session-${name}=${encodeURIComponent(JSON.stringify({ token: long, generation: value }))}`;
    const cookies = cookie('embedded', generation) + '; ' + cookie('tools-embedded', nextGeneration);
    for (const [scope, expected, other] of [['tools', nextGeneration, generation], ['1', generation, nextGeneration]]) {
      const headers = { Cookie: cookies, 'X-Web-Session-Embedded': scope, 'X-Web-Session': expected };
      expect((await GET(request('/account/me', 'GET', undefined, headers), context('me'))).status).toBe(200);
      expect((await GET(request('/account/me', 'GET', undefined, { ...headers, 'X-Web-Session': other }), context('me'))).status).toBe(401);
    }
  });

  it('forwards every authenticated account client operation under its actual method and path', async () => {
    // Only pre-login requests and the dedicated identity-choice bridge bypass this route.
    const separate = new Set([
      'sendEmailCode', 'verifyEmailCode', 'loginPassword', 'sendPhoneCode', 'verifyPhoneCode',
      'sendPhonePasswordResetCode', 'verifyPhonePasswordResetCode', 'loginGoogle', 'loginWca',
      'loginSocial', 'completeIdentityChoice', 'startWechatBrowserLogin', 'exchangeWechatBrowserLogin',
      'fetchAuthProviders',
    ]);
    const calls = {
      setPassword: () => account.setPassword('password'), removePassword: () => account.removePassword(),
      deleteAccount: () => account.deleteAccount('user'), issueAccountMergeCode: () => account.issueAccountMergeCode(7),
      issueIdentityLinkCode: () => account.issueIdentityLinkCode(7), mergeAccount: () => account.mergeAccount('code', 7),
      updateDisplayName: () => account.updateDisplayName('name'), fetchTeacherSignature: () => account.fetchTeacherSignature(),
      updateTeacherSignature: () => account.updateTeacherSignature({ mode: 'name', organization: '' }, 7),
      fetchAccountDeskPetSelection: () => account.fetchAccountDeskPetSelection(),
      updateAccountDeskPetSelection: () => account.updateAccountDeskPetSelection('pet', 7),
      fetchAccountBasicProfile: () => account.fetchAccountBasicProfile(),
      updateAccountBasicProfile: () => account.updateAccountBasicProfile({
        fullName: null, birthDate: null, gender: null, countryIso2: null, regionCode: null, cityName: null,
      }),
      fetchAdminUser: () => account.fetchAdminUser(42), fetchAdminUsers: () => account.fetchAdminUsers({}),
      deleteAdminUser: () => account.deleteAdminUser(42, '42'),
      updateAdminDisplayName: () => account.updateAdminDisplayName(42, 'name'),
      updateAdminRole: () => account.updateAdminRole(42, false), updateAvatar: () => account.updateAvatar({ kind: 'wca' }),
      linkEmailSend: () => account.linkEmailSend('mail'), linkEmailVerify: () => account.linkEmailVerify('mail', 'code'),
      replaceEmailVerify: () => account.replaceEmailVerify('mail', 'code'), linkPhoneSend: () => account.linkPhoneSend('phone'),
      linkPhoneVerify: () => account.linkPhoneVerify('phone', 'code'), replacePhoneVerify: () => account.replacePhoneVerify('phone', 'code'),
      linkWca: () => account.linkWca('access'), unlinkIdentity: () => account.unlinkIdentity('wca'),
      linkGoogle: () => account.linkGoogle('assertion'), fetchIdentities: () => account.fetchIdentities(),
      linkSocial: () => Promise.all(account.REDIRECT_AUTH_PROVIDERS.map(p => account.linkSocial(p, 'code', 'state'))),
      fetchSocialAuthorization: () => Promise.all(account.REDIRECT_AUTH_PROVIDERS.map(p => account.fetchSocialAuthorization(p, 'link'))),
      syncSiteSettings: () => Promise.all([undefined, { seed: DEFAULT_SITE_SETTINGS, patch: {} }]
        .map(update => account.syncSiteSettings(7, new AbortController().signal, update))),
    };
    expect(Object.keys(calls).sort()).toEqual(Object.entries(account)
      .filter(([name, fn]) => typeof fn === 'function' && !separate.has(name)).map(([name]) => name).sort());
    const handlers: Record<string, typeof GET> = { GET, PUT, POST, DELETE, PATCH: accountPatch };
    const capture = vi.mocked(sessionFetch).mockRejectedValue(new Error('request captured'));
    fetcher.mockImplementation(async () => json({ ok: true }));
    for (const [operation, invoke] of Object.entries(calls)) {
      capture.mockClear();
      await expect(invoke()).rejects.toThrow('request captured');
      expect(capture, operation).toHaveBeenCalled();
      for (const [input, init] of capture.mock.calls) {
        expect(new Headers(init?.headers).get('authorization'), operation).toBe('Bearer web-session:marker');
        const path = new URL(String(input), 'https://example.com').pathname.replace(/^\/v1\/auth\//, '');
        const method = init?.method ?? 'GET';
        const handler = handlers[method];
        if (!handler) throw new Error('Unknown account method ' + method);
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        const response = await handler(request('/account/' + path, method, body), context(path));
        expect(response.status, operation + ' ' + path).toBe(200);
        expect(fetcher.mock.lastCall?.[1]).toMatchObject({ method, headers: { Authorization: 'Bearer ' + long } });
      }
    }
  });
  it('preserves the confirmation and upstream denial without ending the administrator session', async () => {
    const path = 'admin/users/42/delete';
    const body = { confirmUserId: '42' };
    fetcher.mockResolvedValue(json({ error: 'Super administrator required' }, 403));
    const response = await POST(request('/account/' + path, 'POST', body), context(path));
    expect(response.status).toBe(403);
    expect(fetcher.mock.lastCall?.[1]?.body).toBe(JSON.stringify(body));
    expect(response.headers.has('set-cookie')).toBe(false);
    expect((await GET(request('/account/' + path, 'GET'), context(path))).status).toBe(404);
    expect((await POST(request('/account/admin/users/0/delete'), context('admin/users/0/delete'))).status).toBe(404);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('bridges onboarding reads and idempotent writes without widening PUT access', async () => {
    fetcher.mockImplementation(async () => json({ seen: true }));
    for (const [method, handler] of [['GET', GET], ['PUT', PUT]] as const) {
      const response = await handler(request('/account/onboarding', method), context('onboarding'));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ seen: true });
      expect(fetcher.mock.lastCall?.[1]?.headers).toMatchObject({ Authorization: 'Bearer ' + long });
    }
    fetcher.mockClear();
    expect((await PUT(request('/account/profile', 'PUT'), context('profile'))).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('forwards an empty streamed onboarding PUT without a JSON payload', async () => {
    const base = request('/account/onboarding', 'PUT');
    const streamed = new Request(base, { body: new Uint8Array(0) });
    expect(streamed.body).not.toBeNull();
    fetcher.mockResolvedValue(json({ seen: true }));
    expect((await PUT(streamed, context('onboarding'))).status).toBe(200);
    expect(fetcher.mock.lastCall?.[1]?.body).toBeUndefined();
    fetcher.mockClear();
    expect((await PUT(new Request(base, { body: ' ' }), context('onboarding'))).status).toBe(400);
    expect((await POST(new Request(request('/account/profile'), { body: '' }), context('profile'))).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('uses the cookie credential and only returns short credentials after profile changes', async () => {
    const response = await POST(request('/account/profile', 'POST', { name: 'Updated' }), context('profile'));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ token: short(), generation, user: { uid: 7 } });
    expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({ Authorization: `Bearer ${long}` });
    const cookies = response.headers.getSetCookie();
    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toContain(encodeURIComponent(long));
    expect(cookies.every(value => value.includes('HttpOnly') && value.includes('Secure'))).toBe(true);
  });
  it.each<Record<string, string>>([
    { Origin: 'https://evil.example' }, { 'X-Web-Session': nextGeneration }, { Cookie: '' },
  ])('rejects foreign origin, generation or missing cookie before upstream access: %j', async headers => {
    const response = await GET(request('/account/profile', 'GET', undefined, headers), context('profile'));
    expect([401, 403]).toContain(response.status);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('only forwards known account paths and never honors a supplied bearer or arbitrary path', async () => {
    const response = await POST(request('/account/browser-access', 'POST', {}, { Authorization: 'Bearer attacker' }), context('browser-access'));
    expect(response.status).toBe(404); expect(fetcher).not.toHaveBeenCalled();
  });
  it('keeps preview credentials temporary and restores the primary page credential on exit', async () => {
    vi.useFakeTimers(); vi.setSystemTime(Date.now());
    fetcher.mockImplementation(async input => {
      if (String(input).endsWith('/browser-access')) return json({ token: short(), user: user(), sessionExpiresAt: Date.now() + 86400_000 });
      return String(input).endsWith('/role-preview')
        ? json({ id: generation, role: 'user', token: 'temporary-preview-token', user: user(8) }) : json({ ok: true });
    });
    const started = await POST(request('/account/role-preview', 'POST', { role: 'user' }), context('role-preview'));
    expect((await started.json()).token).toBe('temporary-preview-token');
    expect(started.headers.getSetCookie()).toEqual([expect.stringContaining('cuberoot_page_session=temporary-preview-token;')]);
    expect(started.headers.getSetCookie()[0]).toContain('Max-Age=1800');
    const ended = await DELETE(request(`/account/role-preview/${generation}`, 'DELETE'), context(`role-preview/${generation}`));
    expect(ended.headers.getSetCookie()).toEqual([expect.stringContaining(`cuberoot_page_session=${long};`)]);
  });
  it('does not put an invalid browser-access response into cookies', async () => {
    fetcher.mockResolvedValue(json({ token: short(), user: user(), sessionExpiresAt: null }));
    const response = await establish(request('', 'POST', { token: long, generation }));
    expect(response.status).toBe(503); expect(response.headers.getSetCookie()).toEqual([]);
  });
});

describe('durable-cookie rotation', () => {
  it.each([7, 9])('rotates only the existing durable identity, including an already-merged identity %i', async uid => {
    fetcher.mockImplementation(async input => String(input).endsWith('/browser-access')
      ? json({ token: short(uid), user: user(uid), sessionExpiresAt: Date.now()+86400_000 }) : json({ user: user(uid) }));
    const response = await PATCH(request('', 'PATCH', { token: short(uid), generation: nextGeneration }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ token: short(uid), generation: nextGeneration, user: { uid } });
    expect(response.headers.getSetCookie()[0]).toContain(encodeURIComponent(long));
    expect(response.headers.getSetCookie()[0]).not.toContain(encodeURIComponent(short(uid)));
  });
  it('rejects an older identity response after the cookie has switched users', async () => {
    fetcher.mockImplementation(async input => String(input).endsWith('/browser-access')
      ? json({ token: short(9), user: user(9), sessionExpiresAt: Date.now()+86400_000 }) : json({ user: user(7) }));
    const response = await PATCH(request('', 'PATCH', { token: short(7), generation: nextGeneration }));
    expect(response.status).toBe(409); expect(response.headers.getSetCookie()).toEqual([]);
  });
  it('cannot upgrade a short credential without an existing generation-matched cookie', async () => {
    const response = await PATCH(request('', 'PATCH', { token: short(), generation: nextGeneration }, { Cookie: '' }));
    expect(response.status).toBe(401); expect(fetcher).not.toHaveBeenCalled();
  });
});

describe('durable sliding renewal', () => {
  it.each([
    { uid: 7, exp: Math.floor(Date.now()/1000) + 10 * 86400 },
    { wcaId: '2017YANR02', exp: Math.floor(Date.now()/1000) + 180 * 86400 },
  ])('renews an expiring or legacy session server-side before issuing access', async payload => {
    const { GET: restore } = await import('@/app/api/web-session/route');
    const legacy = `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;
    const response = await restore(request('', 'GET', undefined, { Cookie: `__Host-cuberoot-web-session=${encodeURIComponent(JSON.stringify({ token: legacy, generation }))}` }));
    expect(response.status).toBe(200);
    expect(String(fetcher.mock.calls[0][0])).toContain('/auth/refresh');
    expect(new Headers(fetcher.mock.calls[0][1]?.headers).get('user-agent')).toBe('CubeRoot/1.0');
    expect(fetcher.mock.calls[1][1]?.headers).toEqual({ 'User-Agent': 'CubeRoot/1.0', Authorization: `Bearer ${long}` });
    expect(response.headers.getSetCookie()[0]).toContain(encodeURIComponent(long));
  });
  it('does not renew authentication time inside an active password-reset grant', async () => {
    const { GET: restore } = await import('@/app/api/web-session/route');
    const now = Math.floor(Date.now()/1000);
    const fresh = `header.${Buffer.from(JSON.stringify({ uid: 7, iat: now, exp: now+900, amr: 'email_code' })).toString('base64url')}.signature`;
    const response = await restore(request('', 'GET', undefined, {
      'User-Agent': 'Mozilla/5.0 Firefox/140.0',
      Cookie: `__Host-cuberoot-web-session=${encodeURIComponent(JSON.stringify({ token: fresh, generation }))}`,
    }));
    const headers = new Headers(fetcher.mock.calls[0][1]?.headers);
    expect(headers.get('user-agent')).toBe('Mozilla/5.0 Firefox/140.0');
    expect(headers.get('x-web-session-restore')).toBe('1');
    expect(response.status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0][0])).toContain('/auth/browser-access');
    expect(response.headers.getSetCookie()).toEqual([]);
  });
});
