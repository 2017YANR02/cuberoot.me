import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('Douyin website OAuth', () => {
  it('uses the mobile client for both OAuth and the mobile/website AlliedID API', async () => {
    vi.stubEnv('JWT_SECRET', 'test-only-jwt-secret');
    vi.stubEnv('DOUYIN_MOBILE_IOS_ID', 'mobile-key');
    vi.stubEnv('DOUYIN_MOBILE_IOS_SECRET', 'mobile-secret');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ data: { access_token: 'token', open_id: 'mobile-open' } }))
      .mockResolvedValueOnce(Response.json({ data: { union_id: 'mobile-union' } }))
      .mockResolvedValueOnce(Response.json({ data: { error_code: 0, access_token: 'client-token', expires_in: 7200 } }))
      .mockResolvedValueOnce(Response.json({ err_no: 0, data: { allied_id: 'same-person' } }));
    vi.stubGlobal('fetch', fetchMock);
    const { exchangeNativeSocialCode, nativeSocialClient } = await import('../src/utils/social_login.js');
    expect(nativeSocialClient('douyin', 'harmony')).toBeNull();
    await expect(exchangeNativeSocialCode('douyin', 'ios', 'code')).resolves.toMatchObject({ alliedId: 'allied:same-person' });
    expect(JSON.parse(fetchMock.mock.calls[2][1].body).client_key).toBe('mobile-key');
    expect(fetchMock.mock.calls[3][0]).toBe('https://open.douyin.com/api/douyin/v1/auth/get_related_id/');
  });

  it('uses the mobile WeChat credentials and refuses an OpenID without a UnionID', async () => {
    vi.stubEnv('JWT_SECRET', 'test-only-jwt-secret');
    vi.stubEnv('WECHAT_MOBILE_ANDROID_ID', 'wxmobile');
    vi.stubEnv('WECHAT_MOBILE_ANDROID_SECRET', 'mobile-secret');
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json({ access_token: 'token', openid: 'app-only' }));
    vi.stubGlobal('fetch', fetchMock);
    const { exchangeNativeSocialCode } = await import('../src/utils/social_login.js');
    await expect(exchangeNativeSocialCode('wechat', 'android', 'code')).rejects.toThrow('unionid required');
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get('appid')).toBe('wxmobile');
  });

  it('builds the official authorization URL and exchanges a code for UnionID', async () => {
    vi.stubEnv('DOUYIN_LOGIN_CLIENT_KEY', 'site-client-key');
    vi.stubEnv('DOUYIN_LOGIN_CLIENT_SECRET', 'site-client-secret');
    vi.stubEnv('PUBLIC_SITE_ORIGIN', 'https://cuberoot.me');
    vi.stubEnv('JWT_SECRET', 'test-only-jwt-secret');

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({
        data: { access_token: 'access-token', open_id: 'open-id' },
      }))
      .mockResolvedValueOnce(Response.json({
        data: {
          union_id: 'union-id',
          nickname: 'CubeRoot',
          avatar: 'https://example.test/avatar.png',
        },
      }))
      .mockResolvedValueOnce(Response.json({ data: { error_code: 0, access_token: 'client-token', expires_in: 7200 } }))
      .mockResolvedValueOnce(Response.json({ err_no: 0, data: { allied_id: 'same-person' } }));
    vi.stubGlobal('fetch', fetchMock);

    const { exchangeSocialCode, socialAuthorizeUrl, socialLoginConfigured } = await import('../src/utils/social_login.js');
    expect(socialLoginConfigured('douyin')).toBe(true);

    const authorization = new URL(socialAuthorizeUrl('douyin', 'login')!);
    expect(authorization.origin).toBe('https://open.douyin.com');
    expect(authorization.pathname).toBe('/platform/oauth/connect/');
    expect(authorization.searchParams.get('client_key')).toBe('site-client-key');
    expect(authorization.searchParams.get('response_type')).toBe('code');
    expect(authorization.searchParams.get('scope')).toBe('user_info');
    expect(authorization.searchParams.get('redirect_uri')).toBe('https://cuberoot.me/auth/social/callback/');
    expect(authorization.searchParams.get('state')).toBeTruthy();

    await expect(exchangeSocialCode('douyin', 'verified-code')).resolves.toEqual({
      sub: 'union-id',
      name: 'CubeRoot',
      avatar: 'https://example.test/avatar.png',
      alliedId: 'allied:same-person',
    });

    const [tokenUrl, tokenRequest] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(tokenUrl).toBe('https://open.douyin.com/oauth/access_token/');
    expect(tokenRequest.method).toBe('POST');
    expect(new URLSearchParams(String(tokenRequest.body))).toEqual(new URLSearchParams({
      client_key: 'site-client-key',
      client_secret: 'site-client-secret',
      code: 'verified-code',
      grant_type: 'authorization_code',
    }));

    const [profileUrl, profileRequest] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(profileUrl).toBe('https://open.douyin.com/oauth/userinfo/');
    expect(profileRequest.method).toBe('POST');
    expect(new URLSearchParams(String(profileRequest.body))).toEqual(new URLSearchParams({
      access_token: 'access-token',
      open_id: 'open-id',
    }));
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('refuses a website identity without UnionID', async () => {
    vi.stubEnv('DOUYIN_LOGIN_CLIENT_KEY', 'site-client-key');
    vi.stubEnv('DOUYIN_LOGIN_CLIENT_SECRET', 'site-client-secret');
    vi.stubEnv('JWT_SECRET', 'test-only-jwt-secret');
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ data: { access_token: 'access-token', open_id: 'open-id' } }))
      .mockResolvedValueOnce(Response.json({ data: { nickname: 'No UnionID' } })));

    const { exchangeSocialCode } = await import('../src/utils/social_login.js');
    await expect(exchangeSocialCode('douyin', 'verified-code')).rejects.toThrow('douyin unionid required');
  });
});
