import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { defaultRecordNotificationPreferences } from '@cuberoot/shared/record-notifications';
import type { InferredRecord } from '../src/routes/cubing_live';
import { pollLiveRecords } from '../src/monitors/wca_live_record';
import { observeRecordNotifications, sweepRecordNotifications } from '../src/utils/record_notifications';

const comp = 'FTOPremiereKapiti2027';
const href = '/wca/comp/' + comp + '/result/fto/f/2020MCDO01';
const mocks = vi.hoisted(() => ({ feed: vi.fn(), bark: vi.fn() }));
let sql: ReturnType<typeof postgres>;
const schema = 'live_test_' + randomUUID().replaceAll('-', '');
function placeholders(text: string) {
  let n = 0;
  return text.replace(/\?/g, () => '$' + ++n);
}
function query(text: string, params: never[] = []) {
  return sql.unsafe(placeholders(text), params);
}
vi.mock('../src/db/connection.js', () => ({
  query: (text: string, params: never[]) => query(text, params),
  withTransaction: (run: (tx: typeof query) => Promise<unknown>) =>
    sql.begin(tx => run((text, params = []) => tx.unsafe(placeholders(text), params))),
}));
vi.mock('../src/utils/notify.js', async original => {
  const { insertNotifications } = await original<typeof import('../src/utils/notify.js')>();
  return { notify: (input: Parameters<typeof insertNotifications>[0]) => insertNotifications(input, query) };
});
vi.mock('../src/routes/cubing_live.js', () => ({
  resolveRecordResult: async () => ({ href }), extractInferredRecords: async () => [],
}));
vi.mock('../src/routes/wca_stats_extra.js', () => ({ worldRankTop100: async () => null }));
vi.mock('../src/routes/wca_recent_records.js', () => ({ formatInferred: async ({ tag }: InferredRecord) => ({ cn: tag, en: tag }) }));
vi.mock('../src/routes/wca_format.js', () => ({ formatRecords: async () => ({ cn: 'WR', en: 'WR', url: href }) }));
vi.mock('../src/monitors/config.js', () => ({ RECORD_TAGS: new Set(['WR']), SITE_BASE: 'https://cuberoot.me' }));
vi.mock('../src/monitors/bark.js', () => ({ sendBark: mocks.bark }));
vi.mock('../src/monitors/names.js', () => ({ enrichName: async (name: string) => name }));
vi.mock('../src/utils/wca_website_live.js', () => ({ websiteRecords: mocks.feed }));
vi.mock('../src/utils/wca_source.js', () => ({ wcaFetch: async () => Response.json({ data: { recentRecords: [] } }) }));

const records: InferredRecord[] = (['single', 'average'] as const).map(type => ({
  id: 'site:' + comp + ':' + type, compId: comp, compNameEn: 'Kapiti', tag: 'WR', type,
  eventId: 'fto', roundId: 'f', attemptResult: type === 'single' ? 1593 : 1831,
  personNumber: 10, personWcaId: '2020MCDO01', personName: 'Jack McDougall', personIso2: 'NZ', startDate: '2027-01-02',
}));
const feed = records.map(r => ({
  id: r.id, type: r.type, tag: r.tag, attemptResult: r.attemptResult,
  result: { enteredAt: new Date().toISOString(), person: { name: r.personName, wcaId: r.personWcaId, country: { iso2: 'NZ' } },
    round: { id: comp + '/fto-r1', number: 1, competitionEvent: { event: { id: 'fto' },
      competition: { id: comp, wcaId: comp, name: 'Kapiti' } } } },
}));

describe.skipIf(process.env.RECORD_PUSH_TEST_PG !== '1')('Live record recovery (PostgreSQL)', () => {
  async function migrate(file: string) {
    await sql.unsafe(await readFile(new URL('../migrations/' + file + '.sql', import.meta.url), 'utf8'));
  }
  beforeAll(async () => {
    sql = postgres({ host: process.env.RECORD_PUSH_TEST_SOCKET ?? '127.0.0.1', port: 5433, user: 'postgres',
      password: 'dev', database: 'cuberoot_db', connection: { search_path: schema }, onnotice: () => {} });
    await sql.unsafe('CREATE SCHEMA ' + schema);
    await sql.unsafe(`CREATE TABLE app_users (id BIGINT PRIMARY KEY, wca_id TEXT, country_iso2 TEXT, lang TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(), merged_into_user_id BIGINT);
      CREATE TABLE notifications (id BIGSERIAL PRIMARY KEY, user_key TEXT, kind TEXT, actor_key TEXT, actor_name TEXT,
        title TEXT, excerpt TEXT, link TEXT, dedupe_key TEXT, UNIQUE (user_key, kind, dedupe_key));
      INSERT INTO app_users(id, lang) VALUES (1, 'zh'), (2, 'zh');`);
    await migrate('0023_monitor_pushed_state');
    await migrate('0238_record_notifications');
  });
  afterAll(async () => {
    if (sql) { await sql.unsafe('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE'); await sql.end(); }
  });
  it('recovers only silent rows, upgrades PRs and deduplicates both sources without changing custom filters', async () => {
    const prefs = { ...defaultRecordNotificationPreferences(), levels: ['WR', 'NR'] };
    await sql`INSERT INTO record_notification_preferences (user_id,preferences)
      VALUES (1,${sql.json({ ...prefs, events: prefs.events.filter(e => e !== 'fto') })}),
             (2,${sql.json({ ...prefs, events: ['333'] })})`;
    await sql`INSERT INTO monitor_pushed_state (monitor,uid) VALUES
      ('wca_live_record','website-live-v1'),('wca_live_record',${records[0].id}),('wca_live_record',${records[1].id})`;
    await sql`INSERT INTO monitor_pushed_state (monitor,uid,pushed_at)
      VALUES ('wca_live_record','site:sent',NOW() - INTERVAL '1 minute')`;
    const personal = records.map(r => ({ ...r, tag: 'PR' }));
    await observeRecordNotifications(comp, []);
    await observeRecordNotifications(comp, personal);
    const china = records.map(r => ({ ...r, compId: 'KansaiNewYearFTO2027', tag: 'NR', personIso2: 'CN',
      personName: 'Zirui Wang', personWcaId: '', attemptResult: r.type === 'single' ? 3504 : 3627 }));
    await observeRecordNotifications(china[0].compId, []);
    await observeRecordNotifications(china[0].compId, china);
    expect(await sql`SELECT * FROM notifications`).toHaveLength(0);
    await migrate('0447_live_record_notifications');
    await sweepRecordNotifications();
    await sweepRecordNotifications();
    expect(await sql`SELECT user_key FROM notifications WHERE excerpt = 'NR'`).toEqual([{ user_key: 'u1' }, { user_key: 'u1' }]);
    expect(mocks.bark).not.toHaveBeenCalled();
    await observeRecordNotifications(comp, records);
    await observeRecordNotifications(comp, personal);
    await observeRecordNotifications(comp, records);
    expect(await sql`SELECT * FROM record_notification_events WHERE delivered AND payload->>'tag'='WR'`).toHaveLength(2);
    expect(await sql`SELECT user_key FROM notifications WHERE excerpt = 'WR'`).toEqual([{ user_key: 'u1' }, { user_key: 'u1' }]);
    mocks.feed.mockResolvedValue([...feed, { ...feed[0], id: 'site:sent' }]);
    mocks.bark.mockResolvedValue(true);
    await pollLiveRecords();
    await pollLiveRecords();
    expect(mocks.bark).toHaveBeenCalledTimes(1);
    expect(await sql`SELECT * FROM notifications`).toHaveLength(4);
    expect(await sql`SELECT uid FROM monitor_pushed_state WHERE monitor='wca_live_record' AND uid LIKE 'site:%'`).toHaveLength(3);
  });
  it('delivers a fresh WR on cold start, retries failed delivery and skips old results', async () => {
    await sql`TRUNCATE monitor_pushed_state`;
    mocks.bark.mockReset().mockResolvedValueOnce(false).mockResolvedValue(true);
    mocks.feed.mockResolvedValue([feed[0], { ...feed[1], result: { ...feed[1].result, enteredAt: '2020-01-01' } }]);
    await pollLiveRecords();
    expect(await sql`SELECT * FROM monitor_pushed_state`).toHaveLength(0);
    await pollLiveRecords();
    await pollLiveRecords();
    expect(mocks.bark).toHaveBeenCalledTimes(2);
    expect(await sql`SELECT uid FROM monitor_pushed_state`).toEqual([{ uid: records[0].id }]);
  });
});
