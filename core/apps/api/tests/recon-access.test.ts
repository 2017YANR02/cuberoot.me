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
