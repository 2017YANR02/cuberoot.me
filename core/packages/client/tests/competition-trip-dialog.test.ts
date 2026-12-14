// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import CompetitionTripDialog from '@/components/CompetitionTripDialog';
import { changeAppLanguage } from '@/i18n/i18n-client';

it.each(['development', 'production'] as const)('mounts, replans and reopens the sheet in %s without chat', async mode => {
  vi.stubEnv('NODE_ENV', mode);
  vi.stubEnv('NEXT_PUBLIC_CUBEROOT_LOCAL_DB', undefined);
  changeAppLanguage('zh');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const id = 'DongguanDecade2026';
  const requests: AbortSignal[] = [];
  const fetcher = vi.fn(async (path: string, options: RequestInit) => {
    if (requests.length >= 3) throw new Error('Repeated trip request');
    requests.push(options.signal!);
    const url = new URL(path, 'https://cuberoot.me');
    const origin = url.searchParams.get('origin');
    if (origin === '上海') return new Promise<Response>((_, reject) => {
      options.signal!.addEventListener('abort', () => reject(new Error('cancelled')), { once: true });
    });
    return Response.json({ trip: { id, origin, destination: '东莞', name: 'Dongguan Decade 2026', nameZh: '东莞十年赛2026',
      startDate: '2026-12-20', endDate: '2026-12-20', mode: 'both', address: '厚街酒店',
      rail: { hub: '虎门', checkedAt: Date.parse('2026-12-13T16:57:00Z') } }, sources: [] });
  });
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let renders = 0;
  function Parent() {
    if (++renders > 6) throw new Error('Repeated planner mount');
    const [open, setOpen] = useState(false);
    return createElement('div', null,
      createElement('button', { onClick: () => setOpen(true) }, '路线'),
      open && createElement(CompetitionTripDialog, { compId: id, initialOrigin: '上海', onClosed: () => setOpen(false),
        preview: { name: '东莞十年赛', destination: '东莞', startDate: '2026-12-20', endDate: '2026-12-20' } }));
  }
  try {
    await act(async () => root.render(createElement(Parent)));
    await act(async () => host.querySelector('button')!.click());
    const input = document.querySelector('input')!;
    expect(input.value).toBe('上海');
    expect(document.querySelector('.ct-origin button[type=submit]')).toBeNull();
    expect(document.querySelector('.ct-cities')?.textContent).toContain('上海到东莞');
    expect(document.querySelector('.ct-meta')?.textContent).toContain('2026-12-20');
    expect(document.querySelector('.ct-leg')).toBeNull();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '杭州');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => document.querySelector<HTMLButtonElement>('button[type=submit]')!.click());
    expect(requests[0].aborted).toBe(true);
    expect(document.querySelector('article')?.textContent).toContain('杭州');
    const source = document.querySelector('.ct-read-time');
    expect(source?.textContent).toBe('去哪儿时刻表 北京时间 12-14 00:57 读取');
    expect(source?.querySelector('time')?.dateTime).toBe('2026-12-14T00:57+08:00');
    expect(document.querySelector('.ct-origin button[type=submit]')).toBeNull();
    await act(async () => input.form!.requestSubmit());
    expect(fetcher).toHaveBeenCalledTimes(2);
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')!.click());
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    await act(async () => host.querySelector('button')!.click());
    expect(document.querySelector('input')?.value).toBe('上海');
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(requests[2].aborted).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(3);
    for (const [path, init] of fetcher.mock.calls) {
      if (mode === 'development') {
        expect(path).toMatch(/^\/api\/local\/competition-trip\?/);
        expect(new URL(path, 'http://localhost').searchParams.get('id')).toBe(id);
        expect(init.credentials).toBe('omit');
        expect(init.headers).toMatchObject({ 'X-Trip-Preview': '1' });
      } else expect(path).toContain('/v1/wca/comp/' + id + '/trip?');
    }
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

it('shares a pending route, reopens immediately, refreshes on demand and expires from the timetable read', async () => {
  const { cachedTrip, loadTrip, tripUrl, warmTrip } = await import('@/lib/competition-trip');
  const id = 'FMCZhengzhou2026';
  const url = tripUrl(id, '上海', 'zh');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-13T01:00:00Z'));
  const request = vi.fn(async (_url: string) => Response.json({
    trip: { id, origin: '上海', schedule: { finish: 'day' }, rail: { checkedAt: Date.now() - 20_000 } }, sources: [],
  }));
  vi.stubGlobal('fetch', request);
  try {
    const signal = new AbortController().signal;
    warmTrip(id, '上海', 'zh');
    const result = await loadTrip(url, id, signal);
    expect(cachedTrip(url)).toEqual(result);
    expect(cachedTrip(tripUrl(id, '杭州', 'zh'))).toBeUndefined();
    expect(cachedTrip(tripUrl(id, '上海', 'en'))).toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);
    await loadTrip(url, id, signal, true);
    expect(request.mock.calls[1][0]).toContain('&refresh=1');
    vi.advanceTimersByTime(40_000);
    expect(cachedTrip(url)).toBeUndefined();
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
