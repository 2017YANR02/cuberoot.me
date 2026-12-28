// Only the isolated test worker imports this module. No HTTP listener or test-only API.
import { readFile } from 'node:fs/promises';
import { Hono } from 'hono';

export async function startFixture(matrix = false) {
  const socket = process.env.DB_HOST;
  if (!socket?.startsWith('/') || !socket.endsWith('/data') || process.env.DB_NAME !== 'postgres'
    || process.env.DB_USER !== 'auth_fixture' || process.env.NEXT_PUBLIC_API_ORIGIN !== 'https://auth.invalid') {
    throw new Error('Requires a disposable local cluster');
  }
  const providers = matrix ? (await import('./auth-check-providers.ts')).testProviders() : undefined;
  const mini = { phone: '13800000001', union: 'test-union', allied: 'mock-allied' };
  const inbox = new Map<string, string>();
  let network = 0;
  const api = new Hono();
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (['https://auth.invalid', 'https://api.cuberoot.me'].includes(url.origin) && (url.pathname.startsWith('/v1/auth/') || (matrix && ['/v1/timer/sync', '/v1/timer/backup', '/v1/membership/me'].includes(url.pathname)))) {
      if (network) request.headers.set('x-real-ip', '192.0.2.' + network);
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
    const external = await providers?.respond(request, url);
    if (external) return external;
    switch (url.hostname + url.pathname) {
      case 'api.weixin.qq.com/sns/jscode2session':
        return Response.json({ openid: 'test-open', unionid: mini.union });
      case 'api.weixin.qq.com/cgi-bin/token':
        return Response.json({ access_token: 'fake', expires_in: 7200 });
      case 'api.weixin.qq.com/wxa/business/getuserphonenumber':
        return Response.json({ errcode: 0, phone_info: { purePhoneNumber: mini.phone, countryCode: '86',
          watermark: { appid: 'wxfixture', timestamp: Math.floor(Date.now() / 1000) } } });
      case 'developer.toutiao.com/api/apps/v2/jscode2session':
        return Response.json({ err_no: 0, data: { openid: 'mock-open' } });
      case 'open.douyin.com/oauth/client_token/':
        return Response.json({ data: { access_token: 'fake', expires_in: 7200, error_code: 0 } });
      case 'open.douyin.com/api/apps/v1/auth/get_related_id/':
        return Response.json({ err_no: 0, data: { allied_id: mini.allied } });
    }
    throw new Error('External delivery disabled');
  };
  const { sql } = await import('../src/db/connection.js');
  const { accountAuthRoutes } = await import('../src/routes/account_auth.js');
  const { authRoutes, browserSessionGuard } = await import('../src/routes/auth.js');
  const { onboardingRoutes } = await import('../src/routes/onboarding.js');
  api.use('/v1/*', browserSessionGuard).route('/v1', accountAuthRoutes).route('/v1', authRoutes).route('/v1', onboardingRoutes);
  api.onError((err, c) => {
    if (err.message === 'Authentication required') return c.json({ error: err.message }, 401);
    const schemaError = err.message.match(/^(?:relation|column) "[a-z_0-9]+" (?:of relation "[a-z_0-9]+" )?does not exist$/);
    if (schemaError) console.log('ISSUE', schemaError[0]);
    const typeError = err.message.match(/^invalid input syntax for type ([a-z ]+):/);
    const table = (err as { query?: string }).query?.match(/(?:UPDATE|FROM) "?([a-z0-9_]+)"?/i);
    if (typeError && table) console.log('ISSUE', table[1], typeError[1]);
    console.error('Fixture route failed', c.req.path, err.name, (err as {code?: string}).code);
    const diagnostic = typeError && table ? table[1] + ' 不能将归属值转换为 ' + typeError[1] : schemaError?.[0];
    return c.json({ error: 'fixture error', diagnostic }, 500);
  });
  if (matrix) {
    const { timerBackupsRoutes } = await import('../src/routes/timer_backups.js');
    const { membershipRoutes } = await import('../src/routes/membership.js');
    api.route('/v1', timerBackupsRoutes).route('/v1', membershipRoutes);
    // Merge and deletion touch data outside auth. Use the actual core schema, never a production dump.
    await sql.unsafe(await readFile(new URL('../src/db/schema.pg.sql', import.meta.url), 'utf8'));
    // These historical tables participate in account lifecycle but are not in every core snapshot.
    for (const migration of ['0049_feedback', '0055_paint_drawings', '0058_feedback_conversation',
      '0059_alg_submission_reads', '0248_timer_replay_shares']) {
      const table = migration.startsWith('0058') ? 'feedback_messages' : migration.slice(5);
      const [row] = await sql`SELECT to_regclass(${table}) AS relation`;
      if (!row.relation) await sql.unsafe(await readFile(new URL(`../migrations/${migration}.sql`, import.meta.url), 'utf8'));
    }
    // 0046 also defines memberships, already present in the snapshot with newer columns.
    if (!(await sql`SELECT to_regclass('membership_orders') AS existing`)[0].existing) {
      const ddl = await readFile(new URL('../migrations/0046_membership.sql', import.meta.url), 'utf8');
      const start = (await sql`SELECT to_regclass('membership_plans') AS existing`)[0].existing
        ? 'CREATE TABLE membership_orders (' : 'CREATE TABLE membership_plans (';
      const end = ddl.indexOf('CREATE TABLE memberships (');
      if (ddl.indexOf(start) < 0 || end < ddl.indexOf(start)) throw new Error('Unexpected membership migration');
      await sql.unsafe(ddl.slice(ddl.indexOf(start), end));
    }
    await sql`CREATE TABLE IF NOT EXISTS wca_persons (wca_id text, gender text)`;
  } else {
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
      '0265_home_onboarding', '0300_account_deskpet_selection', '0311_teacher_signature', '0371_account_site_settings', '0441_app_identity_links',
      '0443_app_link_return',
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
  }
  return {
    providers, mini, sql,
    newNetwork() { network++; },
    async reset() {
      if (!providers) throw new Error('Only available for disposable scenario workers');
      inbox.clear();
      Object.assign(mini, { phone: '13800000001', union: 'test-union', allied: 'mock-allied' });
      await sql.unsafe(`
        DELETE FROM pb_profiles; DELETE FROM membership_orders; DELETE FROM timer_sync; DELETE FROM timer_backups; DELETE FROM memberships;
        DELETE FROM auth_identity_pending; DELETE FROM auth_codes;
        DELETE FROM auth_web_session_tickets; DELETE FROM auth_identities;
        DELETE FROM app_users; DELETE FROM wca_users;
      `);
    },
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
