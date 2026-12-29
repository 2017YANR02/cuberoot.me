import { writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { checkVideoAi } from '../src/utils/forum_media_check.js';
import { articleRoutes } from '../src/routes/article.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query, withTransaction: vi.fn() }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: () => '127.0.0.1' }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  authenticateUser: async (auth?: string) => auth ? { wcaId: auth.slice(7), isAdmin: auth === 'Bearer admin' } : null,
  requireAuth: async () => ({ wcaId: 'TEST', uid: 1, isAdmin: true }),
  checkRateLimit: vi.fn(), ADMIN_WCA_IDS: [],
}));
vi.mock('../src/utils/notify.js', () => ({ notify: vi.fn(), adminRecipients: vi.fn() }));
vi.mock('../src/utils/account.js', () => ({ getAccountBasicProfile: async () => null, publicUserIdsForOwnerKeys: async () => new Map() }));

let dir: string;
let forum: typeof import('../src/routes/forum.js').forumRoutes;
beforeAll(async () => {
  const scratch = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
  await mkdir(scratch, { recursive: true });
  dir = await mkdtemp(scratch + 'forum-upload-');
  vi.stubEnv('FORUM_VIDEO_DIR', dir);
  forum = (await import('../src/routes/forum.js')).forumRoutes;
});
afterAll(async () => {
  vi.unstubAllEnvs();
  if (dir) await rm(dir, { recursive: true, force: true });
});
beforeEach(() => { query.mockReset(); });

const metadata = '{"AIGC":{"Label":"1","ProduceID":"test"}}';

it.each([true, false])('stores an independent image verdict when marked=%s', async marked => {
  query.mockResolvedValueOnce([{ id: 7 }]);
  const payload = Buffer.from(marked ? metadata : 'ordinary');
  const length = Buffer.alloc(2);
  length.writeUInt16BE(payload.length + 2);
  const bytes = Buffer.concat([Buffer.from('ffd8fffe', 'hex'), length, payload, Buffer.from('ffd9', 'hex')]);
  const aiCheck = marked ? 'marked' : 'none';
  const res = await articleRoutes.request('/article/img', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mime: 'image/jpeg', dataB64: bytes.toString('base64'), aiCheck: marked ? 'none' : 'marked' }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ id: 7, aiCheck });
  const [sql, values] = query.mock.calls[0];
  expect(sql).toContain('ai_check');
  expect(values.at(-1)).toBe(aiCheck);
});

function box(type: string, data: Buffer) {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + data.length);
  header.write(type, 4);
  return Buffer.concat([header, data]);
}

it.each([true, false])('checks the temporary upload before saving the MP4 verdict when marked=%s', async marked => {
  const mvhd = Buffer.alloc(20);
  mvhd.writeUInt32BE(1000, 12);
  mvhd.writeUInt32BE(3000, 16);
  const video = Buffer.concat([
    box('ftyp', Buffer.from('isom')), box('mdat', Buffer.from(metadata)),
    box('moov', Buffer.concat([box('mvhd', mvhd), box('udta', box('AIGC', Buffer.from(marked ? metadata : '{}')))])),
  ]);
  query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ count: 0, bytes: 0 }])
    .mockResolvedValueOnce([{ id: 8, mime: 'video/mp4', size_bytes: video.length, duration_ms: 3000 }]);
  const aiCheck = marked ? 'marked' : 'none';
  const res = await forum.request('/forum/video', {
    method: 'POST', body: new Uint8Array(video), headers: { 'X-AI-Check': marked ? 'none' : 'marked' },
  });
  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ id: 8, aiCheck });
  const [sql, values] = query.mock.calls[2];
  expect(sql).toContain('ai_check');
  expect(values.at(-1)).toBe(aiCheck);
});

it('reports a failed read separately from no marker', async () => {
  expect(await checkVideoAi(dir + '/missing.mp4', 100)).toBe('unreadable');
});

it('serves lengths and ranges of the current public video representation', async () => {
  const original = Buffer.concat([box('ftyp', Buffer.from('isom')), box('moov', box('free', Buffer.alloc(2))), box('mdat', Buffer.from('video'))]);
  await writeFile(dir + '/s.mp4', original);
  const row = { post_status: 'approved', thread_status: 'approved', id: 99, storage_key: 's.mp4', size_bytes: original.length, mime: 'video/mp4', ai_check: 'none', ai_generated: true };
  query.mockResolvedValue([row]);
  const url = '/forum/video/10000000-1111-4000-8000-111111111111?crMedia=1';
  const full = Buffer.from(await (await forum.request(url)).arrayBuffer());
  expect(full.toString()).toContain('"PropagateID":"video-99"');
  const head = await forum.request(url, { method: 'HEAD' });
  expect(head.headers.get('content-length')).toBe(String(full.length));
  expect((await head.arrayBuffer()).byteLength).toBe(0);
  const tail = await forum.request(url, { headers: { Range: 'bytes=-22' } });
  expect(tail.status).toBe(206);
  expect(Buffer.from(await tail.arrayBuffer())).toEqual(full.subarray(-22));
  row.ai_generated = false;
  const changed = await forum.request(url, { headers: { Range: 'bytes=-22', 'If-Range': '"stale"' } });
  expect(changed.status).toBe(200);
  expect(Buffer.from(await changed.arrayBuffer())).toEqual(original);
});

it('attaches the first post video to a video-only thread in the moderation queue', async () => {
  query.mockResolvedValueOnce([{ id: '43', post_id: '58', content: '', author_id: 'TEST' }])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([{ id: '99', post_id: '58', public_token: 'clip' }]);
  const res = await forum.request('/forum/review');
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ items: [{ id: 43, videos: [{ id: 99, token: 'clip' }] }] });
  expect(query.mock.calls[2][1]).toEqual([58]);
});

it.each([
  ['author', 200], ['admin', 200], ['other', 404], ['', 404],
] as const)('authorizes pending video requests for viewer "%s"', async (viewer, status) => {
  await writeFile(dir + '/pending.mp4', 'video');
  query.mockResolvedValue([{
    post_status: 'pending', thread_status: 'pending', post_author: 'author', thread_author: 'author',
    id: 98, storage_key: 'pending.mp4', size_bytes: 5, mime: 'video/mp4', ai_check: 'none', ai_generated: false,
  }]);
  const res = await forum.request('/forum/video/10000000-1111-4000-8000-111111111111', {
    headers: viewer ? { Authorization: `Bearer ${viewer}` } : {},
  });
  expect(res.status).toBe(status);
  expect(res.headers.get('cache-control')).toContain('no-store');
  if (status === 200) expect(await res.text()).toBe('video');
});
