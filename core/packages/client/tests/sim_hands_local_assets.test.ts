// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Readable } from 'node:stream';

const { stat, createReadStream } = vi.hoisted(() => ({
  stat: vi.fn(),
  createReadStream: vi.fn(),
}));

vi.mock('node:fs/promises', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return { ...actual, stat };
});
vi.mock('node:fs', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return { ...actual, createReadStream };
});

import { GET, HEAD } from '@/app/sim/hands/[...slug]/route';

const context = (relative: string) => ({ params: Promise.resolve({ slug: relative.split('/') }) });
const request = (relative: string, search = '', method = 'GET') =>
  new Request(`http://localhost:3000/sim/hands/${relative}${search}`, { method });

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'development');
  stat.mockReset().mockRejectedValue(Object.assign(new Error('ENOENT'), { code: 'ENOENT' }));
  createReadStream.mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); });

describe('local sim hand assets', () => {
  it('redirects missing local MANO/SMPL-X assets to static.cuberoot.me in development, preserving query and HEAD', async () => {
    for (const [relative, search, method] of [
      ['mano/right.mano.json', '?v=5', 'GET'],
      ['mano/left.mano.json', '?v=5', 'HEAD'],
      ['smplx/onepiece.smplx.json', '?v=1', 'GET'],
      ['smplx/fullbody.smplx.json', '?v=1', 'GET'],
    ] as const) {
      const handler = method === 'HEAD' ? HEAD : GET;
      const response = await handler(request(relative, search, method), context(relative));
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(`https://static.cuberoot.me/sim/hands/${relative}${search}`);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('prefers locally converted files under public/sim/hands/ when present', async () => {
    const payload = '{"format":"cuberoot-mano-hand@4"}';
    stat.mockResolvedValue({ isFile: () => true, size: Buffer.byteLength(payload) });
    createReadStream.mockImplementation(() => Readable.from([Buffer.from(payload)]));

    const getRes = await GET(request('mano/right.mano.json', '?v=5'), context('mano/right.mano.json'));
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(getRes.headers.get('content-length')).toBe(String(Buffer.byteLength(payload)));
    expect(getRes.headers.get('cache-control')).toBe('no-store');
    expect(await getRes.text()).toBe(payload);

    const headRes = await HEAD(request('mano/right.mano.json', '?v=5', 'HEAD'), context('mano/right.mano.json'));
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('content-length')).toBe(String(Buffer.byteLength(payload)));
    expect(await headRes.text()).toBe('');
  });

  it('rejects unknown paths and is disabled in production', async () => {
    for (const relative of ['../secrets.json', 'mano/other.json', 'smplx/raw.npz']) {
      expect((await GET(request(relative), context(relative))).status).toBe(404);
    }
    vi.stubEnv('NODE_ENV', 'production');
    expect((await GET(request('mano/right.mano.json', '?v=5'), context('mano/right.mano.json'))).status).toBe(404);
  });
});
