import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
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

it('keeps the native photo runtime out of the standalone API bundle', async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('../src/routes/timing_reviews.ts', import.meta.url))],
    platform: 'node', target: 'node22', format: 'esm', bundle: true, write: false, metafile: true,
  });
  expect(Object.keys(result.metafile.inputs).filter(path => path.includes('/node_modules/sharp/'))).toEqual([]);
  expect(result.outputFiles[0].text).not.toContain('./photo-runtime/worker.mjs');
});

// Use an empty, disposable PostgreSQL database on a private socket only.
describe.skipIf(process.env.DB_NAME !== 'timing_review_test' || process.env.DB_USER !== 'reviewtest'
  || !process.env.DB_HOST?.startsWith('/') || !process.env.JWT_SECRET)('private attempt reviews', () => {
  let created = false;
  beforeAll(async () => {
    const [db] = await sql`SELECT current_database() AS dbname, current_user AS dbuser`;
    if (db.dbname !== 'timing_review_test' || db.dbuser !== 'reviewtest') throw new Error('Expected a disposable test database');
    await sql`CREATE TABLE app_users (id bigint PRIMARY KEY, display_name text DEFAULT '', wca_id text, merged_into_user_id bigint, forum_banned boolean DEFAULT false, is_admin boolean)`;
    await sql`CREATE TABLE wca_users (wca_id text PRIMARY KEY, name text)`;
    await sql`CREATE TABLE user_blocks (blocker_user_id bigint, blocked_user_id bigint)`;
    await sql`INSERT INTO app_users(id,wca_id,is_admin) VALUES (1,${ADMIN_WCA_IDS[0]},true),(2,${subject},true),(3,'2000TEST02',false),(4,NULL,false)`;
    await sql.unsafe(await readFile(new URL('../migrations/0436_timing_reviews.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0437_timing_reports.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0438_timing_photo_shares.sql', import.meta.url), 'utf8'));
    await sql.unsafe(await readFile(new URL('../migrations/0439_timing_review_shares.sql', import.meta.url), 'utf8'));
    await sql`CREATE TABLE notifications(id serial PRIMARY KEY, user_key text, kind text, actor_key text,
      actor_name text, title text, excerpt text, link text, dedupe_key text)`;
    await sql`CREATE UNIQUE INDEX notification_key ON notifications(user_key,kind,dedupe_key) WHERE dedupe_key IS NOT NULL`;
    created = true;
  });
  afterAll(async () => {
    if (created) await sql`DROP TABLE IF EXISTS user_blocks, wca_users, notifications, timing_review_shares, timing_photo_shares, timing_reports, timing_review_chunks, timing_reviews, app_users`;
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
  it('hides frame measurements from guests and unrelated members while revealing them to owner, shared viewers and super admins', async () => {
    const member = signSession({ uid: 3, wcaId: '2000TEST02' });
    const other = '2001OPEN01';
    const url = '/v1/timing-reports/' + other + '/attempts';
    const data = { ...entry, files: [], issues: ['touch'], rules: 'private', recommendation: '+2' };
    const base = { reporter: null, issues: [], compId: entry.compId, eventId: entry.eventId, round: entry.round, value: entry.value, date: entry.date };
    const save = async (changes: object, token = owner) =>
      expect((await request('PUT', other, { ...data, ...changes }, token)).status).toBe(200);
    await save({ attempt: 1, state: 'clear', issues: [] });
    await save({ attempt: 1, state: 'inconclusive', start: null, end: null, issues: [] }, member);
    await save({ attempt: 2 });
    await save({ attempt: 3, state: 'inconclusive', start: null, end: null, issues: [] });
    await save({ attempt: 4, start: null, end: null, issues: [] });
    const hiddenRows = [
      { ...base, attempt: 1, start: null, end: null, state: 'clear' },
      { ...base, attempt: 2, start: null, end: null, state: 'suspected', issues: ['touch'] },
      { ...base, attempt: 3, start: null, end: null, state: 'inconclusive' },
    ];
    const visibleRows = [
      { ...base, fps: entry.fps, attempt: 1, start: 1, end: 526, state: 'clear' },
      { ...base, fps: entry.fps, attempt: 2, start: 1, end: 526, state: 'suspected', issues: ['touch'] },
      { ...base, fps: null, attempt: 3, start: null, end: null, state: 'inconclusive' },
    ];
    for (const token of ['', member, jwt.sign({ uid: 1, wcaId: ADMIN_WCA_IDS[0], previewId: 'test' }, JWT_SECRET, { expiresIn: 60 })]) {
      const response = await app.request(url, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(hiddenRows);
    }
    expect(await (await app.request(url, { headers: { Authorization: 'Bearer ' + owner } })).json()).toEqual(visibleRows);
    await sql`INSERT INTO timing_review_shares(owner_user_id, viewer_user_id) VALUES (1, 3)`;
    expect(await (await app.request(url, { headers: { Authorization: 'Bearer ' + member } })).json()).toEqual(visibleRows);
    await sql`DELETE FROM timing_review_shares WHERE owner_user_id=1 AND viewer_user_id=3`;
    await save({ attempt: 2, end: 531, publicationAction: { action: 'publish', named: false, images: false } }, member);
    expect(await (await app.request(url)).json()).toEqual([hiddenRows[0], hiddenRows[1], hiddenRows[2]]);
    expect(await (await app.request(url, { headers: { Authorization: 'Bearer ' + owner } })).json()).toEqual([visibleRows[0], { ...visibleRows[1], end: 531 }, visibleRows[2]]);
    await sql`DELETE FROM notifications WHERE title=${other}`;
    await sql`DELETE FROM timing_reviews WHERE subject_id=${other}`;
  });
  it('shows measured facts only to authorized viewers before submission, keeps edits current and never includes private free text', async () => {
    const member = signSession({ uid: 3, wcaId: '2000TEST02' });
    const draft = { ...entry, issues: ['earlyStop'], a6cPenalty: 'DNF', files: [], seconds: 8.75, method: 'fps',
      notes: 'personal', outcome: 'internal', rules: 'custom', recommendation: 'private', publication: { reporter: 'forged' } };
    const url = '/v1/timing-reports/' + subject;
    const read = async (token = '') => (await app.request(url + '/Test2026/333/f/2', token ? { headers: { Authorization: 'Bearer ' + token } } : {})).json();
    const summary = async (token = '') => (await app.request(url, token ? { headers: { Authorization: 'Bearer ' + token } } : {})).json();
    const facts = { compId: 'Test2026', eventId: '333', round: 'f', attempt: 2, date: entry.date, value: 875,
      start: 1, end: 526, issues: ['earlyStop'], a6cPenalty: 'DNF', state: 'suspected', reporter: null };
    const publicFacts = { ...facts, start: null, end: null };
    expect((await request('PUT', subject, draft, member)).status).toBe(200);
    expect(await read()).toEqual([publicFacts]);
    expect(await read(owner)).toEqual([{ ...facts, fps: 60, seconds: 8.75, method: 'fps' }]);
    expect(await read(member)).toEqual([{ ...facts, fps: 60, seconds: 8.75, method: 'fps' }]);
    expect(await summary()).toEqual([publicFacts]);
    expect(await (await request('GET', 'report/' + subject)).json()).toEqual([facts]);
    expect(await (await request('GET', 'report/' + subject, undefined, signSession({ uid: 2, wcaId: subject }))).json()).toEqual([publicFacts]);
    expect(await (await request()).json()).toEqual([]);
    const publish = { action: 'publish', named: true, screenshots: false };
    expect((await request('PUT', subject, { ...draft, version: 1, publicationAction: publish }, member)).status).toBe(200);
    expect(await summary()).toEqual([{ ...publicFacts, reporter: '2000TEST02' }]);
    expect(await summary(owner)).toEqual([{ ...facts, reporter: '2000TEST02' }]);
    expect(await sql`SELECT user_key, actor_key, actor_name, kind FROM notifications`).toEqual([
      { user_key: ADMIN_WCA_IDS[0], actor_key: '', actor_name: '', kind: 'timing_report' }]);
    const [legacy] = await sql`UPDATE timing_reports SET start_png='old',stop_png='old',
      snapshot=snapshot || '{"notes":"legacy","attachments":[{"id":"private"}]}'::jsonb RETURNING id`;
    expect((await app.request('/v1/timing-reports/image/' + legacy.id + '/start')).status).toBe(404);
    expect((await app.request('/v1/timing-reports/attachment/' + legacy.id + '/0/0')).status).toBe(404);
    expect(await read()).toEqual([{ ...publicFacts, reporter: '2000TEST02' }]);
    expect(await read(owner)).toEqual([{ ...facts, reporter: '2000TEST02', fps: 60, seconds: 8.75, method: 'fps' }]);
    expect((await request('PUT', subject, { ...draft, version: 2, end: 530, publicationAction: { action: 'withdraw' } }, member)).status).toBe(200);
    expect(await summary()).toEqual([publicFacts]);
    expect(await summary(owner)).toEqual([{ ...facts, end: 530 }]);
    expect((await request('DELETE', subject, { ...entry, version: 3 }, member)).status).toBe(200);
    expect(await summary()).toEqual([]);
  });
  it('controls reporter and screenshots independently, never sharing uploads or replacement captures', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEAQH/69Kb5QAAAABJRU5ErkJggg==', 'base64');
    const captureId = crypto.randomUUID();
    const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
    const jpeg = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex');
    const bytes = [webp, jpeg, png, png, png, png, webp];
    const files = ['video-start-1.webp', 'video-stop-526.jpg', 'start-1.png', 'stop-526.png', 'private.png', 'source.mp4', 'video-stop-526.webp']
      .map((name, i) => ({ id: crypto.randomUUID(), captureId: i === 6 ? undefined : captureId, name, size: bytes[i].length,
        mime: name.endsWith('mp4') ? 'video/mp4' : name.endsWith('webp') ? 'image/webp' : name.endsWith('jpg') ? 'image/jpeg' : 'image/png' }));
    for (const [i, f] of files.entries()) expect((await request('PUT', 'files/' + f.id + '/0', bytes[i])).status).toBe(200);
    const data = { ...entry, issues: ['slide'], files };
    const read = async () => (await (await app.request('/v1/timing-reports/' + subject + '/Test2026/333/f/2')).json())[0];
    const visibility = (named: boolean, screenshots: boolean) => ({ action: 'visibility', named, screenshots });
    for (const unsafe of [{ notes: true }, { fileIds: [files[4].id] }]) {
      expect((await request('PUT', subject, { ...data, publicationAction: { ...visibility(true, true), ...unsafe } })).status).toBe(400);
    }
    let version = 0;
    let previous = '';
    for (const [named, screenshots] of [[false,false], [false,true], [true,true], [true,false], [false,true]]) {
      expect((await request('PUT', subject, { ...data, version: version++, publicationAction: visibility(named, screenshots) })).status).toBe(200);
      const report = await read();
      expect(report.reporter).toBe(named ? ADMIN_WCA_IDS[0] : null);
      expect(report.issues).toEqual(['slide']);
      expect(report).not.toHaveProperty('notes');
      expect(report).not.toHaveProperty('files');
      if (previous) expect((await app.request(previous + 'start')).status).toBe(404);
      if (!screenshots) { expect(report.screenshots).toBeUndefined(); continue; }
      expect(report.screenshots.slots).toEqual(['start','stop','page-start','page-stop']);
      previous = '/v1/timing-reports/image/' + report.screenshots.id + '/';
      for (const slot of report.screenshots.slots) {
        const response = await app.request(previous + slot);
        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toContain('no-store');
        const i = report.screenshots.slots.indexOf(slot);
        expect(response.headers.get('content-type')).toBe(files[i].mime);
        expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes[i]);
      }
      for (const file of files) expect((await app.request(previous + file.id)).status).toBe(404);
    }
    expect((await request('PUT', subject, { ...data, version: version++, files: files.slice(1) })).status).toBe(200);
    expect((await app.request(previous + 'start')).status).toBe(404);
    expect((await read()).screenshots).toBeUndefined();
    expect((await request('DELETE', subject, { ...entry, version })).status).toBe(200);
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
  it('keeps unknown marks without frames out of penalty reports', async () => {
    const data = { ...entry, state: 'inconclusive', files: [], start: null, end: null, fps: null };
    expect((await request('PUT', subject, data)).status).toBe(200);
    const path = 'report/' + subject;
    expect(await (await request('GET', path)).json()).toEqual([]);
    expect(await (await request('GET', path + '?includeClear=1')).json()).toMatchObject([{ state: data.state }]);
    expect((await request('DELETE', subject, { ...data, version: 1 })).status).toBe(200);
  });
  it('finds recipients by public identities and excludes unavailable accounts', async () => {
    await sql`INSERT INTO app_users(id,display_name,wca_id,forum_banned) VALUES
      (514,'小风','2000DEMO01',false),(515,'小风514',NULL,false),(516,'小风',NULL,true),(517,'小风',NULL,false)`;
    await sql`INSERT INTO wca_users VALUES ('2000DEMO01','Xiaofeng Li (李晓峰)')`;
    await sql`INSERT INTO user_blocks VALUES (517,1)`;
    const path = 'shares/search';
    const search = async (query: string) => (await request('POST', path, { query })).json();
    const result = { uid: 514, name: '小风', wcaId: '2000DEMO01', wcaName: 'Xiaofeng Li (李晓峰)' };
    for (const term of ['514', 'CubeRoot ID 514', '小风', '李晓', 'xiaofeng', '2000demo01']) {
      expect((await search(term))[0]).toEqual(result);
    }
    expect(await search('小风')).toHaveLength(2);
    expect(await search('%')).toEqual([]);
    expect(await search(ADMIN_WCA_IDS[0])).toEqual([]);
    expect((await request('POST', path, { query: '514' }, '')).status).toBe(401);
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
  it('requires explicit ongoing consent and revokes access to past and future media and notes together', async () => {
    const viewer = signSession({ uid: 4 });
    const other = signSession({ uid: 2, wcaId: subject });
    const get = (url = 'inbox?ongoing=1', token = viewer) => app.request('/v1/timing-photos/' + url,
      { headers: { Authorization: 'Bearer ' + token } });
    const inbox = async () => (await get()).json();
    const endpoint = 'shares/photos';
    const status = async () => (await request('GET', endpoint)).json();
    const image = { ...file, size: 3, id: crypto.randomUUID() };
    const video = { ...image, id: crypto.randomUUID(), mime: 'video/mp4', name: 'private.mp4' };
    const upload = async (id: string) => {
      expect((await request('PUT', 'files/' + id + '/0', new Uint8Array([1, 2, 3]))).status).toBe(200);
    };
    await upload(image.id);
    await upload(video.id);
    const data = { ...entry, files: [image, video] };
    expect((await request('PUT', subject, data)).status).toBe(200);
    const { revision } = await status();
    expect((await request('PUT', endpoint, { uid: 4, revision })).status).toBe(200);
    expect((await inbox()).reviews).toEqual([]);
    expect((await request('PUT', endpoint, { uid: 4 })).status).toBe(400);
    expect((await request('PUT', endpoint, { uid: 4, scope: 'ongoing' })).status).toBe(200);
    expect((await status()).viewers).toEqual([{ uid: 4, ongoing: true, count: 1 }]);
    const { photos, reviews } = await inbox();
    expect(photos).toEqual([]);
    expect(reviews).toEqual([{ subject, compId: entry.compId, eventId: '333', round: 'f', attempt: 2,
      date: entry.date, value: entry.value, notes: 'private', files: [image, video].map(f => ({
        grantId: expect.any(String), fileId: f.id, size: 3, mime: f.mime,
      })) }]);
    const grant = reviews[0].files[1].grantId;
    const media = (id: string) => 'media/' + grant + '/' + id + '/0';
    expect((await get(media(video.id))).status).toBe(200);
    expect((await get(media(video.id), other)).status).toBe(404);
    const extra = { ...image, id: crypto.randomUUID() };
    await upload(extra.id);
    expect((await get(media(extra.id))).status).toBe(404);
    const next = '2000TEST03';
    expect((await request('PUT', next, { ...entry, files: [], notes: 'new' })).status).toBe(200);
    expect((await inbox()).reviews).toContainEqual(expect.objectContaining({ subject: next, notes: 'new', files: [] }));
    expect((await request('PUT', next, { ...entry, version: 1, files: [extra], notes: 'updated' })).status).toBe(200);
    expect((await inbox()).reviews).toContainEqual(expect.objectContaining({ subject: next, notes: 'updated' }));
    const target = 'inbox?ongoing=1&person=' + subject + '&attempt=Test2026%7C333%7Cf%7C2';
    expect(await (await get(target)).json()).toEqual({ photos, reviews });
    expect(await (await get(target, other)).json()).toEqual({ photos: [], reviews: [] });
    expect(await (await get(target.slice(0, -1) + '1')).json()).toEqual({ photos: [], reviews: [] });
    expect((await get(media(extra.id))).status).toBe(200);
    expect((await request('DELETE', endpoint, { uid: 4 })).status).toBe(200);
    expect(await inbox()).toEqual({ photos: [], reviews: [] });
    expect((await get(media(video.id))).status).toBe(404);
    expect((await get(media(extra.id))).status).toBe(404);
    expect((await request('DELETE', subject, { ...entry, version: 1 })).status).toBe(200);
    expect((await request('DELETE', next, { ...entry, version: 2 })).status).toBe(200);
  });
});
