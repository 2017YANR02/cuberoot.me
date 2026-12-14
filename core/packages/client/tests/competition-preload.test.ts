// @vitest-environment jsdom
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { competitionPreload } from '@/lib/competition-preload';
import { cachedCompInfo, fetchCompInfo, watchCompInfo } from '@/lib/comp-wcif';
import { apiUrl } from '@/lib/api-base';

const id = 'FMCZhengzhou2026';
const info = {
  name: 'FMC Zhengzhou 2026', country_iso2: 'CN', start_date: '2026-12-26', end_date: '2026-12-26',
  competitor_limit: 50, cancelled_at: '', registration_open: '2026-11-14T12:00:00.000Z',
  event_change_deadline_date: '2026-12-19T12:00:00.000Z',
};
const endpoint = apiUrl('/v1/competition-info/' + id + '?v=1');

function links(path: string) {
  const head = document.createElement('head');
  const script = document.createElement('script');
  const holder = document.createElement('div');
  holder.dataset.api = 'https://api.example.org';
  holder.dataset.cities = '/stats/comp_city/';
  holder.append(script);
  // Exercise only the static shell script with a detached document.
  new Function('document', 'location', 'localStorage', competitionPreload)(
    { head, currentScript: script, createElement: document.createElement.bind(document) },
    new URL(path, 'https://example.org'), localStorage,
  );
  return [...head.querySelectorAll('link')].map(l => [l.getAttribute('href'), l.crossOrigin]);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-13T06:00:00Z'));
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it('preloads matching credentials, normalizes names, and leaves pinned and invalid requests alone', () => {
  const header = ['https://api.example.org/v1/competition-info/' + id + '?v=1&preview=1', 'anonymous'];
  expect(links('/zh/wca/comp/FMC-Zhengzhou-2026')).toEqual([header, ['/api/comp/' + id + '?v=5', 'use-credentials']]);
  expect(links('/wca/comp/' + id + '?view=result&event=333fm')).toEqual([
    header, ['/api/comp/' + id + '?v=5&only=333fm', 'use-credentials'],
  ]);
  expect(links('/zh/wca/comp/' + id + '?source=cubing')).toEqual([header]);
  expect(links('/zh/wca/comp/' + id + '?view=result&event=333%26x')).toEqual([header]);
  expect(links('/zh/wca/comp/_')).toEqual([]);
  expect(links('/zh/wca/comp/Invalid%2FId')).toEqual([]);
});

it('shares concurrent reads and reuses public data immediately while revalidating a changed deadline', async () => {
  const read = vi.fn().mockResolvedValueOnce(Response.json({ id, info }))
    .mockResolvedValueOnce(Response.json({ id, info: { ...info, event_change_deadline_date: null, cancelled_at: '2026-12-13T06:02:00Z' } }));
  vi.stubGlobal('fetch', read);
  const [a, b] = await Promise.all([fetchCompInfo(id), fetchCompInfo(id)]);
  expect(a).toEqual(b);
  expect(cachedCompInfo(id)).toMatchObject(info);
  expect(links('/zh/wca/comp/' + id)).toEqual([
    ['/stats/comp_city/CN.json', 'anonymous'], ['/api/comp/' + id + '?v=5', 'use-credentials'],
  ]);
  expect(read).toHaveBeenCalledOnce();
  expect(read.mock.calls[0][0]).toBe(endpoint);
  vi.setSystemTime(Date.now() + 301_000);
  expect(cachedCompInfo(id)).toMatchObject(info);
  expect(await fetchCompInfo(id)).toMatchObject({ cancelled_at: '2026-12-13T06:02:00Z', event_change_deadline_date: '' });
  expect(read).toHaveBeenCalledTimes(2);
});

it('does not persist stale, mismatched or rejected metadata, and never retries a rate limit via WCA', async () => {
  const read = vi.fn().mockResolvedValueOnce(Response.json({ id, info }, { headers: { 'Cache-Control': 'no-store' } }))
    .mockResolvedValueOnce(Response.json({ id: 'Wrong', info }))
    .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '60' } }));
  vi.stubGlobal('fetch', read);
  expect(await fetchCompInfo(id)).toMatchObject(info);
  expect(await fetchCompInfo(id)).toBeNull();
  expect(await fetchCompInfo(id)).toBeNull();
  expect(cachedCompInfo(id)).toBeNull();
  expect(read.mock.calls.map(call => call[0])).toEqual([endpoint, endpoint, endpoint]);
});

it('keeps old deployments usable without bypassing an authoritative missing competition', async () => {
  const read = vi.fn().mockResolvedValueOnce(Response.json({ error: 'Competition info unavailable' }, { status: 404 }))
    .mockResolvedValueOnce(new Response('404 Not Found', { status: 404 })).mockResolvedValueOnce(Response.json({ id, ...info }));
  vi.stubGlobal('fetch', read);
  expect(await fetchCompInfo(id)).toBeNull();
  expect(await fetchCompInfo(id)).toMatchObject(info);
  expect(read).toHaveBeenCalledTimes(3);
});

it('uses the directory for display only, then confirms cancellation and caches only official fields', async () => {
  const read = vi.fn()
    .mockResolvedValueOnce(Response.json({ id, provisional: true, info: { ...info, cancelled_at: undefined } }))
    .mockResolvedValueOnce(Response.json({ id, info: { ...info, cancelled_at: '2026-12-14T00:00:00Z' } }));
  vi.stubGlobal('fetch', read);
  const show = vi.fn();
  const stop = watchCompInfo(id, show);
  await vi.waitFor(() => expect(show).toHaveBeenCalledTimes(2));
  expect(read.mock.calls[0][0]).toBe(endpoint + '&preview=1');
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ provisional: true, competitor_limit: 50 }));
  expect(cachedCompInfo(id)?.provisional).toBeUndefined();
  expect(read.mock.calls[1][0]).toBe(endpoint);
  expect(cachedCompInfo(id)?.cancelled_at).toBe('2026-12-14T00:00:00Z');
  expect(show).toHaveBeenLastCalledWith(cachedCompInfo(id));
  stop();
});

it('honors the server cooldown for a stale header and cancels a delayed check on navigation', async () => {
  const read = vi.fn().mockImplementation(async () => Response.json({ id, info }, {
    headers: { 'Cache-Control': 'no-store', 'Retry-After': '30' },
  }));
  vi.stubGlobal('fetch', read);
  const show = vi.fn();
  const stop = watchCompInfo(id, show);
  await vi.advanceTimersByTimeAsync(29_999);
  expect(read).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(read).toHaveBeenCalledTimes(2);
  stop();
  const cancel = watchCompInfo(id, show);
  await vi.advanceTimersByTimeAsync(1000);
  cancel();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(read).toHaveBeenCalledTimes(3);
});

it('keeps the preview out of storage and retries a throttled confirmation only after Retry-After', async () => {
  const read = vi.fn()
    .mockResolvedValueOnce(Response.json({ id, provisional: true, info: { ...info, cancelled_at: undefined } }))
    .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '30' } }))
    .mockResolvedValueOnce(Response.json({ id, info }));
  vi.stubGlobal('fetch', read);
  const show = vi.fn();
  const stop = watchCompInfo(id, show);
  await vi.advanceTimersByTimeAsync(29_999);
  expect(show).toHaveBeenCalledOnce();
  expect(cachedCompInfo(id)).toBeNull();
  expect(read).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(read).toHaveBeenCalledTimes(3);
  expect(show).toHaveBeenLastCalledWith(cachedCompInfo(id));
  expect(cachedCompInfo(id)).toMatchObject(info);
  stop();
});

it('preserves a known cancellation during a directory preview and defers confirmation for the whole cooldown', async () => {
  const cancelled_at = new Date().toISOString();
  const read = vi.fn()
    .mockResolvedValueOnce(Response.json({ id, info: { ...info, cancelled_at } }))
    .mockResolvedValueOnce(Response.json({ id, provisional: true, info: { ...info, cancelled_at: undefined } },
      { headers: { 'Retry-After': '90' } }))
    .mockResolvedValueOnce(Response.json({ id, info }));
  vi.stubGlobal('fetch', read);
  await fetchCompInfo(id);
  await vi.advanceTimersByTimeAsync(301_000);
  const show = vi.fn();
  const stop = watchCompInfo(id, show);
  await vi.advanceTimersByTimeAsync(89_999);
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ provisional: true, cancelled_at }));
  expect(read).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(read).toHaveBeenCalledTimes(3);
  expect(show).toHaveBeenLastCalledWith(expect.objectContaining({ cancelled_at: '' }));
  stop();
});
