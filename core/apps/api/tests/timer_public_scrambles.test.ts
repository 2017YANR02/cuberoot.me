import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { wcaScramblesRoutes } from '../src/routes/wca_scrambles.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query }));
const draw = () => wcaScramblesRoutes.request(
  '/wca/scrambles/random?event=333&count=50&optimal=1&reserve=1&trainingOrg=private&trainingAssignment=private',
  { headers: { authorization: 'Bearer local-only', cookie: 'local-only', referer: 'https://local.test/private' } },
);
const upstream = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('CUBEROOT_LOCAL_DB', '1');
  vi.stubGlobal('fetch', upstream);
  query.mockReset().mockResolvedValue([{ ready: false }]);
  upstream.mockReset();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('loads real draws without forwarding request headers or extra parameters when the local mirror is absent', async () => {
  const data = { event: '333', scrambles: [{ scramble: 'R U', e: '333', ci: 'Demo' }] };
  upstream.mockResolvedValueOnce(Response.json(data));
  const result = await draw();
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toBe('no-store');
  expect(await result.json()).toEqual(data);
  expect(upstream).toHaveBeenCalledExactlyOnceWith(
    'https://api.cuberoot.me/v1/wca/scrambles/random?event=333&count=50&optimal=1&reserve=1',
    { headers: { 'User-Agent': 'CubeRoot/1.0' }, credentials: 'omit', redirect: 'error', signal: expect.any(AbortSignal) },
  );
});

it.each(['production', 'regular dev', 'local mirror'])('keeps %s draws on their own database', async mode => {
  if (mode === 'production') vi.stubEnv('NODE_ENV', 'production');
  if (mode === 'regular dev') vi.stubEnv('CUBEROOT_LOCAL_DB', undefined);
  query.mockResolvedValue([]);
  if (mode === 'local mirror') query.mockResolvedValueOnce([{ ready: true }]);
  expect((await draw()).status).toBe(404);
  expect(upstream).not.toHaveBeenCalled();
});

it('treats a confirmed miss differently from transient upstream or parsing errors', async () => {
  upstream
    .mockResolvedValueOnce(Response.json({ error: 'no scrambles for event', event: '333' }, { status: 404 }))
    .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
    .mockResolvedValueOnce(Response.json({ error: 'server error' }, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ event: '333', scrambles: [] }))
    .mockRejectedValueOnce(new Error('timeout'));
  for (const status of [404, 502, 502, 502, 502]) expect((await draw()).status).toBe(status);
});
