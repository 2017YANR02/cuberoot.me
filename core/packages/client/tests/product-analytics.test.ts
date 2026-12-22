// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const auth = vi.hoisted(() => ({ owner: '', marker: '', access: null as string | null }));
const network = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth-store', () => ({ getOwnerKey: () => auth.owner, getSessionToken: () => auth.marker, getRolePreview: () => null, useAuthUser: () => null }));
vi.mock('@/lib/web-session', () => ({ peekWebAccessToken: (marker: string) => marker.startsWith('web-session:') ? auth.access : marker || null, subscribeWebSession: () => () => {} }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: network }));
vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
import { analyticsEntryTarget, analyticsNavigate, analyticsSnapshot, flushAnalytics, initializeAnalytics, trackAnalytics, trackPageInteraction, stopAnalytics, trackFeatureUse } from '@/lib/product-analytics';
import { observeAnalyticsEntries, isContentInteraction } from '@/components/ProductAnalytics';
import { HOME_ANALYTICS_LAYOUT, algAnalyticsRouteLabel, analyticsPage, validAnalyticsEvent } from '@cuberoot/shared/product-analytics';

it('reports algorithm sets separately while keeping unknown slugs generic', () => {
  expect(analyticsPage('/zh/alg/3x3')).toEqual({ route: '/alg/3x3', feature: 'algdb' });
  expect(analyticsPage('/alg/3x3/oll')).toEqual({ route: '/alg/3x3/oll', feature: 'algdb' });
  expect(analyticsPage('/en/alg/3x3/pll/ua?x=1')).toEqual({ route: '/alg/3x3/pll/:detail', feature: 'algdb' });
  expect(analyticsPage('/alg/3x3/zbll/u/12')).toEqual({ route: '/alg/3x3/zbll/:detail', feature: 'algdb' });
  // Static catalog pages keep their own rows; unknown slugs never become route values.
  expect(analyticsPage('/alg/3x3/cross')?.route).toBe('/alg/3x3/cross');
  expect(analyticsPage('/alg/3bld/comm')?.route).toBe('/alg/3bld/comm');
  expect(analyticsPage('/alg/3x3/private-slug')).toEqual({ route: '/alg/:detail', feature: 'algdb' });
  expect(analyticsPage('/alg/unknown/oll')).toEqual({ route: '/alg/:detail', feature: 'algdb' });
  expect(algAnalyticsRouteLabel('/alg/3x3/oll')).toEqual({ zh: '3x3 OLL', en: '3x3 OLL' });
  expect(algAnalyticsRouteLabel('/alg/3x3/pll/:detail')?.zh).toBe('3x3 PLL 情况与练习');
  expect(algAnalyticsRouteLabel('/alg/:detail')).toBeNull();
  const event = {
    id: '00000000-0000-4000-8000-000000000001', viewId: '00000000-0000-4000-8000-000000000002',
    name: 'web.page_view', occurredAt: new Date().toISOString(), feature: 'algdb',
    language: 'zh', deviceClass: 'mobile', entryPoint: 'direct',
  };
  for (const route of ['/alg/3x3', '/alg/3x3/oll', '/alg/3x3/oll/:detail', '/alg/:detail']) expect(validAnalyticsEvent({ ...event, route })).toBe(true);
  for (const route of ['/alg/3x3/private-slug', '/alg/3x3/:detail', '/alg/3x3/oll/ua']) expect(validAnalyticsEvent({ ...event, route })).toBe(false);
});

it('counts in-content interactions on pages without <main>, but not global chrome or links', () => {
  document.body.innerHTML = `<div data-analytics-content><div class="page-notice-wrap" data-analytics-disabled="true"><button id="notice"></button></div>
    <header><button id="head"></button></header><table><tr><td id="cell"><button id="tab"></button></td></tr></table><a id="link" href="/x"><span id="inner"></span></a></div>
    <div id="outside"><button id="pet"></button></div>`;
  const el = (id: string) => document.getElementById(id);
  expect(isContentInteraction(el('tab'))).toBe(true);
  expect(isContentInteraction(el('cell'))).toBe(true);
  for (const id of ['notice', 'head', 'inner', 'pet']) expect(isContentInteraction(el(id))).toBe(false);
  document.body.innerHTML = '';
});

it('accepts old open-page and current layout events during a rollout, but rejects unknown layouts', () => {
  const event = {
    id: '00000000-0000-4000-8000-000000000001', viewId: '00000000-0000-4000-8000-000000000002',
    name: 'web.entry_click', occurredAt: new Date().toISOString(), route: '/', feature: 'home',
    language: 'zh', deviceClass: 'desktop', entryPoint: 'direct', entryId: 'memo', placement: 'train', position: 3,
  };
  expect(validAnalyticsEvent({ ...event, layoutVersion: HOME_ANALYTICS_LAYOUT })).toBe(true);
  expect(validAnalyticsEvent({ ...event, layoutVersion: 'home-2026-11-03' })).toBe(true);
  expect(validAnalyticsEvent({ ...event, layoutVersion: 'unknown' })).toBe(false);
});

describe('default browser analytics', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_PRODUCT_ANALYTICS_DEV', '1');
    localStorage.clear(); sessionStorage.clear(); auth.owner = ''; auth.marker = ''; auth.access = null;
    network.mockReset(); network.mockImplementation(async () => new Response(JSON.stringify({ enabled: true }), { status: 200 }));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });
  afterEach(() => { stopAnalytics(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); document.body.innerHTML = ''; });

  it.each([
    { feature: 'algdb', paths: ['/alg', '/alg/3x3/pll', '/alg/3x3/pll/ua'], action: 'alg_play' as const },
    { feature: 'recon', paths: ['/recon', '/recon/2796'], action: 'recon_play' as const },
  ])('attributes $feature list-to-detail use to the original home entry', async ({ feature, paths, action }) => {
    vi.useFakeTimers(); await initializeAnalytics(); analyticsNavigate('/');
    analyticsEntryTarget(feature, 'main', 1);
    paths.forEach(analyticsNavigate);
    trackFeatureUse(action); trackFeatureUse(action);
    // Deferred operations must retain their source even if navigation happens first.
    analyticsNavigate('/timer'); await flushAnalytics();
    const events = network.mock.calls.flatMap(call => JSON.parse(call[1].body).events);
    const uses = events.filter(e => e.name === 'web.feature_use');
    expect(uses).toHaveLength(1);
    expect(uses[0]).toMatchObject({ action, entryPoint: 'home', sourceViewId: events[0].viewId, sourcePlacement: 'main', sourcePosition: 1 });
    expect(uses[0].viewId).not.toBe(events[0].viewId);
  });

  it.each(['/timer', '/account'])('ends entry attribution after visiting %s', async path => {
    vi.useFakeTimers(); await initializeAnalytics(); analyticsNavigate('/');
    analyticsEntryTarget('algdb', 'main', 1); analyticsNavigate('/alg');
    analyticsNavigate(path); analyticsNavigate('/alg/3x3/pll/ua'); trackFeatureUse('alg_play');
    await flushAnalytics();
    const use = network.mock.calls.flatMap(call => JSON.parse(call[1].body).events).find(e => e.name === 'web.feature_use');
    expect(use.sourceViewId).toBeUndefined();
    expect(use.entryPoint).not.toBe('home');
  });

  it('uses the latest explicit entry and preserves search attribution across details', async () => {
    vi.useFakeTimers(); await initializeAnalytics(); analyticsNavigate('/');
    analyticsEntryTarget('algdb', 'main', 1); analyticsNavigate('/alg');
    analyticsEntryTarget('algdb', 'search', 2); analyticsNavigate('/alg/3x3');
    analyticsNavigate('/alg/3x3/pll/ua'); trackFeatureUse('alg_play'); await flushAnalytics();
    const events = network.mock.calls.flatMap(call => JSON.parse(call[1].body).events);
    expect(events.find(e => e.name === 'web.feature_use')).toMatchObject({entryPoint:'search', sourceViewId:events[1].viewId, sourcePlacement:'search', sourcePosition:2});
  });

  it('expires attribution after 30 minutes even when the session remains active', async () => {
    vi.useFakeTimers(); await initializeAnalytics(); analyticsNavigate('/');
    analyticsEntryTarget('algdb', 'main', 1); analyticsNavigate('/alg');
    vi.setSystemTime(Date.now() + 20 * 60_000); analyticsNavigate('/alg/3x3/pll');
    vi.setSystemTime(Date.now() + 10 * 60_000); trackFeatureUse('alg_play'); await flushAnalytics();
    const use = network.mock.calls.flatMap(call => JSON.parse(call[1].body).events).find(e => e.name === 'web.feature_use');
    expect(use).toMatchObject({entryPoint:'internal'});
    expect(use.sourceViewId).toBeUndefined();
  });

  it('collects anonymous activity by default; normalizes URLs and deduplicates use', async () => {
    await initializeAnalytics();
    expect(analyticsSnapshot().enabled).toBe(true);
    expect(network).toHaveBeenCalledTimes(0);

    analyticsNavigate('/zh/timer?secret=private'); analyticsNavigate('/zh/timer?secret=other');
    vi.useFakeTimers();
    trackFeatureUse('timer_solve'); trackFeatureUse('timer_solve'); trackFeatureUse('sim_move');
    await vi.advanceTimersByTimeAsync(0);
    await flushAnalytics();
    const batch = JSON.parse(network.mock.calls.find(call => String(call[0]).endsWith('/events'))![1].body);
    expect(batch.events.map((e: { name: string }) => e.name)).toEqual(['web.page_view', 'web.feature_use']);
    expect(batch.events[0].route).toBe('/timer');
    expect(JSON.stringify(batch)).not.toContain('private');
    stopAnalytics(); network.mockClear(); trackFeatureUse('timer_solve'); await flushAnalytics();
    expect(network).toHaveBeenCalledTimes(0);
  });

  it('retries identical IDs without permanently disabling collection after transient rejection', async () => {
    await initializeAnalytics(); analyticsNavigate('/timer');
    network.mockResolvedValueOnce(new Response('', { status: 503 }));
    await flushAnalytics();
    const first = JSON.parse(network.mock.calls.at(-1)![1].body);
    vi.useFakeTimers(); vi.setSystemTime(Date.now() + 16_000);
    network.mockResolvedValueOnce(new Response('', { status: 403 }));
    await flushAnalytics();
    expect(JSON.parse(network.mock.calls.at(-1)![1].body)).toEqual(first);
    expect(analyticsSnapshot().enabled).toBe(true);
  });

  it('does not transfer anonymous events to a signed-in account', async () => {
    await initializeAnalytics();
    analyticsNavigate('/timer');
    auth.owner = 'u1'; auth.marker = 'fixture';
    network.mockClear(); await flushAnalytics();
    expect(network).toHaveBeenCalledTimes(0);
    await initializeAnalytics();
    expect(network).toHaveBeenCalledTimes(0);
    expect(analyticsSnapshot().enabled).toBe(true);
  });

  it('defers core-operation telemetry and contains collector failures', async () => {
    await initializeAnalytics(); analyticsNavigate('/timer');
    network.mockClear(); vi.useFakeTimers();
    const uuid = vi.spyOn(crypto, 'randomUUID').mockImplementation(() => { throw new Error('collector unavailable'); });
    try {
      // Neither UUID generation nor networking runs in the operation's call stack.
      expect(() => trackFeatureUse('timer_solve')).not.toThrow();
      expect(uuid).toHaveBeenCalledTimes(0); expect(network).toHaveBeenCalledTimes(0);
      await vi.advanceTimersByTimeAsync(0);
      expect(uuid).toHaveBeenCalledTimes(1);
      expect(analyticsSnapshot().enabled).toBe(true);
    } finally { uuid.mockRestore(); }
  });

  it('aborts a stalled background request without affecting product state', async () => {
    await initializeAnalytics(); analyticsNavigate('/timer');
    vi.useFakeTimers();
    network.mockImplementationOnce((_path, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal!.addEventListener('abort', () => reject(new Error('timed out')), { once: true });
    }));
    const pending = flushAnalytics();
    await vi.advanceTimersByTimeAsync(8000);
    await expect(pending).resolves.toBeUndefined();
    expect(analyticsSnapshot().enabled).toBe(true);
  });

  it('never initiates session refresh for background status or events', async () => {
    auth.owner = 'u1'; auth.marker = 'web-session:uncached-fixture';
    await initializeAnalytics();
    expect(network).toHaveBeenCalledTimes(0);
    network.mockClear(); analyticsNavigate('/timer'); await flushAnalytics();
    expect(network).toHaveBeenCalledTimes(0);
    expect(analyticsSnapshot().enabled).toBe(true);
    auth.access = 'refreshed-fixture'; await flushAnalytics();
    expect(network).toHaveBeenCalledTimes(1);
    expect(JSON.parse(network.mock.calls[0][1].body).events[0].route).toBe('/timer');
  });

  it('requires continuous visible exposure and excludes editor/admin regions', async () => {
    await initializeAnalytics(); analyticsNavigate('/');
    document.body.innerHTML = '<div data-analytics-placement="main"><a data-analytics-entry="timer" href="/timer">Timer</a></div><div data-analytics-placement="tool" data-analytics-disabled="true"><a data-analytics-entry="sim">Sim</a></div>';
    let notify: IntersectionObserverCallback;
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) { notify = callback; }
      observe() {} unobserve() {} disconnect() {}
    });
    vi.useFakeTimers();
    const cleanup = observeAnalyticsEntries();
    const target = document.querySelector('a')!;
    const entry = (element: Element, ratio: number): IntersectionObserverEntry => ({ target: element, intersectionRatio: ratio, isIntersecting: ratio > 0,
      boundingClientRect: element.getBoundingClientRect(), intersectionRect: element.getBoundingClientRect(), rootBounds: null, time: 0 });
    const visibility = (ratio: number) => notify!([entry(target, ratio)], {} as IntersectionObserver);
    visibility(0.6); vi.advanceTimersByTime(600); visibility(0.4); vi.advanceTimersByTime(1000);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange')); visibility(1); vi.advanceTimersByTime(1000);
    await flushAnalytics();
    expect(JSON.parse(network.mock.calls.at(-1)![1].body).events).toHaveLength(1);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange')); vi.advanceTimersByTime(1000);
    notify!([entry(document.querySelectorAll('a')[1]!, 1)], {} as IntersectionObserver);
    vi.advanceTimersByTime(1000); await flushAnalytics();
    expect(JSON.parse(network.mock.calls.at(-1)![1].body).events.map((e: { name: string }) => e.name)).toEqual(['web.entry_impression']);
    cleanup();
  });
  it('drains all queued batches, including an in-flight batch when leaving', async () => {
    await initializeAnalytics(); analyticsNavigate('/timer');
    let finish!: (response: Response) => void;
    network.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const pending = flushAnalytics();
    for (let i = 0; i < 45; i++) trackAnalytics('web.page_engaged');
    await flushAnalytics(true);
    finish(new Response('{}', { status: 202 })); await pending;
    expect(network.mock.calls.map(call => JSON.parse(call[1].body).events.length)).toEqual([1, 20, 20, 5]);
    expect(network.mock.calls.slice(1).every(call => call[1].keepalive)).toBe(true);
  });

  it('keeps a completed operation on its original page across navigation and hiding', async () => {
    vi.useFakeTimers();
    await initializeAnalytics(); analyticsNavigate('/timer'); trackFeatureUse('timer_solve');
    analyticsNavigate('/sim');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    await flushAnalytics(true); await vi.runAllTimersAsync();
    const events = network.mock.calls.flatMap(call => JSON.parse(call[1].body).events);
    expect(events.filter(e => e.name === 'web.feature_use')).toEqual([expect.objectContaining({route:'/timer',action:'timer_solve'})]);
  });

  it('records interaction separately from successful operations on any public feature', async () => {
    await initializeAnalytics(); analyticsNavigate('/calc'); trackPageInteraction(); trackPageInteraction();
    await flushAnalytics();
    expect(JSON.parse(network.mock.calls[0][1].body).events.map((e: {name:string}) => e.name)).toEqual(['web.page_view', 'web.feature_interaction']);
  });

  it('respects browser privacy signals and excludes private routes', async () => {
    Object.defineProperty(navigator, 'doNotTrack', {configurable:true, value:'1'});
    await initializeAnalytics(); analyticsNavigate('/timer'); await flushAnalytics();
    expect(network).not.toHaveBeenCalled();
    Object.defineProperty(navigator, 'doNotTrack', {configurable:true, value:undefined});
    await initializeAnalytics(); analyticsNavigate('/account'); trackPageInteraction(); await flushAnalytics();
    expect(network).not.toHaveBeenCalled();
  });

  it('resumes the current page in a new session after 30 minutes idle', async () => {
    vi.useFakeTimers(); await initializeAnalytics(); analyticsNavigate('/timer'); trackPageInteraction(); await flushAnalytics();
    const first = JSON.parse(network.mock.calls[0][1].body);
    vi.setSystemTime(Date.now() + 31 * 60_000); trackPageInteraction(); await flushAnalytics();
    const next = JSON.parse(network.mock.calls[1][1].body);
    expect(next.sessionId).not.toBe(first.sessionId);
    expect(next.events.map((e: {name:string}) => e.name)).toEqual(['web.page_view','web.feature_interaction']);
  });

});
