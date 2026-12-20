import { loadLibrarySource } from '@/lib/alg-library-cache';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
import { GET, generateStaticParams } from '@/app/api/alg/snapshot/[puzzle]/[set]/route';
import { loadAlg } from '@cuberoot/shared/alg';

afterEach(() => vi.unstubAllGlobals());
describe('public algorithm snapshots', () => {
  it('serves directly readable JSON and prebuilds large sets', async () => {
    const data = { puzzle: '3x3', set: '1lll', cases: [], source: 'public', scrapedAt: '' };
    const fetcher = vi.fn(async () => Response.json(data));
    vi.stubGlobal('fetch', fetcher);
    const response = await GET(new Request('http://localhost/api/alg/snapshot/3x3/1lll'), { params: Promise.resolve({ puzzle: '3x3', set: '1lll' }) });
    expect(response.headers.has('Content-Encoding')).toBe(false);
    expect(await response.json()).toEqual(data);
    expect(await generateStaticParams()).toContainEqual({ puzzle: '3x3', set: '1lll' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('defers missing FTO snapshots and the combined index during deployment', async () => {
    const { generateStaticParams: groups } = await import('@/app/api/alg/search-index/[group]/route');
    vi.stubEnv('NODE_ENV', 'production');
    try {
      vi.stubGlobal('fetch', async () => Response.json({ sets: [{ slug: 'tcp' }] }));
      const params = await generateStaticParams();
      expect(params).toContainEqual({ puzzle: 'fto', set: 'tcp' });
      expect(params).not.toContainEqual({ puzzle: 'fto', set: 'l2c' });
      expect(await groups()).toEqual([{ group: 'cfop' }]);
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it.each(['pll', 'oll'])('loads %s from the snapshot when the live API fails', async set => {
    const data = { puzzle: '3x3', set, cases: [], source: 'snapshot', scrapedAt: '' };
    vi.stubGlobal('fetch', async () => Response.json(data));
    const path = `/api/alg/snapshot/3x3/${set}`;
    const snapshot = await GET(new Request(`https://localhost${path}`), { params: Promise.resolve({ puzzle: '3x3', set }) });
    vi.stubGlobal('fetch', async (url: string) => {
      if (url === path) return snapshot;
      throw new TypeError('Live API unreachable');
    });
    expect(await loadLibrarySource('3x3', set)).toMatchObject({ set, source: 'snapshot' });
  });
  it('does not turn a failed upstream read into a cached empty set', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await expect(GET(new Request('http://localhost/api/alg/snapshot/3x3/oll'), { params: Promise.resolve({ puzzle: '3x3', set: 'oll' }) })).rejects.toThrow('503');
  });
  it('normalizes a snapshot through the existing shared loader', async () => {
    const loader = vi.fn(async () => ({ puzzle: '3x3', set: 'pll', cases: [], source: 'snapshot', scrapedAt: '' }));
    vi.stubGlobal('fetch', vi.fn(() => { throw new Error('unexpected network'); }));
    expect((await loadAlg('3x3', 'pll', { loader })).source).toBe('snapshot');
    expect(loader).toHaveBeenCalledTimes(1);
  });
});
