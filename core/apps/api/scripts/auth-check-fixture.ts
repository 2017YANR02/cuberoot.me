// Only the isolated test worker imports this module. No HTTP listener or test-only API.
import { readFile } from 'node:fs/promises';
import { Hono } from 'hono';

export async function startFixture() {
  const socket = process.env.DB_HOST;
  if (!socket?.startsWith('/') || !socket.endsWith('/data') || process.env.DB_NAME !== 'postgres'
    || process.env.DB_USER !== 'auth_fixture' || process.env.NEXT_PUBLIC_API_ORIGIN !== 'https://auth.invalid') {
    throw new Error('Requires a disposable local cluster');
  }
  const inbox = new Map<string, string>();
  const api = new Hono();
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (['https://auth.invalid', 'https://api.cuberoot.me'].includes(url.origin) && url.pathname.startsWith('/v1/auth/')) {
      return api.fetch(request);
    }
    if (url.href === 'https://api.resend.com/emails') {
      const { to, subject } = await request.json();
      inbox.set(String(to), subject.match(/\d{6}$/)?.[0] ?? '');
      return Response.json({ id: 'test-delivery' });
    }
    if (url.hostname === 'dysmsapi.aliyuncs.com') {
      inbox.set(url.searchParams.get('PhoneNumbers')!, JSON.parse(url.searchParams.get('TemplateParam')!).code);
      return Response.json({ Code: 'OK' });
    }
    switch (url.hostname + url.pathname) {
      case 'api.weixin.qq.com/sns/jscode2session':
        return Response.json({ openid: 'test-open', unionid: 'test-union' });
      case 'api.weixin.qq.com/cgi-bin/token':
        return Response.json({ access_token: 'fake', expires_in: 7200 });
      case 'api.weixin.qq.com/wxa/business/getuserphonenumber':
        return Response.json({ errcode: 0, phone_info: { purePhoneNumber: '13800000001', countryCode: '86',
          watermark: { appid: 'wxfixture', timestamp: Math.floor(Date.now() / 1000) } } });
      case 'developer.toutiao.com/api/apps/v2/jscode2session':
        return Response.json({ err_no: 0, data: { openid: 'mock-open' } });
      case 'open.douyin.com/oauth/client_token/':
        return Response.json({ data: { access_token: 'fake', expires_in: 7200, error_code: 0 } });
      case 'open.douyin.com/api/apps/v1/auth/get_related_id/':
        return Response.json({ err_no: 0, data: { allied_id: 'mock-allied' } });
    }
    throw new Error('External delivery disabled');
  };
  const { sql } = await import('../src/db/connection.js');
  const { accountAuthRoutes } = await import('../src/routes/account_auth.js');
  const { authRoutes, browserSessionGuard } = await import('../src/routes/auth.js');
  const { onboardingRoutes } = await import('../src/routes/onboarding.js');
  api.use('/v1/*', browserSessionGuard).route('/v1', accountAuthRoutes).route('/v1', authRoutes).route('/v1', onboardingRoutes);
  api.onError((err, c) => {
    console.error('Fixture route failed', c.req.path, err.name, (err as {code?: string}).code);
    return c.json({ error: 'fixture error' }, 500);
  });
  await sql.unsafe(`
    CREATE TABLE wca_users (wca_id text, name text, avatar_url text, updated_at timestamptz);
    CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS
      $$BEGIN NEW.updated_at=NOW(); RETURN NEW; END;$$;
  `);
  for (const migration of [
    '0064_user_accounts', '0068_account_password', '0139_auth_web_session_tickets', '0172_account_avatars', '0179_mobile_auth_pkce',
    '0186_account_basic_profile', '0194_account_location', '0199_account_last_devices', '0200_app_user_admin_role',
    '0214_account_merge', '0231_auth_apple_token', '0232_auth_identity_pending',
    '0234_auth_identity_choice_providers', '0243_auth_code_delivery', '0247_auth_identity_pending_attempts',
    '0265_home_onboarding', '0300_account_deskpet_selection', '0311_teacher_signature', '0371_account_site_settings',
  ]) {
    await sql.unsafe(await readFile(new URL(`../migrations/${migration}.sql`, import.meta.url), 'utf8'));
  }
  await sql.unsafe(`
    CREATE TABLE page_notices (id bigint, path text, placement text, dismissible boolean);
    CREATE TABLE wca_persons (wca_id text, gender text);
    CREATE TABLE forum_posts (author_id text, created_at timestamptz);
    ALTER TABLE app_users ADD COLUMN full_name TEXT, ADD COLUMN forum_banned BOOLEAN DEFAULT FALSE;
    CREATE UNIQUE INDEX uq_auth_identity_one_phone ON auth_identities(user_id) WHERE provider = 'phone';
  `);
  return {
    code(target: string) {
      const code = inbox.get(target);
      inbox.delete(target);
      if (!code || !/^\d{6}$/.test(code)) throw new Error('Missing test delivery');
      return code;
    },
    async advanceCooldown() {
      await sql`UPDATE auth_codes SET created_at = created_at - interval '61 seconds' WHERE consumed_at IS NOT NULL`;
    },
    async users() {
      const rows = await sql`SELECT id FROM app_users ORDER BY id`;
      return rows.map(row => Number(row.id));
    },
    close: () => sql.end(),
  };
}
