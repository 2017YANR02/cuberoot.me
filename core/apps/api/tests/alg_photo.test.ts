import { Hono } from 'hono';
import sharp from 'sharp';
import { expect, it, vi } from 'vitest';
import { cubePhotoFixture } from '@cuberoot/shared/testing/cube-photo';
import fixture from '@cuberoot/shared/testing/cube-photo-algs';
import { apiCors } from '../src/api_cors.js';
import { algPhotoRoutes } from '../src/routes/alg_photo.js';
import { readAlgSet } from '../src/routes/alg_sets.js';

vi.mock('../src/routes/alg_sets.js', () => ({ readAlgSet: vi.fn() }));
const app = new Hono().use('*', apiCors).route('/v1', algPhotoRoutes);
const origin = 'https://example.org';
const upload = (body: Uint8Array<ArrayBuffer>, query = '', type = 'image/png') =>
  app.request('/v1/alg/photo' + query, { method: 'POST', headers: { origin, 'Content-Type': type }, body });

it('accepts a cross-origin photo and returns only the requested verified match', async () => {
  vi.mocked(readAlgSet).mockResolvedValue(fixture.libraries.pll);
  const body = await sharp(Buffer.from(cubePhotoFixture(true, 0.1, fixture.states.pll).svg)).png().toBuffer();
  const res = await upload(new Uint8Array(body), '?sets=pll');
  expect(res.status).toBe(200);
  expect(res.headers.get('Cache-Control')).toBe('no-store');
  expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  expect(res.headers.has('Access-Control-Allow-Credentials')).toBe(false);
  expect(await res.json()).toMatchObject({ status: 'ok', results: [
    { set: 'pll', status: 'found', match: { alg: expect.any(String), href: expect.stringMatching(/^\/alg\/3x3\/pll\//) } },
  ] });
  expect(readAlgSet).toHaveBeenCalledWith('3x3', 'pll');
});

it('limits public preflight to the photo route and rejects invalid inputs before recognition', async () => {
  const options = { method: 'OPTIONS', headers: { origin, 'Access-Control-Request-Method': 'POST' } };
  expect((await app.request('/v1/alg/photo', options)).headers.get('Access-Control-Allow-Origin')).toBe('*');
  expect((await app.request('/v1/alg/sets', options)).headers.has('Access-Control-Allow-Origin')).toBe(false);
  const bad = new Uint8Array([1]);
  expect((await upload(bad, '', 'image/svg+xml')).status).toBe(415);
  expect(await (await upload(bad, '?sets=unknown')).json()).toEqual({ error: 'invalid_sets' });
  expect(await (await upload(bad, '?sets=cll,ls1')).json()).toEqual({ error: 'incompatible_sets' });
  expect(await (await upload(bad)).json()).toEqual({ error: 'invalid_image' });
  expect((await upload(new Uint8Array(1024 * 1024 + 1))).status).toBe(413);
});
