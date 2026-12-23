import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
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

it('keeps the native photo runtime out of the standalone API bundle', async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('../src/routes/timing_reviews.ts', import.meta.url))],
    platform: 'node', target: 'node22', format: 'esm', bundle: true, write: false, metafile: true,
  });
  expect(Object.keys(result.metafile.inputs).filter(path => path.includes('/node_modules/sharp/'))).toEqual([]);
  expect(result.outputFiles[0].text).toContain('./photo-runtime/worker.mjs');
});

// Use an empty, disposable PostgreSQL database on a private socket only.
describe.skipIf(process.env.DB_NAME !== 'timing_review_test' || process.env.DB_USER !== 'reviewtest'
  || !process.env.DB_HOST?.startsWith('/') || !process.env.JWT_SECRET)('private attempt reviews', () => {
  let created = false;
  beforeAll(async () => {
    const [db] = await sql`SELECT current_database() AS dbname, current_user AS dbuser`;
    if (db.dbname !== 'timing_review_test' || db.dbuser !== 'reviewtest') throw new Error('Expected a disposable test database');
    await sql`CREATE TABLE app_users (id bigint PRIMARY KEY, wca_id text, merged_into_user_id bigint, forum_banned boolean DEFAULT false, is_admin boolean)`;
    await sql`INSERT INTO app_users(id,wca_id,is_admin) VALUES (1,${ADMIN_WCA_IDS[0]},true),(2,${subject},true),(3,'2000TEST02',false),(4,NULL,false)`;
    await sql.unsafe(await readFile(new URL('../migrations/0436_timing_reviews.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0437_timing_reports.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0438_timing_photo_shares.sql', import.meta.url), 'utf8'));
    await sql`CREATE TABLE notifications(id serial PRIMARY KEY, user_key text, kind text, actor_key text,
      actor_name text, title text, excerpt text, link text, dedupe_key text)`;
    await sql`CREATE UNIQUE INDEX notification_key ON notifications(user_key,kind,dedupe_key) WHERE dedupe_key IS NOT NULL`;
    created = true;
  });
  afterAll(async () => {
    if (created) await sql`DROP TABLE IF EXISTS notifications, timing_photo_shares, timing_reports, timing_review_chunks, timing_reviews, app_users`;
    await sql.end();
  });
  it('requires a current WCA binding for private records, personal reports and writes', async () => {
    for (const token of ['', signSession({ uid: 4 }), signSession({ uid: 4, wcaId: subject }), signSession({ uid: 3, wcaId: subject }),
      jwt.sign({ uid: 1, wcaId: ADMIN_WCA_IDS[0], previewId: 'test' }, JWT_SECRET, { expiresIn: 60 })]) {
      for (const [method, target] of [['GET', subject], ['GET', 'report/' + subject], ['PUT', subject], ['DELETE', subject], ['GET', part + 0], ['PUT', part + 0]]) {
        const res = await request(method, target, undefined, token);
        expect(res.status).toBe(token ? 403 : 401);
        expect(res.headers.get('cache-control')).toContain('no-store');
      }
      const res = await app.request('/v1/timing-reports/' + subject, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toContain('no-store');
      expect(await res.json()).toEqual([]);
    }
  });
  it('keeps drafts separate, snapshots only approved fields and revokes images on withdrawal', async () => {
    const member = signSession({ uid: 3, wcaId: '2000TEST02' });
    const viewer = signSession({ uid: 2, wcaId: subject });
    const view = (url: string) => app.request(url, { headers: { Authorization: 'Bearer ' + viewer } });
    const report = 'report/' + subject;
    const publicPath = '/v1/timing-reports/' + subject + '/Test2026/333/f/2';
    const read = async () => (await app.request(publicPath)).json();
    const summary = async () => (await app.request('/v1/timing-reports/' + subject)).json();
    const draft = { ...entry, issues: ['touch'], rules: 'secret', recommendation: 'private',
      files: [], submitted: true, publication: { reporter: 'forged', images: true } };
    expect((await request('PUT', subject, draft, member)).status).toBe(200);
    expect(await read()).toEqual([]);
    expect(await summary()).toEqual([]);
    expect(await (await request('GET', report, undefined, viewer)).json()).toEqual([]);
    expect(await (await request('GET', report, undefined, member)).json()).toMatchObject([{ issues: ['touch'], state: 'pending' }]);
    expect(await (await request('GET', report)).json()).toEqual([]);
    expect(await (await request()).json()).toEqual([]);
    const publish = { ...draft, version: 1, publicationAction: { action: 'publish', named: false, images: false } };
    expect((await request('PUT', subject, publish, member)).status).toBe(200);
    const allowed = { compId: 'Test2026', eventId: '333', round: 'f', attempt: 2, date: entry.date,
      value: 875, start: 1, end: 526, issues: ['touch'] };
    expect(await read()).toEqual([{ ...allowed, reporter: null, images: null }]);
    expect(await (await request('GET', report)).json()).toEqual([{ ...allowed, state: 'published' }]);
    expect(await (await request('GET', report, undefined, viewer)).json()).toEqual([{ ...allowed, state: 'published' }]);
    await sql`UPDATE app_users SET wca_id=NULL WHERE id=2`;
    expect(await (await view(publicPath)).json()).toEqual([{ ...allowed, reporter: null, images: null }]);
    expect(await summary()).toEqual([{ ...allowed, state: 'published' }]);
    await sql`UPDATE app_users SET wca_id=${subject} WHERE id=2`;
    expect(await sql`SELECT user_key, actor_key, actor_name, kind FROM notifications`).toEqual([
      { user_key: ADMIN_WCA_IDS[0], actor_key: '', actor_name: '', kind: 'timing_report' }]);
    expect((await request('PUT', subject, { ...draft, version: 2, issues: ['move'] }, member)).status).toBe(200);
    expect(await read()).toEqual([{ ...allowed, reporter: null, images: null }]);
    expect(await summary()).toEqual([{ ...allowed, state: 'published' }]);
    const share = { ...draft, version: 3, publicationAction: { action: 'publish', named: true, images: true } };
    expect((await request('PUT', subject, share, member)).status).toBe(422);
    const png = await sharp({ create: { width: 10, height: 15, channels: 3, background: 'blue' } }).withMetadata().png().toBuffer();
    const captureId = crypto.randomUUID();
    const files = ['video-start-1.png', 'video-stop-526.png', 'start-1.png'].map(name =>
      ({ id: crypto.randomUUID(), name, captureId, size: png.length, mime: 'image/png' }));
    for (const f of files) expect((await request('PUT', 'files/' + f.id + '/0', png, member)).status).toBe(200);
    const mixed = [files[0], { ...files[1], captureId: crypto.randomUUID() }];
    expect((await request('PUT', subject, { ...share, files: mixed }, member)).status).toBe(422);
    expect((await request('PUT', subject, { ...share, files }, member)).status).toBe(200);
    const [published] = await read();
    expect(published).toEqual({ ...allowed, reporter: '2000TEST02', images: expect.any(String) });
    const url = '/v1/timing-reports/image/' + published.images + '/';
    for (const end of ['start', 'stop']) {
      const image = await app.request(url + end);
      expect(image.status).toBe(200);
      expect(image.headers.get('cache-control')).toContain('no-store');
      expect((await sharp(Buffer.from(await image.arrayBuffer())).metadata()).exif).toBeUndefined();
    }
    expect((await view(url + 'page')).status).toBe(400);
    expect((await request('PUT', subject, { ...draft, version: 4, files, publicationAction: { action: 'withdraw' } }, member)).status).toBe(200);
    expect(await read()).toEqual([]);
    expect(await summary()).toEqual([]);
    expect((await view(url + 'start')).status).toBe(404);
    expect(await (await request('GET', report)).json()).toEqual([]);
    expect((await request('DELETE', subject, { ...entry, version: 5 }, member)).status).toBe(200);
  });
  it('shares only selected attachments and notes until removed or withdrawn', async () => {
    const viewer = signSession({ uid: 3, wcaId: '2000TEST02' });
    const view = (url: string) => app.request('/v1/timing-reports/' + url, { headers: { Authorization: 'Bearer ' + viewer } });
    const read = async () => (await (await view(subject + '/Test2026/333/f/2')).json())[0];
    const files = ['start-1.png', 'hidden.png', 'source.mp4'].map((name, i) => ({
      id: crypto.randomUUID(), name, mime: i === 2 ? 'video/mp4' : 'image/png', size: 1,
    }));
    for (const [index, f] of files.entries()) {
      expect((await request('PUT', 'files/' + f.id + '/0', new Uint8Array([index]))).status).toBe(200);
    }
    const draft = { ...entry, files, issues: ['slide'], notes: 'shared note' };
    const publish = { action: 'publish', named: false, images: false, notes: true, fileIds: [files[0].id, files[2].id] };
    expect((await request('PUT', subject, { ...draft, publicationAction: { ...publish, fileIds: [crypto.randomUUID()] } })).status).toBe(422);
    expect((await request('PUT', subject, { ...draft, publicationAction: publish })).status).toBe(200);
    const report = await read();
    expect(report).toMatchObject({ reporter: null, notes: draft.notes, attachments: [{ mime: 'image/png' }, { mime: 'video/mp4' }] });
    for (const f of files) {
      expect(JSON.stringify(report)).not.toContain(f.id);
      expect(JSON.stringify(report)).not.toContain(f.name);
    }
    const url = 'attachment/' + report.attachments[0].reportId + '/';
    expect((await app.request('/v1/timing-reports/' + url + '0/0')).status).toBe(200);
    expect([...(new Uint8Array(await (await view(url + '1/0')).arrayBuffer()))]).toEqual([2]);
    expect((await view(url + '2/0')).status).toBe(404);
    expect((await request('PUT', subject, { ...draft, version: 1, files: files.slice(1), notes: 'private edit' })).status).toBe(200);
    expect((await view(url + '0/0')).status).toBe(404);
    const updated = await read();
    expect(updated.notes).toBe(draft.notes);
    expect(updated.attachments).toHaveLength(1);
    expect((await request('PUT', subject, { ...draft, files: files.slice(1), version: 2, publicationAction: { action: 'withdraw' } })).status).toBe(200);
    expect((await view('attachment/' + updated.attachments[0].reportId + '/0/0')).status).toBe(404);
    expect((await request('DELETE', subject, { ...entry, version: 3 })).status).toBe(200);
  });
  it('saves confirmation without a written outcome', async () => {
    const confirmed = { ...entry, state: 'confirmed', files: [], issues: ['slide', 'touch'], rules: 'A4b, A4b1', recommendation: '+4' };
    expect((await request('PUT', subject, confirmed)).status).toBe(200);
    expect(await (await request()).json()).toMatchObject([{ ...confirmed, version: 1 }]);
    expect((await request('DELETE', subject, { ...confirmed, version: 1 })).status).toBe(200);
  });
  it('keeps staging unreadable, commits both parts together, rejects stale writes and rechecks access', async () => {
    expect((await request('PUT', part + 0, new Uint8Array(REVIEW_CHUNK))).status).toBe(200);
    expect((await request('GET', part + 0)).status).toBe(404);
    expect((await request('PUT', subject, entry)).status).toBe(422);
    expect(await (await request()).json()).toEqual([]);
    expect((await request('PUT', part + 1, new Uint8Array([7,8,9]))).status).toBe(200);
    expect((await request('PUT', subject, entry)).status).toBe(200);
    expect((await request('PUT', subject, entry)).status).toBe(409);
    expect(await (await request()).json()).toMatchObject([{ ...entry, version: 1 }]);
    const member = signSession({ uid: 2, wcaId: subject });
    expect((await request('GET', part + 1, undefined, member)).status).toBe(404);
    expect(await (await request('GET', subject, undefined, member)).json()).toEqual([]);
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
  it('keeps unknown marks without frames private and out of penalty reports', async () => {
    const data = { ...entry, state: 'inconclusive', files: [], start: null, end: null, fps: null };
    expect((await request('PUT', subject, data)).status).toBe(200);
    const path = 'report/' + subject;
    expect(await (await request('GET', path)).json()).toEqual([]);
    expect(await (await request('GET', path + '?includeClear=1')).json()).toMatchObject([{ state: data.state }]);
    expect((await request('DELETE', subject, { ...data, version: 1 })).status).toBe(200);
  });
  it('privately grants only existing photos and rechecks the recipient on every read', async () => {
    await sql`INSERT INTO app_users(id) VALUES (214)`;
    const member = signSession({ uid: 214 });
    const other = signSession({ uid: 2, wcaId: subject });
    const received = async (token: string, url = 'inbox') => app.request('/v1/timing-photos/' + url,
      { headers: token ? { Authorization: 'Bearer ' + token } : {} });
    const endpoint = 'shares/photos';
    const status = async (token = owner) => (await request('GET', endpoint, undefined, token)).json();
    const image = { ...file, size: 3 };
    const video = { ...image, id: crypto.randomUUID(), mime: 'video/mp4', name: 'private.mp4' };
    const extra = { ...image, id: crypto.randomUUID() };
    for (const f of [image, video, extra]) {
      expect((await request('PUT', 'files/' + f.id + '/0', new Uint8Array([1, 2, 3]))).status).toBe(200);
    }
    const data = { ...entry, files: [image, video] };
    expect((await request('PUT', subject, data)).status).toBe(200);
    const { revision, count } = await status();
    expect(count).toBe(1);
    expect((await request('PUT', endpoint, { uid: 1, revision })).status).toBe(400);
    expect((await request('PUT', endpoint, { uid: 214, revision })).status).toBe(200);
    expect((await request('PUT', endpoint, { uid: 2, revision })).status).toBe(200);
    expect((await status()).viewers).toEqual([{ uid: 2, count: 1 }, { uid: 214, count: 1 }]);
    expect((await status(other)).viewers).toEqual([]);
    expect((await request('GET', endpoint, undefined, member)).status).toBe(403);
    expect((await request('PUT', subject, { ...data, version: 1, files: [...data.files, extra] })).status).toBe(200);
    expect((await request('PUT', endpoint, { uid: 214, revision })).status).toBe(409);
    const photos = await (await received(member)).json();
    expect(photos).toEqual([{ subject, compId: entry.compId, eventId: '333', round: 'f', attempt: 2, date: entry.date,
      value: entry.value, size: 3, mime: 'image/png', shareId: expect.any(String) }]);
    const url = 'files/' + photos[0].shareId + '/0';
    expect((await received('', url)).status).toBe(401);
    expect((await received(other, url)).status).toBe(404);
    expect((await received(member, url)).headers.get('cache-control')).toContain('no-store');
    expect((await received(member, url)).status).toBe(200);
    expect((await request('DELETE', endpoint, { uid: 214 })).status).toBe(200);
    expect((await received(member, url)).status).toBe(404);
    expect(await (await received(member)).json()).toEqual([]);
    expect(await (await received(other)).json()).toHaveLength(1);
    expect((await request('PUT', subject, { ...data, version: 2, files: [extra] })).status).toBe(200);
    expect((await status()).viewers).toEqual([]);
    expect((await request('DELETE', subject, { ...entry, version: 3 })).status).toBe(200);
  });
});
