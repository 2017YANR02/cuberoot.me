// @vitest-environment jsdom
import { act, createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCompSchedule, getCachedCompSchedule, prefetchCompSchedule } from '@/lib/comp-schedule';
import ScheduleView from '@/app/[lang]/wca/comp/[slug]/ScheduleView';
import CompPoster from '@/app/[lang]/wca/comp/[slug]/CompPoster';

beforeEach(() => localStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('competition schedule preloading', () => {
  it('shares an in-flight request with the view and reuses its cached result', async () => {
    const schedule = { venues: [], activities: [], rounds: {} };
    let release!: (response: unknown) => void;
    const fetchMock = vi.fn(() => new Promise(resolve => { release = resolve; }));
    vi.stubGlobal('fetch', fetchMock);

    const preload = prefetchCompSchedule('ConcurrentSchedule2026');
    const view = fetchCompSchedule('ConcurrentSchedule2026');
    const calendar = fetchCompSchedule('ConcurrentSchedule2026');
    expect(fetchMock).toHaveBeenCalledOnce();
    release({ ok: true, json: async () => ({ schedule }) });
    await expect(preload).resolves.toEqual(schedule);
    await expect(view).resolves.toEqual(schedule);
    await expect(calendar).resolves.toEqual(schedule);
    await expect(fetchCompSchedule('ConcurrentSchedule2026')).resolves.toEqual(schedule);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('uses the warm schedule and only persists it when opened', async () => {
    const schedule = { venues: [], activities: [], rounds: {} };
    const request = vi.fn(async () => Response.json({ schedule }));
    vi.stubGlobal('fetch', request);
    await expect(prefetchCompSchedule('WarmSchedule2026')).resolves.toEqual(schedule);
    expect(getCachedCompSchedule('WarmSchedule2026')).toEqual(schedule);
    expect(getCachedCompSchedule('OtherSchedule2026')).toBeNull();
    expect(localStorage.length).toBe(0);
    await expect(fetchCompSchedule('WarmSchedule2026')).resolves.toEqual(schedule);
    expect(localStorage.length).toBe(1);
    await expect(prefetchCompSchedule('WarmSchedule2026')).resolves.toEqual(schedule);
    expect(request).toHaveBeenCalledOnce();
  });

  it('does not extend the 24-hour lifetime when opening a prefetched schedule', async () => {
    vi.useFakeTimers();
    const schedule = { venues: [], activities: [], rounds: {} };
    const request = vi.fn(async () => Response.json({ schedule }));
    vi.stubGlobal('fetch', request);
    await prefetchCompSchedule('Expiry2026');
    vi.advanceTimersByTime(23 * 3600_000);
    await expect(fetchCompSchedule('Expiry2026')).resolves.toEqual(schedule);
    expect(request).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(3600_001);
    expect(getCachedCompSchedule('Expiry2026')).toBeNull();
    await expect(fetchCompSchedule('Expiry2026')).resolves.toEqual(schedule);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('renders a warmed table immediately and never shows it for another competition', async () => {
    const schedule = { venues: [], rounds: {}, activities: [{
      id: 1, name: 'Lunch', activityCode: 'other-lunch', roomName: 'Main Hall',
      startTime: '2026-12-12T04:00:00Z', endTime: '2026-12-12T05:00:00Z',
    }] };
    const request = vi.fn().mockResolvedValueOnce(Response.json({ schedule }))
      .mockResolvedValueOnce(Response.json({ schedule: null }));
    vi.stubGlobal('fetch', request);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    await prefetchCompSchedule('TableSchedule2026');
    const host = document.createElement('div');
    const root = createRoot(host);
    const render = (slug: string) => flushSync(() => root.render(createElement(ScheduleView, {
      slug, tz: 'Asia/Shanghai', isZh: true, compName: slug, view: 'table', detailsExpanded: true,
    })));
    try {
      await act(async () => {
        render('TableSchedule2026');
        expect(host.textContent).toContain('Main Hall');
        expect(host.querySelector('th.sched-col-cutoff')?.textContent).toBeTruthy();
        expect(host.querySelector('a[href="#sched-cutoff"]')).toBeNull();
        expect(host.textContent).toContain('12:00');
        expect(request).toHaveBeenCalledOnce();
        render('OtherTable2026');
        expect(host.textContent).not.toContain('Main Hall');
      });
      expect(request).toHaveBeenCalledTimes(2);
    } finally {
      await act(async () => root.unmount());
    }
  });

  it('never fetches full WCIF on a failed prefetch, but allows an interactive retry', async () => {
    const request = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json({}, { status: 502 }))
      .mockResolvedValueOnce(Response.json({ schedule: { startDate: '2026-01-01', numberOfDays: 1, venues: [] } }));
    vi.stubGlobal('fetch', request);
    await expect(prefetchCompSchedule('FallbackSchedule2026')).resolves.toBeNull();
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toContain('/v1/wca/comp/FallbackSchedule2026/schedule');
    await expect(fetchCompSchedule('FallbackSchedule2026')).resolves.toMatchObject({ startDate: '2026-01-01' });
    expect(request).toHaveBeenCalledTimes(3);
    expect(request.mock.calls[2][0]).toContain('/competitions/FallbackSchedule2026/wcif/public');
  });

  it('does not cache an unavailable schedule and can retry later', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ schedule: null }) }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchCompSchedule('MissingSchedule2026')).resolves.toBeNull();
    await expect(fetchCompSchedule('MissingSchedule2026')).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([429, 503])('recovers an open schedule once after a prefetch HTTP %i', async status => {
    vi.useFakeTimers();
    const id = `BusySchedule${status}`;
    const schedule = { venues: [], rounds: {}, activities: [{
      id: 1, name: 'Lunch', activityCode: 'other-lunch', roomName: 'Recovered Hall',
      startTime: '2026-12-12T04:00:00Z', endTime: '2026-12-12T05:00:00Z',
    }] };
    const request = vi.fn()
      .mockResolvedValueOnce(Response.json({}, { status, headers: { 'Retry-After': '20' } }))
      .mockResolvedValueOnce(Response.json({ schedule }));
    vi.stubGlobal('fetch', request);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    await prefetchCompSchedule(id);
    await vi.advanceTimersByTimeAsync(5000);
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      const selector = fetchCompSchedule(id);
      await act(async () => root.render(createElement(ScheduleView, {
        slug: id, tz: 'Asia/Shanghai', isZh: true, compName: id, view: 'table', detailsExpanded: true,
      })));
      await act(async () => vi.advanceTimersByTimeAsync(14_999));
      expect(host.querySelector('.sched-empty')).toBeNull();
      expect(request).toHaveBeenCalledOnce();
      await act(async () => vi.advanceTimersByTimeAsync(1));
      expect(host.textContent).toContain('Recovered Hall');
      await expect(selector).resolves.toEqual(schedule);
      expect(request).toHaveBeenCalledTimes(2);
      expect(request.mock.calls[1][0]).toBe(request.mock.calls[0][0]);
    } finally {
      await act(async () => root.unmount());
    }
  });

  it('does not schedule a speculative retry or retry for a closed tab', async () => {
    vi.useFakeTimers();
    const request = vi.fn(async () => Response.json({}, { status: 503 }));
    vi.stubGlobal('fetch', request);
    await prefetchCompSchedule('PreviewOnly2026');
    const controller = new AbortController();
    const opened = fetchCompSchedule('ThenClosed2026', controller.signal);
    await vi.advanceTimersByTimeAsync(1000);
    controller.abort();
    await vi.advanceTimersByTimeAsync(120_000);
    await expect(opened).resolves.toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('shows a temporary error immediately for a long cooldown without shortening it', async () => {
    vi.useFakeTimers();
    const slug = 'LongScheduleDelay2026';
    const request = vi.fn(async () => Response.json({}, { status: 429, headers: { 'Retry-After': '120' } }));
    vi.stubGlobal('fetch', request);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    await prefetchCompSchedule(slug);
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(createElement(ScheduleView, {
        slug, tz: 'Asia/Shanghai', isZh: false, compName: slug, view: 'table', detailsExpanded: true,
      })));
      expect(host.querySelector('.sched-empty[role="alert"]')?.textContent).toMatch(/稍后重试|try again later/);
      await act(async () => vi.advanceTimersByTimeAsync(119_999));
      await expect(prefetchCompSchedule(slug)).resolves.toBeNull();
      expect(request).toHaveBeenCalledOnce();
    } finally {
      await act(async () => root.unmount());
    }
  });

  it.each([503, 502])('stops after one shared lightweight retry even on HTTP %i', async status => {
    vi.useFakeTimers();
    const request = vi.fn().mockResolvedValueOnce(Response.json({}, { status: 429 }))
      .mockResolvedValueOnce(Response.json({}, { status }));
    vi.stubGlobal('fetch', request);
    const id = `RetryFailure${status}`;
    const loaded = Promise.all([fetchCompSchedule(id), fetchCompSchedule(id)]);
    await vi.advanceTimersByTimeAsync(120_000);
    await expect(loaded).resolves.toEqual([null, null]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).toBe(request.mock.calls[0][0]);
  });

  it.each([429, 503])('keeps HTTP %i Retry-After across a prefetch and tab switches', async status => {
    vi.useFakeTimers();
    const id = `PrefetchRetry${status}`;
    const schedule = { venues: [], activities: [], rounds: {} };
    const request = vi.fn()
      .mockResolvedValueOnce(Response.json({}, { status, headers: { 'Retry-After': '60' } }))
      .mockResolvedValueOnce(Response.json({ schedule }));
    vi.stubGlobal('fetch', request);
    await prefetchCompSchedule(id);
    await expect(fetchCompSchedule(id)).resolves.toBeNull();
    await vi.advanceTimersByTimeAsync(59_999);
    await expect(prefetchCompSchedule(id)).resolves.toBeNull();
    expect(request).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    await expect(fetchCompSchedule(id)).resolves.toEqual(schedule);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('keeps requests for different competitions independent', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => ({ ok: true, json: async () => ({ schedule: null }) }));
    vi.stubGlobal('fetch', fetchMock);
    await Promise.all([fetchCompSchedule('ScheduleA2026'), fetchCompSchedule('ScheduleB2026')]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('ScheduleA2026/schedule');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('ScheduleB2026/schedule');
  });
});

it('refits the poster when a time-zone change joins two days into one column', async () => {
  const schedule = { venues: [], rounds: {}, activities: [15, 16].map((hour, i) => ({
    id: i + 1, name: 'Round', activityCode: '333-r' + (i + 1), roomName: 'Main',
    startTime: `2027-03-01T${hour}:00:00Z`, endTime: `2027-03-01T${hour}:15:00Z`,
  })) };
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ schedule })));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (tz: string) => act(async () => root.render(createElement(CompPoster, {
    slug: 'ZoneChange2027', compName: 'Public Schedule', compIso2: '', info: null, isZh: false, tz,
  })));
  // Two-column rows have too little width at the default scale. The same text
  // fits in one column, so the new layout should discard its old shrink factor.
  const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    return this.closest('.comp-poster-days--grid') ? 100 : 200;
  });
  const scroll = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return 150 * (parseFloat(this.closest<HTMLElement>('.comp-poster-days')?.style.fontSize ?? '') || 1);
  });
  try {
    await render('Asia/Shanghai');
    expect(host.querySelectorAll('.comp-poster-day')).toHaveLength(2);
    expect(host.textContent).toContain('00:00-00:15');
    const days = host.querySelector<HTMLElement>('.comp-poster-days')!;
    expect(parseFloat(days.style.fontSize)).toBeLessThan(1);
    await render('UTC');
    expect(host.querySelectorAll('.comp-poster-day')).toHaveLength(1);
    expect(days.style.fontSize).toBe('');
    expect(host.textContent).toContain('16:00-16:15');
  } finally {
    width.mockRestore();
    scroll.mockRestore();
    await act(async () => root.unmount());
  }
});

it('clears the previous poster on navigation, retries a failure and uses the competition date for the offset', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-01T12:00:00Z'));
  const initial = { venues: [], rounds: {}, activities: [{
    id: 1, name: 'Round', activityCode: '333-r1', roomName: 'Main',
    startTime: '2027-01-01T01:00:00Z', endTime: '2027-01-01T01:15:00Z',
  }] };
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ schedule: initial }))
    .mockResolvedValueOnce(Response.json({}, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ schedule: { ...initial, startDate: '2027-07-01', activities: [] } }));
  vi.stubGlobal('fetch', request);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (slug: string) => flushSync(() => root.render(createElement(CompPoster, {
    slug, compName: slug, compIso2: '', info: null, isZh: false, tz: 'Antarctica/McMurdo',
  })));
  try {
    await act(async () => render('JanuaryPoster2027'));
    expect(host.querySelector('.comp-poster-day')).not.toBeNull();
    expect(host.textContent).toContain('UTC+13');
    await act(async () => {
      render('JulyPoster2027');
      expect(host.querySelector('.comp-poster-day')).toBeNull();
      expect(host.querySelector<HTMLButtonElement>('.comp-poster-action-btn')?.disabled).toBe(true);
    });
    const retry = host.querySelector<HTMLButtonElement>('[role="alert"] button');
    expect(retry).not.toBeNull();
    await act(async () => retry!.click());
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain('UTC+12');
    expect(host.querySelector<HTMLButtonElement>('.comp-poster-action-btn')?.disabled).toBe(false);
    expect(request.mock.calls[2][0]).toContain('JulyPoster2027');
  } finally {
    await act(async () => root.unmount());
  }
});

it('retries the open schedule in place after a failed request', async () => {
  const schedule = { venues: [], rounds: {}, activities: [{
    id: 1, name: 'Lunch', activityCode: 'other-lunch', roomName: 'Recovered Hall',
    startTime: '2026-12-12T04:00:00Z', endTime: '2026-12-12T05:00:00Z',
  }] };
  const request = vi.fn().mockResolvedValueOnce(Response.json({}, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ schedule }));
  vi.stubGlobal('fetch', request);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(ScheduleView, {
      slug: 'RetrySchedule2026', tz: 'Asia/Shanghai', isZh: false, compName: 'Retry',
      view: 'table', detailsExpanded: true,
    })));
    const retry = host.querySelector<HTMLButtonElement>('[role="alert"] button');
    expect(retry).not.toBeNull();
    await act(async () => retry!.click());
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain('Recovered Hall');
    expect(request).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => root.unmount());
  }
});
