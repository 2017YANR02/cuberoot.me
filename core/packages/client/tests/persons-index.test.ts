// @vitest-environment node
import { gzipSync } from 'node:zlib';
import { afterEach, expect, it, vi } from 'vitest';

const person = ['2023GENG02', 'Xuanyi Geng (耿暄一)', 'CN'];
const response = () => new Response(gzipSync(JSON.stringify([person])));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });

it.each(['development', 'production'])('loads the published index in %s and shares concurrent requests', async env => {
  vi.stubEnv('NODE_ENV', env);
  const fetcher = vi.fn(async () => response());
  vi.stubGlobal('fetch', fetcher);
  const index = await import('@cuberoot/shared/persons-index');
  const first = index.loadPersonsIndex();
  expect(index.loadPersonsIndex()).toBe(first);
  await first;
  expect(fetcher).toHaveBeenCalledExactlyOnceWith('https://static.cuberoot.me/stats/persons_search.json.gz');
  expect(index.searchLocalPersons('耿暄一')).toEqual([{ wcaId: person[0], name: person[1], iso2: 'CN', avatarUrl: '' }]);
  await index.loadPersonsIndex();
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('retries after a failed request instead of permanently caching the rejection', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(new Response('', { status: 404 })).mockImplementationOnce(async () => response());
  vi.stubGlobal('fetch', fetcher);
  const index = await import('@cuberoot/shared/persons-index');
  await expect(index.loadPersonsIndex()).rejects.toThrow('404');
  expect(index.isPersonsIndexReady()).toBe(false);
  await index.loadPersonsIndex();
  expect(index.searchLocalPersons('2023geng02')?.[0].name).toBe(person[1]);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('honors the same explicit local mode as other statistics', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('NEXT_PUBLIC_STATS_SOURCE', 'local');
  vi.stubGlobal('window', {});
  const fetcher = vi.fn(async () => response());
  vi.stubGlobal('fetch', fetcher);
  const index = await import('@cuberoot/shared/persons-index');
  await index.loadPersonsIndex();
  expect(fetcher).toHaveBeenCalledExactlyOnceWith('/stats/persons_search.json.gz');
});

it('retries a short download and corrupt gzip without replaying the HTTP cache', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response('abc', { headers: { 'content-length': '50' } }))
    .mockResolvedValueOnce(new Response('invalid gzip'))
    .mockResolvedValueOnce(response());
  vi.stubGlobal('fetch', fetcher);
  const index = await import('@cuberoot/shared/persons-index');
  const report = vi.fn();
  await index.loadPersonsIndex(report);
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(fetcher.mock.calls.slice(1).map(call => call[1])).toEqual([{ cache: 'reload' }, { cache: 'reload' }]);
  expect(report.mock.calls.map(call => call[0])).toMatchObject([
    { stage: 'download', attempt: 1, received: 3, expected: 50 },
    { stage: 'decompress', attempt: 2 },
  ]);
  expect(index.searchLocalPersons('耿暄一')).toHaveLength(1);
});

it('uses the persistent snapshot across reloads and retains it when a refresh fails validation', async () => {
  let saved: Response | undefined;
  const cache = {
    match: async () => saved?.clone(),
    put: vi.fn(async (_url: string, value: Response) => { saved = value; }),
  };
  vi.stubGlobal('window', { caches: { open: async () => cache } });
  const fetcher = vi.fn(async () => response());
  vi.stubGlobal('fetch', fetcher);
  await (await import('@cuberoot/shared/persons-index')).loadPersonsIndex();
  vi.resetModules();
  await (await import('@cuberoot/shared/persons-index')).loadPersonsIndex();
  expect(fetcher).toHaveBeenCalledTimes(1);
  saved!.headers.set('x-saved-at', '0');
  vi.resetModules();
  fetcher.mockImplementation(async () => new Response(gzipSync('[null]')));
  const index = await import('@cuberoot/shared/persons-index');
  const report = vi.fn();
  await index.loadPersonsIndex(report);
  expect(index.searchLocalPersons('耿暄一')).toHaveLength(1);
  await vi.waitFor(() => expect(report).toHaveBeenCalledTimes(3), { timeout: 3000 });
  expect(report.mock.calls[2][0]).toMatchObject({ stage: 'parse', cached: true, attempt: 3 });
  expect(cache.put).toHaveBeenCalledTimes(1);
  expect(index.searchLocalPersons('耿暄一')).toHaveLength(1);
});
