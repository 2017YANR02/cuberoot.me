// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { fetchWcaPersonChampionshipPodiums } from '@/lib/wca-person-api';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
});

it('shares a podium request across both profile consumers and expires an empty response quickly', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const fetcher = vi.fn()
    .mockResolvedValueOnce(Response.json({ rows: [] }))
    .mockResolvedValueOnce(Response.json({ rows: [{ compId: 'WC2025' }] }));
  vi.stubGlobal('fetch', fetcher);
  const load = () => fetchWcaPersonChampionshipPodiums('2017YANR02');
  const both = Promise.all([load(), load()]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(await both).toEqual([[], []]);
  await load();
  expect(fetcher).toHaveBeenCalledTimes(1);
  vi.setSystemTime(Date.now() + 31_000);
  expect(await load()).toEqual([{ compId: 'WC2025' }]);
  vi.setSystemTime(Date.now() + 31_000);
  expect(await load()).toEqual([{ compId: 'WC2025' }]);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('isolates different people and allows a failed podium request to retry immediately', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(new Response('', { status: 503 }))
    .mockResolvedValueOnce(Response.json({ rows: [] }))
    .mockResolvedValueOnce(Response.json({ rows: [{ compId: 'WC2025' }] }));
  vi.stubGlobal('fetch', fetcher);
  const a = fetchWcaPersonChampionshipPodiums('2017YANR02');
  const b = fetchWcaPersonChampionshipPodiums('2009ZEMD01');
  await expect(a).rejects.toThrow(/503/);
  expect(await b).toEqual([]);
  expect(await fetchWcaPersonChampionshipPodiums('2017YANR02')).toEqual([{ compId: 'WC2025' }]);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
