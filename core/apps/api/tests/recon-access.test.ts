import { Hono } from 'hono';
import { beforeEach, expect, it, vi } from 'vitest';

const { db, notify } = vi.hoisted(() => ({ db: vi.fn(), notify: vi.fn() }));
vi.mock('../src/utils/notify.js', () => ({ notify, adminRecipients: () => ['admin'] }));
vi.mock('../src/db/connection.js', () => ({
  query: db,
  withTransaction: (run: (query: typeof db) => unknown) => run(db),
}));
vi.mock('../src/utils/recon_helpers.js', async original => ({
  ...await original<typeof import('../src/utils/recon_helpers.js')>(),
  optionalAuth: async (c: { req: { header: (key: string) => string | undefined } }) =>
    c.req.header('Test-Viewer') ? { wcaId: 'u7', name: 'Owner', uid: 7 } : null,
  requireAuth: async () => ({ wcaId: 'u7', name: 'Owner', uid: 7 }),
  requireAdmin: async () => ({ wcaId: 'admin', isAdmin: true }),
  checkRateLimit: vi.fn(),
}));
vi.mock('../src/utils/recon_revalidate.js', () => ({ revalidateReconPages: vi.fn() }));
import { reconRoutes } from '../src/routes/recon.js';

const app = new Hono().route('/v1', reconRoutes);
const request = (method: string, suffix: string, body: unknown) => app.request('/v1/recon' + suffix, {
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

beforeEach(() => { db.mockReset(); notify.mockClear(); });
it.each([['POST', ''], ['PUT', '/1'], ['POST', '/save-edit']])('refuses unsafe video sources in %s /recon%s', async (method, path) => {
  db.mockResolvedValue([{ id: 1, added_by_id: 'u7' }]);
  const fields = { videoUrl: 'https://example.org/video\n\njavascript:void(0)' };
  const res = await request(method, path, path === '/save-edit' ? { solveId: '1', fields } : fields);
  expect(res.status).toBe(400);
  expect(await res.text()).toContain('HTTP or HTTPS');
  expect(db.mock.calls.every(([sql]) => sql.startsWith('SELECT'))).toBe(true);
});

it.each([
  ['POST', '/comments'], ['POST', '/1/alternatives'],
  ['PUT', '/1/alternatives/0'], ['DELETE', '/1/alternatives/0'],
])('denies %s /recon%s before reading or returning another owner’s private contributions', async (method, path) => {
  db.mockResolvedValue([{ visibility: 'private', added_by_id: 'u8', alternatives: '[{"solution":"secret"}]' }]);
  const res = await request(method, path, { reconId: 1, content: 'Comment', solution: 'U' });
  expect(res.status).toBe(403);
  expect(await res.text()).not.toContain('secret');
  expect(db).toHaveBeenCalledTimes(1);
  expect(db.mock.calls[0][0]).toMatch(/SELECT .*visibility, added_by_id FROM recons .* FOR (SHARE|UPDATE)/);
});

it.each(['private', 'public'])('limits reply notifications to current viewers of a %s reconstruction', async visibility => {
  db.mockResolvedValueOnce([{ visibility, added_by_id: 'u7' }])
    .mockResolvedValueOnce([{ author_id: 'u8', parent_id: null }])
    .mockResolvedValueOnce([{ id: 12 }])
    .mockResolvedValueOnce([{ person: 'Example' }]);
  const res = await request('POST', '/comments', { reconId: 1, parentId: 11, content: 'Reply' });
  expect(res.status).toBe(200);
  const recipients = notify.mock.calls.flatMap(([notification]) => notification.recipients);
  expect(recipients).toEqual(visibility === 'private' ? ['admin'] : ['u8', 'admin']);
});

it('scopes related reconstructions to the person, event and competition and includes owner-only rows', async () => {
  db.mockResolvedValue([]);
  const res = await app.request('/v1/recon/list?related=1&event=3x3&wcaId=2017TEST01&comp=TestOpen', { headers: { 'Test-Viewer': 'owner' } });
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toContain('no-store');
  expect(db).toHaveBeenCalledWith(expect.stringContaining("event = ? AND person_id = ? AND comp_wca_id = ? AND (visibility = 'public' OR added_by_id = ?)"),
    ['3x3', '2017TEST01', 'TestOpen', 'u7']);
});
it('allows guest name lookups without leaking non-public rows or falling back to the global feed', async () => {
  db.mockResolvedValue([]);
  await app.request('/v1/recon/list?related=1&event=3x3');
  expect(db).not.toHaveBeenCalled();
  await app.request('/v1/recon/list?related=1&event=3x3&person=Example');
  expect(db).toHaveBeenCalledWith(expect.stringContaining("event = ? AND person = ? AND visibility = 'public'"), ['3x3', 'Example']);
});

it('only suggests methods and cubes from currently public solves, including for a signed-in viewer', async () => {
  db.mockResolvedValue([{ method: 'CFOP', cube: 'GAN' }, { method: 'CFOP', cube: null }]);
  for (const headers of [undefined, { 'Test-Viewer': 'owner' }]) {
    const res = await app.request('/v1/recon/method-cube-history?wcaId=u7&event=333', { headers });
    expect(db).toHaveBeenLastCalledWith(expect.stringMatching(/AND visibility = 'public' ORDER BY id DESC/), ['u7', '333']);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(await res.json()).toEqual({ methods: ['CFOP'], cubes: ['GAN'] });
  }
});
