// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { fetchStudentMetadata, fetchWcaPersonResults, fetchWcaPersonChampionshipPodiums } from '@/lib/wca-person-api';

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

it('limits active student reads, deduplicates IDs, retains DNF-only events and releases large bundles', async () => {
  let active = 0, peak = 0;
  const fetcher = vi.fn(async () => {
    peak = Math.max(++active, peak);
    await new Promise(resolve => setTimeout(resolve, 2));
    active--;
    return Response.json({
      profile: { person: { country_iso2: 'CN' }, personal_records: { '333': { single: { best: 999 } } } },
      results: [{ event_id: '333', best: 999 }, { event_id: '444', best: -1 }],
    });
  });
  vi.stubGlobal('fetch', fetcher);
  const ids = Array.from({length: 24}, (_, i) => '2017TEST' + String(i).padStart(2, '0'));
  const signal = new AbortController().signal;
  const rows = await fetchStudentMetadata([...ids, ids[0]], signal);
  expect(fetcher).toHaveBeenCalledTimes(24);
  expect(peak).toBe(4);
  expect(rows.size).toBe(24);
  expect(rows.get(ids[0])).toEqual({
    countryIso2: 'CN', competedEventIds: ['333','444'], personalRecords: { '333': { single: { best: 999 } } },
  });
  await fetchStudentMetadata([ids[0]], signal);
  expect(fetcher).toHaveBeenCalledTimes(25);
});

it('stops dispatching and skips fallback reads after leaving the student manager', async () => {
  const controller = new AbortController();
  const fetcher = vi.fn(async () => new Response('', { status: 404 }));
  vi.stubGlobal('fetch', fetcher);
  const pending = fetchStudentMetadata(['a','b','c','d','e','f','g'], controller.signal);
  controller.abort();
  expect((await pending).size).toBe(0);
  expect(fetcher).toHaveBeenCalledTimes(4);
});

it('retries the mirror immediately after both it and the official results service fail', async () => {
  let recovered = false;
  const fetcher = vi.fn(async (url: string) => recovered && url.includes('/v1/wca/person-page?')
    ? Response.json({ profile: {}, results: [{ best: 455 }] })
    : new Response('', { status: 503 }));
  vi.stubGlobal('fetch', fetcher);
  await expect(fetchWcaPersonResults('2020TEST99')).rejects.toThrow('503');
  recovered = true;
  expect(await fetchWcaPersonResults('2020TEST99')).toEqual([{ best: 455 }]);
});
