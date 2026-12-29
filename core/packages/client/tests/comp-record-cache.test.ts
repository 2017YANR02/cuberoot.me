// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchRecordsSummary, loadCompRecordsDetail, resetCompRecordsCache } from '@/lib/comp-records';
import { useCompRecordEntries } from '@/app/[lang]/wca/comp/_components/use_calendar_data';

afterEach(() => {
  resetCompRecordsCache();
  vi.unstubAllGlobals();
});

it('shares requests, releases failed detail and malformed summary loads and caches recovery', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response('', { status: 503 }))
    .mockResolvedValueOnce(Response.json({ Open: [] }))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json({ Open: 'WR' }));
  vi.stubGlobal('fetch', fetcher);
  const first = loadCompRecordsDetail();
  expect(loadCompRecordsDetail()).toBe(first);
  await expect(first).rejects.toThrow('503');
  await expect(loadCompRecordsDetail()).resolves.toEqual({ Open: [] });
  await expect(loadCompRecordsDetail()).resolves.toEqual({ Open: [] });
  await expect(fetchRecordsSummary()).rejects.toThrow();
  await expect(fetchRecordsSummary()).resolves.toEqual({ Open: 'WR' });
  expect(fetcher).toHaveBeenCalledTimes(4);
});

it('resolves the current competition even when an old modal request completes last', async () => {
  let release!: (response: Response) => void;
  const old = new Promise<Response>(resolve => { release = resolve; });
  vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(old)
    .mockResolvedValueOnce(Response.json({ B: [{ n: 'Betty' }], C: [{ n: 'Carl' }] })));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const paints: string[] = [];
  function Entries({ id }: { id: string }) {
    const names = useCompRecordEntries(id).map(entry => entry.n).join(',');
    paints.push(id + names);
    return names;
  }
  const open = (id: string) => act(async () => root.render(createElement(Entries, { id })));
  try {
    await open('A');
    resetCompRecordsCache();
    await open('B');
    expect(host.textContent).toBe('Betty');
    await act(async () => release(Response.json({ A: [{ n: 'Alice' }] })));
    expect(host.textContent).toBe('Betty');
    await open('C');
    expect(host.textContent).toBe('Carl');
    expect(paints).not.toContain('CBetty');
  } finally {
    await act(async () => root.unmount());
  }
});
