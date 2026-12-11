import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { HTTPException } from 'hono/http-exception';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let sql: ReturnType<typeof postgres>;
const schema = `record_push_test_${randomUUID().replaceAll('-', '')}`;
const placeholders = (statement: string) => { let index = 0; return statement.replace(/\?/g, () => `$${++index}`); };
const mocks = vi.hoisted(() => ({ send: vi.fn(), apns: vi.fn(), wns: vi.fn(), huawei: vi.fn(), owner: 'u1', authenticated: true }));
vi.mock('../src/db/connection.js', () => ({
  query: (statement: string, values: never[] = []) => sql.unsafe(placeholders(statement), values),
  withTransaction: (work: (query: (statement: string, values?: never[]) => unknown) => Promise<unknown>) =>
    sql.begin(tx => work((statement, values = []) => tx.unsafe(placeholders(statement), values))),
}));
vi.mock('../src/utils/apns.js', async importOriginal => ({ ...await importOriginal<typeof import('../src/utils/apns.js')>(), apnsConfig: () => ({}), sendApnsRecord: mocks.apns }));
vi.mock('../src/utils/getui.js', () => ({ getuiConfig: (app: string) => app === 'me.cuberoot.app' ? {} : null, sendRecordPush: mocks.send }));
vi.mock('../src/utils/wns.js', async original => ({ ...await original<typeof import('../src/utils/wns.js')>(),
  wnsConfig: (app: string) => app === 'me.cuberoot.desktop' ? {} : null, sendWns: mocks.wns }));
vi.mock('../src/utils/huawei_push.js', () => ({ huaweiConfig: (app: string) => app === 'me.cuberoot.app' ? {} : null, sendHuawei: mocks.huawei }));
vi.mock('../src/utils/recon_helpers.js', () => ({ requireAuth: async () => {
  if (!mocks.authenticated) throw new HTTPException(401);
  return { wcaId: mocks.owner };
} }));
vi.mock('../src/utils/notify.js', async importOriginal => ({ ...await importOriginal<typeof import('../src/utils/notify.js')>(), rememberLang: vi.fn(), verifyUnsubToken: vi.fn() }));
vi.mock('../src/utils/ip_geolocation.js', () => ({ resolveIpCountry: async () => 'cn' }));
vi.mock('../src/utils/account.js', () => ({ publicUserIdsForOwnerKeys: vi.fn() }));
import { notificationRoutes } from '../src/routes/notifications';
import { sweepRecordPush } from '../src/utils/record_push';
import { defaultCompetitionNotificationPreferences } from '@cuberoot/shared/competition-notifications';
const device = { installationId: randomUUID(), secret: 'a'.repeat(64), appId: 'me.cuberoot.app', clientId: '0123456789abcdef' };
const request = (method: string, body: unknown) => notificationRoutes.request('/notifications/push/device', {
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

describe.skipIf(process.env.RECORD_PUSH_TEST_PG !== '1')('record push migration, ownership and queue (PostgreSQL)', () => {
  beforeAll(async () => {
    sql = postgres({ host: process.env.RECORD_PUSH_TEST_SOCKET ?? '127.0.0.1', port: 5433, user: 'postgres', password: 'dev', database: 'cuberoot_db', max: 2, connection: { search_path: schema } });
    await sql.unsafe(`CREATE SCHEMA "${schema}"`);
    await sql.unsafe(`CREATE TABLE wca_persons (wca_id TEXT PRIMARY KEY, country_id TEXT);
      CREATE TABLE wca_countries (id TEXT PRIMARY KEY, iso2 TEXT);
      CREATE TABLE app_users (id BIGINT PRIMARY KEY, wca_id TEXT, merged_into_user_id BIGINT, country_iso2 TEXT);
      CREATE TABLE notifications (id BIGSERIAL PRIMARY KEY, user_key TEXT, kind TEXT, actor_name TEXT NOT NULL DEFAULT '', title TEXT, excerpt TEXT, link TEXT, dedupe_key TEXT, created_at TIMESTAMPTZ DEFAULT NOW());
      INSERT INTO app_users VALUES (1, '2017TEST01', NULL), (2, NULL, NULL);`);
    await sql.unsafe(await readFile(new URL('../migrations/0239_record_push.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0255_ios_record_push.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0318_competition_push.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0373_inbox_push.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0380_guest_competition_push.sql', import.meta.url), 'utf8'));
    await sql.unsafe('CREATE TABLE comp_follows (wca_id TEXT, comp_id TEXT, created_at BIGINT)');
    await sql.unsafe(await readFile(new URL('../migrations/0317_competition_notifications.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0406_competition_milestone_reminders.sql', import.meta.url), 'utf8'));
  });
  afterAll(async () => {
    if (sql) { await sql.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await sql.end(); }
  });
  it('requires login to bind but supports secret-only revocation after logout', async () => {
    mocks.authenticated = false;
    expect((await request('PUT', device)).status).toBe(401);
    mocks.authenticated = true;
    expect((await request('PUT', device)).status).toBe(200);
    expect((await request('PUT', { ...device, secret: 'b'.repeat(64) })).status).toBe(409);
    expect((await request('DELETE', { installationId: device.installationId, secret: 'b'.repeat(64) })).status).toBe(200);
    expect(await sql`SELECT user_id FROM notification_push_devices`).toEqual([{ user_id: '1' }]);
    expect((await request('PUT', { ...device, installationId: randomUUID() })).status).toBe(409);
  });
  it('ignores old and foreign records, retries transient failure and never resends accepted rows', async () => {
    await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link, created_at) VALUES
      ('u1', 'wca_record', 'Old', '', '/wca/comp/Test2026', NOW() - INTERVAL '2 minutes'),
      ('u2', 'wca_record', 'Foreign', '', '/wca/comp/Test2026', NOW()),
      ('2017TEST01', 'wca_record', 'New', '3.54 PR', '/wca/comp/Test2026', NOW())`;
    mocks.send.mockRejectedValueOnce(new Error('secret provider payload'));
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(await sql`SELECT attempts, accepted_at, last_error FROM notification_push_deliveries`).toEqual([
      { attempts: 1, accepted_at: null, last_error: 'Push attempt failed' },
    ]);
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(1);
    await sql`UPDATE notification_push_deliveries SET next_attempt_at = NOW()`;
    mocks.send.mockResolvedValue(undefined);
    await sweepRecordPush();
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(2);
    expect((await sql`SELECT attempts FROM notification_push_deliveries`)[0].attempts).toBe(2);
  });
  it('switches accounts without replaying the previous owner and cascades device revocation', async () => {
    mocks.owner = 'u2';
    expect((await request('PUT', device)).status).toBe(200);
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(2);
    mocks.authenticated = false;
    expect((await request('DELETE', { installationId: device.installationId, secret: device.secret })).status).toBe(200);
    expect(await sql`SELECT * FROM notification_push_devices`).toHaveLength(0);
    expect(await sql`SELECT * FROM notification_push_deliveries`).toHaveLength(0);
  });
  it('isolates APNs environments, dispatches only records and removes invalid devices', async () => {
    mocks.authenticated = true;
    mocks.owner = 'u1';
    const apple = { ...device, installationId: randomUUID(), clientId: 'ab'.repeat(32), provider: 'apns', environment: 'sandbox' };
    expect((await request('PUT', apple)).status).toBe(200);
    expect((await request('PUT', { ...apple, installationId: randomUUID(), environment: 'production' })).status).toBe(200);
    await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link) VALUES
      ('u1', 'wca_record', 'iOS', 'PR', '/wca/comp/Test2026'),
      ('u1', 'comp_reg', 'Not a record', '', '/wca/comp/Test2026')`;
    mocks.apns.mockResolvedValue(undefined);
    await sweepRecordPush();
    expect(mocks.apns).toHaveBeenCalledTimes(2);
    expect(mocks.apns.mock.calls.map(call => call[1]).sort()).toEqual(['production', 'sandbox']);
    expect(mocks.send).toHaveBeenCalledTimes(2);
    await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link) VALUES ('u1', 'wca_record', 'Next', 'PR', '/wca/comp/Test2026')`;
    const { ApnsError } = await import('../src/utils/apns');
    mocks.apns.mockRejectedValue(new ApnsError(410, 'Unregistered'));
    await sweepRecordPush();
    expect(await sql`SELECT * FROM notification_push_devices`).toHaveLength(0);
    expect(await sql`SELECT * FROM notification_push_deliveries`).toHaveLength(0);
  });

  async function competitionFixture(systemPush = true) {
    await sql`TRUNCATE notification_push_devices, notifications, competition_notification_preferences, comp_follows CASCADE`;
    mocks.send.mockReset().mockResolvedValue(undefined);
    mocks.apns.mockReset().mockResolvedValue(undefined);
    mocks.authenticated = true; mocks.owner = 'u1';
    const prefs = { ...defaultCompetitionNotificationPreferences(), announcements: true, systemPush,
      registrationOpenMinutes: 10, registrationCloseMinutes: 10 };
    await sql`INSERT INTO competition_notification_preferences VALUES (1, ${sql.json(prefs)}, NOW() - INTERVAL '2 hours')`;
    for (const target of [device, { ...device, installationId: randomUUID(), clientId: 'newandroiddevice', pushVersion: 2 },
      { ...device, installationId: randomUUID(), clientId: 'cc'.repeat(32), provider: 'apns', environment: 'sandbox', pushVersion: 2 }]) {
      expect((await request('PUT', target)).status).toBe(200);
    }
    await sql`UPDATE notification_push_devices SET bound_at = NOW() - INTERVAL '1 hour'`;
    await sql`INSERT INTO comp_follows VALUES ('u1', 'Test2026', ${Date.now() - 7_200_000})`;
  }
  it('requires competition opt-in and version 2 on both providers; upgrade does not replay', async () => {
    await competitionFixture(false);
    await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link, dedupe_key)
      VALUES ('u1', 'comp_announcement', 'Announced', '', '/wca/comp/Test2026', 'Test2026')`;
    await sweepRecordPush();
    expect(mocks.send).not.toHaveBeenCalled(); expect(mocks.apns).not.toHaveBeenCalled();
    await sql`UPDATE competition_notification_preferences SET preferences = preferences || '{"systemPush":true}'::jsonb`;
    await sweepRecordPush(); await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(1); expect(mocks.apns).toHaveBeenCalledTimes(1);
    expect(mocks.send.mock.calls[0][1]).toMatchObject({ kind: 'comp_announcement', pushVersion: 2, recipientUid: '1' });
    expect((await request('PUT', { ...device, pushVersion: 2 })).status).toBe(200);
    await sweepRecordPush(); expect(mocks.send).toHaveBeenCalledTimes(1);
    // Setting changes also exclude inbox messages created before enabling push.
    await sql`UPDATE competition_notification_preferences SET updated_at = NOW()`;
    await sql`DELETE FROM notification_push_deliveries`;
    await sweepRecordPush(); expect(mocks.apns).toHaveBeenCalledTimes(1);
  });
  it('pushes a home-country opening without a follow or saved preferences and rechecks country on retry', async () => {
    await competitionFixture();
    await sql`TRUNCATE competition_notification_preferences, comp_follows`;
    await sql`UPDATE app_users SET country_iso2='CN' WHERE id=1`;
    const at = Date.now() + 29 * 60_000;
    const comp = { id: 'Test2026', name: 'Test', country_iso2: 'CN', cancelled_at: null,
      registration_open: new Date(at).toISOString(), registration_close: new Date(at + 86_400_000).toISOString() };
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(comp)));
    try {
      await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link, dedupe_key)
        VALUES ('2017TEST01', 'comp_registration_open', 'Test', 'Opens soon', '/wca/comp/Test2026', ${`Test2026:comp_registration_open:${at}:30:cn:AS`})`;
      const desktop = 'me.cuberoot.desktop';
      for (const target of [
        { appId: desktop, provider: 'apns', clientId: 'dd'.repeat(32) },
        { appId: desktop, provider: 'wns', clientId: 'https://fixture.notify.windows.com/?token=' + 'a'.repeat(24) },
        { appId: device.appId, provider: 'huawei', clientId: 'huawei-country-registration' },
      ]) {
        expect((await request('PUT', { ...device, ...target, environment: 'production', installationId: randomUUID(), pushVersion: 3 })).status).toBe(200);
      }
      mocks.apns.mockRejectedValue(new Error('offline'));
      await sql`UPDATE notification_push_devices SET bound_at=NOW() - INTERVAL '1 hour'`;
      await sweepRecordPush();
      expect(mocks.send).toHaveBeenCalledTimes(1);
      expect(mocks.apns.mock.calls.map(([app]) => app).sort()).toEqual([device.appId, desktop]);
      expect(mocks.wns).toHaveBeenCalledTimes(1);
      expect(mocks.huawei).toHaveBeenCalledTimes(1);
      await sql`UPDATE app_users SET country_iso2='US' WHERE id=1`;
      await sql`UPDATE notification_push_deliveries SET next_attempt_at=NOW()`;
      await sweepRecordPush();
      expect(mocks.apns).toHaveBeenCalledTimes(2);
    } finally {
      await sql`UPDATE app_users SET country_iso2=NULL WHERE id=1`;
      vi.unstubAllGlobals();
    }
  });

  it('bounds opening/closing expiry and rechecks official schedule, follow and opt-out on retries', async () => {
    for (const kind of ['comp_registration_open', 'comp_registration_close'] as const) {
      await competitionFixture();
      const at = Date.now() + 570_000;
      const comp = { id: 'Test2026', name: 'Test', cancelled_at: null as string | null,
        registration_open: new Date(kind === 'comp_registration_open' ? at : at - 86_400_000).toISOString(),
        registration_close: new Date(kind === 'comp_registration_close' ? at : at + 86_400_000).toISOString() };
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(comp))));
      await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link, dedupe_key)
        VALUES ('u1', ${kind}, 'Reminder', '', '/wca/comp/Test2026', ${`Test2026:${kind}:${at}:10`})`;
      mocks.send.mockRejectedValue(new Error('offline')); mocks.apns.mockRejectedValue(new Error('offline'));
      await sweepRecordPush();
      expect(mocks.send).toHaveBeenCalledTimes(1); expect(mocks.apns).toHaveBeenCalledTimes(1);
      expect(mocks.send.mock.calls[0][1].expiresAt).toBe(at);
      await sql`UPDATE notification_push_deliveries SET next_attempt_at = NOW()`;
      comp.cancelled_at = new Date().toISOString();
      await sweepRecordPush(); expect(mocks.send).toHaveBeenCalledTimes(1);
      expect(await sql`SELECT id FROM notification_push_deliveries WHERE attempts < 5`).toHaveLength(0);
      comp.cancelled_at = null;
      await sql`UPDATE notification_push_deliveries SET attempts = 1, next_attempt_at = NOW()`;
      await sql`DELETE FROM comp_follows`;
      await sweepRecordPush(); expect(mocks.apns).toHaveBeenCalledTimes(1);
      await sql`INSERT INTO comp_follows VALUES ('u1', 'Test2026', ${Date.now() - 7_200_000})`;
      await sql`UPDATE competition_notification_preferences SET preferences = preferences || '{"systemPush":false}'::jsonb`;
      await sweepRecordPush(); expect(mocks.apns).toHaveBeenCalledTimes(1);
      vi.unstubAllGlobals();
    }
  });

  it('fans out private and future inbox kinds only to a bound v3 recipient with their stored content', async () => {
    await sql`TRUNCATE notification_push_devices, notifications, competition_notification_preferences, comp_follows CASCADE`;
    mocks.send.mockReset();
    mocks.apns.mockReset();
    mocks.authenticated = true;
    mocks.owner = 'u1';
    for (const version of [1, 2, 3]) {
      expect((await request('PUT', { ...device, installationId: randomUUID(), clientId: 'device-token-test-' + version, pushVersion: version })).status).toBe(200);
    }
    await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link) VALUES
      ('u1','wca_result_change','private name','private score','/wca/result-watch'),
      ('u1','new_kind','private title','private text','/example'),
      ('u2','chat','wrong account','private text','/chat'),
      ('u1','comp_announcement','requires pref','private text','/wca/comp/X')`;
    await sweepRecordPush();
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(2);
    for (const [,input] of mocks.send.mock.calls) {
      expect(input).toMatchObject({ kind: 'inbox', link: '/notifications', recipientUid: '1', clientId: 'device-token-test-3' });
    }
    expect(mocks.send.mock.calls.map(([, input]) => [input.title, input.excerpt])).toEqual(expect.arrayContaining([
      ['private name', 'private score'], ['private title', 'private text'],
    ]));
  });

  it('puts the sender, subject and inbox text in the iOS lock-screen alert', async () => {
    mocks.apns.mockReset();
    mocks.authenticated = true;
    mocks.owner = 'u1';
    const apple = { ...device, installationId: randomUUID(), clientId: 'ab'.repeat(32), provider: 'apns', environment: 'sandbox', pushVersion: 3 };
    expect((await request('PUT', apple)).status).toBe(200);
    const comment = '现在44步也能sub3了。'.repeat(38);
    await sql`INSERT INTO notifications (user_key, kind, actor_name, title, excerpt, link) VALUES
      ('u1', 'recon_comment', '王睿庆', '南昌冬季赛2026', ${comment}, '/recon/123'),
      ('u2', 'recon_comment', '其他用户', '其他复盘', '其他评论', '/recon/456')`;
    await sweepRecordPush();
    expect(mocks.apns.mock.calls).toHaveLength(1);
    const { apnsPayload } = await import('../src/utils/apns');
    expect(apnsPayload(mocks.apns.mock.calls[0][2])).toMatchObject({
      kind: 'inbox', link: '/notifications', recipientUid: '1',
      aps: { alert: { title: '王睿庆 · 南昌冬季赛2026', body: comment } },
    });
  });

  it('previews the latest incoming chat, friend actions and monitor details', async () => {
    await sql`TRUNCATE notification_push_devices, notifications CASCADE`;
    await sql.unsafe(await readFile(new URL('../migrations/0249_friend_chat.sql', import.meta.url), 'utf8'));
    const chat = randomUUID();
    await sql`INSERT INTO friend_chat_conversations(id,user_low_id,user_high_id) VALUES (${chat},1,2)`;
    await sql`INSERT INTO friend_chat_messages(conversation_id,sequence,sender_user_id,client_message_id,body)
      VALUES (${chat},1,2,${randomUUID()},'第一条'), (${chat},2,2,${randomUUID()},'第二条'), (${chat},3,1,${randomUUID()},'自己的回复')`;
    mocks.send.mockReset();
    mocks.authenticated = true;
    mocks.owner = 'u1';
    expect((await request('PUT', { ...device, pushVersion: 3 })).status).toBe(200);
    await sql`INSERT INTO notifications(user_key,kind,title,excerpt,link,dedupe_key) VALUES
      ('u1','friend_message','好友聊天','','/friends',${'friend-chat:' + chat}),
      ('u1','friend_request','好友','','/friends',NULL),
      ('u1','monitor_alert','反馈回复','实际内容','/feedback/admin',NULL)`;
    await sweepRecordPush();
    expect(mocks.send.mock.calls.map(([, input]) => input.excerpt).sort()).toEqual([
      '第二条', '申请添加你为好友 / sent you a friend request', '实际内容',
    ].sort());
  });

  it('delivers guest openings to manual and IP regions using the existing public competition link', async () => {
    await sql`TRUNCATE notification_push_devices, notifications CASCADE`;
    mocks.authenticated = false;
    mocks.send.mockReset();
    for (const [index, regions] of [null, ['cn'], ['us']].entries()) {
      const binding = { ...device, installationId: randomUUID(), clientId: 'guest-opening-device-' + index, pushVersion: 3, guestCountries: regions };
      expect((await request('PUT', binding)).status).toBe(200);
    }
    await sql`UPDATE notification_push_devices SET bound_at=NOW() - INTERVAL '1 hour'`;
    const at = Date.now() + 29 * 60_000;
    const comp = { id: 'Test2026', name: 'Test', country_iso2: 'CN', cancelled_at: null,
      registration_open: new Date(at).toISOString(), registration_close: new Date(at + 86_400_000).toISOString() };
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(comp)));
    try {
      await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link, dedupe_key)
        VALUES ('@comp-cn', 'comp_registration_open', 'Test', 'Registration opens soon', '/wca/comp/Test2026', ${`Test2026:comp_registration_open:${at}:30:cn:AS`})`;
      await sweepRecordPush(); await sweepRecordPush();
      expect(mocks.send.mock.calls.map(([, input]) => input.clientId).sort()).toEqual(['guest-opening-device-0', 'guest-opening-device-1']);
      expect(mocks.send.mock.calls[0][1]).toMatchObject({ kind: 'comp_announcement', recipientUid: undefined, link: '/wca/comp/Test2026' });
    } finally { vi.unstubAllGlobals(); }
  });

  it('rechecks the selected guest milestone and precise schedule before dispatch', async () => {
    await sql`TRUNCATE notification_push_devices, notifications CASCADE`;
    mocks.authenticated = false; mocks.send.mockReset();
    const base = { ...device, pushVersion: 3, guestCountries: ['cn'] };
    for (const [index, selection] of [[], ['comp_start']].entries()) {
      expect((await request('PUT', { ...base, installationId: randomUUID(), clientId: 'guest-milestone-test-' + index, guestMilestones: selection })).status).toBe(200);
    }
    await sql`UPDATE notification_push_devices SET bound_at=NOW() - INTERVAL '2 hours'`;
    const at = Date.now() + 1439 * 60_000;
    const comp = { id: 'Test2026', name: 'Test', country_iso2: 'CN', cancelled_at: null, registration_open: null, registration_close: null };
    const activity = { startTime: new Date(at).toISOString() };
    const wcif = { id: comp.id, schedule: { venues: [{ rooms: [{ activities: [activity] }] }] } };
    vi.stubGlobal('fetch', vi.fn(async url => Response.json(String(url).endsWith('/wcif/public') ? wcif : comp)));
    try {
      await sql`INSERT INTO notifications (user_key, kind, title, excerpt, link, dedupe_key)
        VALUES ('@comp-cn', 'comp_start', 'Test', 'Starts soon', '/wca/comp/Test2026', ${`Test2026:comp_start:${at}:1440:cn:AS`})`;
      mocks.send.mockRejectedValueOnce(new Error('offline'));
      await sweepRecordPush();
      expect(mocks.send).toHaveBeenCalledTimes(1);
      expect(mocks.send.mock.calls[0][1]).toMatchObject({ clientId: 'guest-milestone-test-1', kind: 'comp_announcement', link: '/wca/comp/Test2026' });
      activity.startTime = new Date(at + 3_600_000).toISOString();
      await sql`UPDATE notification_push_deliveries SET next_attempt_at=NOW()`;
      await sweepRecordPush();
      expect(mocks.send).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });
  it('delivers only new public announcements for the guest device countries', async () => {
    await sql`TRUNCATE notification_push_devices, notifications, competition_announcement_events CASCADE`;
    mocks.authenticated = false;
    mocks.send.mockReset();
    const binding = { ...device, installationId: randomUUID(), pushVersion: 3, guestCountries: ['cn'] };
    expect((await request('PUT', binding)).status).toBe(200);
    await sql`INSERT INTO competition_announcement_events(comp_id,payload,announced_at)
      VALUES ('CN','{}',NOW()), ('US','{}',NOW()), ('Old','{}',NOW() - INTERVAL '1 day')`;
    await sql`INSERT INTO notifications(user_key,kind,title,excerpt,link,dedupe_key) VALUES
      ('@comp-cn','comp_announcement','Local','','/wca/comp/CN','CN'),
      ('@comp-cn','comp_announcement','Past','','/wca/comp/Old','Old'),
      ('@comp-us','comp_announcement','Other','','/wca/comp/US','US'),
      ('@comp-cn','monitor_alert','Private','','/notifications','ops'),
      ('u1','friend_message','Private','','/notifications','message')`;
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(mocks.send.mock.calls[0][1]).toMatchObject({title:'Local', kind:'comp_announcement',recipientUid:undefined});
    expect((await request('PUT', {...binding, guestCountries:['us']})).status).toBe(200);
    await sweepRecordPush();
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });

});
