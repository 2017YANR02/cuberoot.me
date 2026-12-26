// Synthetic external issuers. Imported only by the disposable auth worker, before
// loading the real routes. No test endpoints, saved keys or live provider calls.
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';

const random = () => randomBytes(32).toString('base64url');
export function testProviders() {
  const issuer = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const client = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const relay = random();
  const native = 'me.cuberoot.app';
  const web = 'me.cuberoot.fixture';
  Object.assign(process.env, {
    GOOGLE_CLIENT_ID: 'fixture', GOOGLE_RELAY_URL: 'https://relay.invalid', GOOGLE_RELAY_SECRET: relay,
    APPLE_LOGIN_ENABLED: '1', APPLE_CLIENT_ID: web, APPLE_NATIVE_CLIENT_ID: native,
    APPLE_TEAM_ID: 'TESTTEAM01', APPLE_KEY_ID: 'TESTKEY001',
    APPLE_PRIVATE_KEY: client.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    APPLE_REDIRECT_URI: 'https://auth.invalid/v1/auth/apple/callback',
    APPLE_TOKEN_ENCRYPTION_KEY_V1: randomBytes(32).toString('base64'),
    ALIPAY_LOGIN_ENABLED: '1', ALIPAY_APP_ID: 'fixture', ALIPAY_PRIVATE_KEY:
      generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    DOUYIN_LOGIN_CLIENT_KEY: 'website', DOUYIN_LOGIN_CLIENT_SECRET: random(),
    QQ_APP_ID: 'qqfixture', QQ_APP_KEY: random(),
    WECHAT_LOGIN_APP_ID: 'wxwebsite', WECHAT_LOGIN_APP_SECRET: random(),
  });
  for (const provider of ['DOUYIN', 'WECHAT']) {
    for (const platform of ['IOS', 'ANDROID', 'HUAWEI', 'HARMONY']) {
      if (provider === 'DOUYIN' && platform === 'HARMONY') continue;
      const prefix = provider + '_MOBILE_' + platform;
      process.env[prefix + '_ID'] = provider + platform;
      process.env[prefix + '_SECRET'] = random();
    }
  }

  const grants = new Map<string, { provider: string; subject: string; allied?: string | null }>();
  const douyin = new Map<string, { subject: string; allied?: string | null }>();
  function consume(provider: string, code: string | null) {
    const info = grants.get(code ?? '');
    if (!info || info.provider !== provider) throw new Error('Invalid fixture authorization');
    grants.delete(code!);
    return info;
  }
  return {
    code(provider: string, subject: string, allied?: string | null) {
      const code = random();
      grants.set(code, { provider, subject, allied });
      return code;
    },
    google(sub: string, email?: string, expired = false) {
      return jwt.sign({ sub, email }, relay, { issuer: 'cuberoot-google-relay', expiresIn: expired ? -10 : 120 });
    },
    apple(sub: string, nonce: string, isNative: boolean) {
      const identityToken = jwt.sign({ sub, nonce, email: 'shared@example.invalid' }, issuer.privateKey, {
        algorithm: 'RS256', issuer: 'https://appleid.apple.com', audience: isNative ? native : web,
        keyid: 'local', expiresIn: 300,
      });
      return { identityToken, nonce, code: this.code('apple', identityToken) };
    },
    async respond(request: Request, url: URL): Promise<Response | undefined> {
      const form = async () => new URLSearchParams(await request.text());
      switch (url.host + url.pathname) {
        case 'appleid.apple.com/auth/keys':
          return Response.json({ keys: [{ ...issuer.publicKey.export({ format: 'jwk' }), kid: 'local', alg: 'RS256', use: 'sig' }] });
        case 'appleid.apple.com/auth/token':
          return Response.json({ id_token: consume('apple', (await form()).get('code')).subject, refresh_token: random() });
        case 'appleid.apple.com/auth/revoke':
          return new Response();
        case 'www.worldcubeassociation.org/api/v0/me': {
          const id = consume('wca', request.headers.get('authorization')?.slice(7) ?? null).subject;
          return Response.json({ me: { id: 100 + Number(id.slice(-2)), wca_id: id || null, name: 'Fixture', avatar: { url: '' } } });
        }
        case 'graph.qq.com/oauth2.0/token':
          return Response.json({ access_token: consume('qq', url.searchParams.get('code')).subject });
        case 'graph.qq.com/oauth2.0/me':
          return Response.json({ openid: url.searchParams.get('access_token') });
        case 'graph.qq.com/user/get_user_info':
          return Response.json({ ret: 0, nickname: 'Fixture' });
        case 'openapi.alipay.com/gateway.do': {
          const id = consume('alipay', (await form()).get('code')).subject;
          return Response.json({ alipay_system_oauth_token_response: { user_id: id } });
        }
        case 'api.weixin.qq.com/wxa/generate_urllink':
          return Response.json({ errcode: 0, url_link: 'https://wx.invalid/?' + (await request.json()).query });
        case 'api.weixin.qq.com/sns/oauth2/access_token':
          return Response.json({ access_token: random(), openid: random(), unionid: consume('wechat', url.searchParams.get('code')).subject });
        case 'api.weixin.qq.com/sns/userinfo':
          return Response.json({ nickname: 'Fixture' });
        case 'open.douyin.com/oauth/access_token/': {
          const info = consume('douyin', (await form()).get('code'));
          const open = random();
          douyin.set(open, info);
          return Response.json({ data: { open_id: open, access_token: random() } });
        }
        case 'open.douyin.com/oauth/userinfo/':
          return Response.json({ data: { union_id: douyin.get((await form()).get('open_id')!)?.subject } });
        case 'open.douyin.com/api/douyin/v1/auth/get_related_id/': {
          const { open_id } = await request.json();
          const info = douyin.get(open_id);
          douyin.delete(open_id);
          return Response.json({ err_no: 0, data: { allied_id: info?.allied } });
        }
      }
    },
  };
}
