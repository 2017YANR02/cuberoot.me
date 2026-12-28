import { Hono } from 'hono';
import { beforeEach, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => vi.fn());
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

beforeEach(() => db.mockReset());
it.each([['POST', ''], ['PUT', '/1'], ['POST', '/save-edit']])('refuses unsafe video sources in %s /recon%s', async (method, path) => {
  db.mockResolvedValue([{ id: 1, added_by_id: 'u7' }]);
  const fields = { videoUrl: 'https://example.org/video\n\njavascript:void(0)' };
  const res = await request(method, path, path === '/save-edit' ? { solveId: '1', fields } : fields);
  expect(res.status).toBe(400);
  expect(await res.text()).toContain('HTTP or HTTPS');
  expect(db.mock.calls.every(([sql]) => sql.startsWith('SELECT'))).toBe(true);
});
