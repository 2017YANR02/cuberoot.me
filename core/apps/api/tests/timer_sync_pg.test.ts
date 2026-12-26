import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { sql } from '../src/db/connection.js';
import { timerBackupsRoutes } from '../src/routes/timer_backups.js';

vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header(name:string):string } }) => {
    const uid = Number(c.req.header('x-user'));
    return { uid, wcaId: 'u' + uid };
  },
  checkRateLimit: vi.fn(),
}));

// Only run against an isolated local socket or the CI job's dedicated test database.
const ciTest = process.env.GITHUB_ACTIONS === 'true' && process.env.TIMER_SYNC_PG_TEST === '1';
const isolated = process.env.DB_NAME === 'timer_sync_test' && (
  process.env.DB_HOST?.includes('/.tmp/scratch/') || (ciTest && process.env.DB_HOST === '127.0.0.1')
);
if (ciTest && !isolated) throw new Error('Expected isolated timer_sync_test database');
describe.skipIf(!isolated)('incremental timer sync', () => {
  beforeAll(async () => {
    await sql`CREATE TABLE app_users (id BIGINT PRIMARY KEY, wca_id TEXT, merged_into_user_id BIGINT)`;
    await sql`INSERT INTO app_users (id) VALUES (1),(2),(3)`;
    await sql.unsafe(readFileSync(new URL('../migrations/0020_timer_backups.sql', import.meta.url),'utf8'));
    await sql.unsafe(readFileSync(new URL('../migrations/0435_timer_sync.sql', import.meta.url),'utf8'));
  });
  afterAll(() => sql.end());
  const send = (uid:number, ids:string[], cursor = '0', owner = uid) =>
    timerBackupsRoutes.request('/timer/sync', { method:'POST', headers:{'x-user':String(owner),'content-type':'application/json'},
      body:JSON.stringify({ uid,cursor, entries:ids.map(id => ({ session:{id:'a',name:'Group',createdTs:1},
        solve:{ id, event:'333', penalty:'ok', ts:5, scramble:'R', timeMs:9000 } })) }) });
  it('keeps concurrent additions, rejects cross-account uploads, and replays idempotently', async () => {
    const [a,b] = await Promise.all([send(1,['a']),send(1,['b'])]);
    expect([a.status,b.status]).toEqual([200,200]);
    const page = await (await send(1,['a'])).json();
    expect(page.entries.map((e:{solve:{id:string}}) => e.solve.id).sort()).toEqual(['a','b']);
    expect((await (await send(1,['c'],page.cursor)).json()).entries).toHaveLength(1);
    expect((await (await send(2,[])).json()).entries).toHaveLength(0);
    expect((await send(1,['other'],'0',2)).status).toBe(403);
  });
  it('rejects a stale in-flight upload after an ownership change, preserving the other backup', async () => {
    // requireAuth above returns the owner observed before parsing the body.
    await sql`UPDATE app_users SET wca_id='2020TEST03' WHERE id=3`;
    await sql`INSERT INTO timer_backups (wca_id,blob,byte_size,updated_at) VALUES ('2020TEST03','kept',4,1)`;
    expect((await send(3,['late'])).status).toBe(409);
    for (const method of ['POST','DELETE','GET']) {
      const response = await timerBackupsRoutes.request('/timer/backup', {
        method, headers: { 'x-user':'3','content-type':'application/json' },
        body: method === 'POST' ? JSON.stringify({ blob:'late' }) : undefined,
      });
      expect(response.status).toBe(409);
    }
    expect(await sql`SELECT solve_id FROM timer_sync WHERE solve_id='late'`).toHaveLength(0);
    expect(await sql`SELECT wca_id,blob FROM timer_backups`).toEqual([{ wca_id:'2020TEST03',blob:'kept' }]);
  });
});
