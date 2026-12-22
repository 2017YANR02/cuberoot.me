import { readFile } from 'node:fs/promises';
import { Hono } from 'hono';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import { REVIEW_CHUNK } from '@cuberoot/shared/timing-review';
import { sql } from '../src/db/connection.js';
import { signSession, JWT_SECRET } from '../src/utils/session.js';
import { timingReviewRoutes } from '../src/routes/timing_reviews.js';

const app = new Hono().route('/v1', timingReviewRoutes);
const subject = '2000TEST01';
const owner = signSession({ uid: 1, wcaId: ADMIN_WCA_IDS[0] });
const path = '/v1/timing-reviews/';
const file = { id: crypto.randomUUID(), mime: 'image/png', size: REVIEW_CHUNK + 3, name: 'frame.png' };
const part = 'files/' + file.id + '/';
const entry = { compId: 'Test2026', eventId: '333', round: 'f', attempt: 2, version: 0, value: 875,
  date: '2026-01-01', state: 'pending', issues: [], rules: '', recommendation: '', notes: 'private',
  start: 1, end: 526, fps: 60, submitted: false, outcome: '', files: [file] };
function request(method = 'GET', target = subject, body?: unknown, token = owner) {
  return app.request(path + target, { method, headers: token ? { Authorization: 'Bearer ' + token } : {},
    body: body instanceof Uint8Array ? new Uint8Array(body) : JSON.stringify(body) });
}

// Use an empty, disposable PostgreSQL database on a private socket only.
describe.skipIf(process.env.DB_NAME !== 'timing_review_test' || process.env.DB_USER !== 'reviewtest'
  || !process.env.DB_HOST?.startsWith('/') || !process.env.JWT_SECRET)('private attempt reviews', () => {
  let created = false;
  beforeAll(async () => {
    const [db] = await sql`SELECT current_database() AS dbname, current_user AS dbuser`;
    if (db.dbname !== 'timing_review_test' || db.dbuser !== 'reviewtest') throw new Error('Expected a disposable test database');
    await sql`CREATE TABLE app_users (id bigint PRIMARY KEY, wca_id text, merged_into_user_id bigint, forum_banned boolean DEFAULT false, is_admin boolean)`;
    await sql`INSERT INTO app_users(id,wca_id,is_admin) VALUES (1,${ADMIN_WCA_IDS[0]},true),(2,${subject},true),(3,'2000TEST02',false)`;
    await sql.unsafe(await readFile(new URL('../migrations/0436_timing_reviews.sql', import.meta.url), 'utf8'));
    created = true;
  });
  afterAll(async () => {
    if (created) await sql`DROP TABLE IF EXISTS timing_review_chunks, timing_reviews, app_users`;
    await sql.end();
  });
  it('denies all operations to guests, ordinary admins, the subject, members and previews', async () => {
    for (const token of ['', signSession({ uid: 2, wcaId: subject }), signSession({ uid: 3 }),
      jwt.sign({ uid: 1, wcaId: ADMIN_WCA_IDS[0], previewId: 'test' }, JWT_SECRET, { expiresIn: 60 })]) {
      for (const [method, target] of [['GET', subject], ['PUT', subject], ['DELETE', subject], ['GET', part + 0], ['PUT', part + 0]]) {
        const res = await request(method, target, undefined, token);
        expect(res.status).toBe(token ? 403 : 401);
        expect(res.headers.get('cache-control')).toContain('no-store');
      }
    }
  });
  it('keeps staging unreadable, commits both parts together, rejects stale writes and rechecks access', async () => {
    expect((await request('PUT', subject, { ...entry, state: 'confirmed' })).status).toBe(400);
    expect((await request('PUT', part + 0, new Uint8Array(REVIEW_CHUNK))).status).toBe(200);
    expect((await request('GET', part + 0)).status).toBe(404);
    expect((await request('PUT', subject, entry)).status).toBe(422);
    expect(await (await request()).json()).toEqual([]);
    expect((await request('PUT', part + 1, new Uint8Array([7,8,9]))).status).toBe(200);
    expect((await request('PUT', subject, entry)).status).toBe(200);
    expect((await request('PUT', subject, entry)).status).toBe(409);
    expect(await (await request()).json()).toMatchObject([{ ...entry, version: 1 }]);
    const member = signSession({ uid: 2, wcaId: subject });
    expect((await request('GET', part + 1, undefined, member)).status).toBe(403);
    expect((await request('GET', subject, undefined, member)).status).toBe(403);
    const result = await request('GET', part + 1);
    expect(result.headers.get('cache-control')).toContain('no-store');
    expect([...new Uint8Array(await result.arrayBuffer())]).toEqual([7,8,9]);
    await sql`UPDATE app_users SET forum_banned=true WHERE id=1`;
    expect((await request('GET', part + 1)).status).toBe(403);
    await sql`UPDATE app_users SET forum_banned=false WHERE id=1`;
    expect((await request('PUT', subject, { ...entry, version: 1 })).status).toBe(200);
    expect((await request('DELETE', subject, { ...entry, version: 1 })).status).toBe(409);
    expect((await request('PUT', subject, { ...entry, version: 2, files: [] })).status).toBe(200);
    expect((await request('GET', part + 1)).status).toBe(404);
    expect((await request('DELETE', subject, { ...entry, version: 3 })).status).toBe(200);
    expect((await request('GET', part + 0)).status).toBe(404);
  });
});
