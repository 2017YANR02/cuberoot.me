import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { checkVideoAi } from '../src/utils/forum_media_check.js';
import { articleRoutes } from '../src/routes/article.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query, withTransaction: vi.fn() }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: () => '127.0.0.1' }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async () => ({ wcaId: 'TEST', uid: 1, isAdmin: true }),
  checkRateLimit: vi.fn(), ADMIN_WCA_IDS: [],
}));
vi.mock('../src/utils/notify.js', () => ({ notify: vi.fn(), adminRecipients: vi.fn() }));
vi.mock('../src/utils/account.js', () => ({ getAccountBasicProfile: async () => null }));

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
