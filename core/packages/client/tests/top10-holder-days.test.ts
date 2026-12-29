// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import Top10HistoryPage from '@/components/wca-stats/Top10HistoryPage';

const History: React.FC<NonNullable<Parameters<typeof Top10HistoryPage>[0]>> = Top10HistoryPage;

vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/components/wca-stats/BarRaceChart', () => ({
  default: ({ rows }: { rows: { rankLabel: number }[] }) =>
    createElement('output', null, rows.map(row => row.rankLabel).join(',')),
}));
vi.mock('@/components/CompactSelect', () => ({ CompactSelect: () => null }));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/LangToggle', () => ({ default: () => null }));
vi.mock('@/components/EventIcon/EventIcon', () => ({ EventIcon: () => null }));
vi.mock('@/lib/top10-export', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/top10-export')>(),
  exportTop10Video: vi.fn(),
}));
vi.mock('@/lib/country-flags', () => ({ flagDataVersion: () => 0, loadFlagData: async () => 1, compFlagIso2: () => null }));
vi.mock('@/lib/comp-localize', () => ({ localizeCompName: (_id: string, name: string) => name }));

const events = [
  { d: '2026-10-01', p: 'A', v: 500, c: 'Test2026' },
  { d: '2026-10-03', p: 'B', v: 400, c: 'Test2026' },
  { d: '2026-10-04', p: 'B', v: 390, c: 'Test2026' },
];
const persons = {
  A: { name: 'Alice', country: 'China', iso2: null },
  B: { name: 'Bob', country: 'China', iso2: null },
};
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 10, 23, 59, 30));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  // Chart animation is unrelated to the clock; leave the actual minute interval running.
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    ok: true,
    json: async () => url.endsWith('/top10_history.json')
      ? { events: ['333'], eventInfo: { '333': { hasAverage: false } }, topK: 10, persons, comps: {} }
      : { single: events, persons, comps: {} },
  })));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  expect(vi.getTimerCount()).toBe(0);
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each(['', 'CN'])('updates current holder days across local midnight (%s)', async country => {
  await act(async () => root.render(createElement(History, {
    controlledEventId: '333', controlledCountry: country,
  })));
  expect(host.querySelector('.t10h-bigdate')?.textContent).toBe('2026-10-10');
  // Breaking one's own record on Oct 4 must not reset the Oct 3 start date.
  expect(host.querySelector('.t10h-holder-sub')?.textContent).toBe(`Held for 7 days`);
  await act(async () => vi.advanceTimersByTime(60_000));
  expect(host.querySelector('.t10h-bigdate')?.textContent).toBe('2026-10-11');
  expect(host.querySelector('.t10h-holder-sub')?.textContent).toBe(`Held for 8 days`);

  const slider = host.querySelector<HTMLInputElement>('.t10h-scrub')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, Date.parse('2026-10-02T00:00:00Z').toString());
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelector('.t10h-holder-name')?.textContent).toBe('Alice');
  expect(host.querySelector('.t10h-holder-sub')?.textContent).toBe(`Held for 1 days`);
  await act(async () => vi.advanceTimersByTime(86_400_000));
  expect(host.querySelector('.t10h-bigdate')?.textContent).toBe('2026-10-02');
  expect(host.querySelector('.t10h-holder-sub')?.textContent).toBe(`Held for 1 days`);
});

it('keeps the server render independent of the wall clock', () => {
  const first = renderToString(createElement(History, { controlledEventId: '333' }));
  vi.setSystemTime(new Date('2026-10-12T00:00:00Z'));
  expect(renderToString(createElement(History, { controlledEventId: '333' }))).toBe(first);
});

it('preserves ties and never relabels singles after a controlled switch', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    ok: true,
    json: async () => url.endsWith('/top10_history.json')
      ? { events: ['333'], eventInfo: { '333': { hasAverage: false } }, topK: 10, persons, comps: {} }
      : { single_r: [{ ...events[0], v: 390 }, ...events.slice(1)] },
  })));
  const render = (event: string, metric: 'single' | 'average') => act(async () => root.render(createElement(History, {
    controlledEventId: event, controlledMetric: metric, controlledMode: 'results',
  })));
  await render('333', 'single');
  expect(host.querySelector('output')?.textContent).toBe('1,1,3');
  await render('333', 'average');
  expect(host.querySelector('output')).toBeNull();
  await render('333fm', 'single');
  expect(host.querySelector('output')).toBeNull();
});

const renderHistory = (eventId: string, country?: string) =>
  act(async () => root.render(createElement(History, {
    controlledEventId: eventId, controlledCountry: country,
  })));

function stubHistoryFiles(load: (url: string, signal: AbortSignal) => Promise<Response>) {
  const files = vi.fn(load);
  vi.stubGlobal('fetch', (url: string, { signal }: RequestInit) =>
    url.endsWith('/top10_history.json')
      ? Promise.resolve(Response.json({ events: ['333', '222'], eventInfo: {}, persons, comps: {} }))
      : files(url, signal!));
  return files;
}

it('requests frames only while playing and restarts PB playback after switching through an empty event', async () => {
  stubHistoryFiles(async url => Response.json({ single: url.endsWith('333.json') ? events : [] }));
  const queue = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', vi.fn((fn: FrameRequestCallback) => {
    queue.set(++id, fn);
    return id;
  }));
  vi.stubGlobal('cancelAnimationFrame', (key: number) => queue.delete(key));
  const play = () => host.querySelector<HTMLButtonElement>('.t10h-play')!;
  await renderHistory('333');
  await act(async () => host.querySelector<HTMLButtonElement>('.t10h-speed-btn:last-child')!.click());
  expect(requestAnimationFrame).not.toHaveBeenCalled();
  await act(async () => play().click());
  expect(queue.size).toBe(1);
  await renderHistory('222');
  await act(async () => play().click());
  expect(queue.size).toBe(0);
  expect(play().disabled).toBe(true);

  await renderHistory('333');
  await act(async () => play().click());
  expect(host.querySelector('.t10h-holder-name')?.textContent).toBe('Alice');
  for (let t = 0; t <= 1100 && queue.size; t += 100) {
    const [key, fn] = [...queue][0];
    queue.delete(key);
    await act(async () => fn(t));
  }
  expect(host.querySelector('.t10h-holder-name')?.textContent).toBe('Bob');
  expect(queue.size).toBe(0);
  await act(async () => play().click());
  expect(host.querySelector('.t10h-holder-name')?.textContent).toBe('Alice');
  await act(async () => play().click());
  expect(queue.size).toBe(0);
});

it('cancels event and country requests, ignoring late responses even if the transport does not abort', async () => {
  let resolve!: (response: Response) => void;
  const slow = new Promise<Response>(res => { resolve = res; });
  const files = stubHistoryFiles(async url => url.endsWith('222.json')
    ? Response.json({ single: events }) : slow);
  await renderHistory('333');
  await renderHistory('222', 'CN');
  expect(files.mock.calls[0][1].aborted).toBe(true);
  await renderHistory('222');
  expect(files.mock.calls[1][1].aborted).toBe(true);
  await act(async () => resolve(new Response(null, { status: 404 })));
  expect(host.querySelector('.t10h-holder-name')?.textContent).toBe('Bob');
  await renderHistory('333');
  expect(files).toHaveBeenCalledTimes(4);
});

it('caches a missing country only on 404 and allows retrying transient failures', async () => {
  const files = stubHistoryFiles(async url => url.endsWith('CN.json')
    ? new Response(null, { status: 404 })
    : Response.json({ single: events, persons }));
  files.mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  await renderHistory('333', 'US');
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  await renderHistory('333', 'CN');
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(host.querySelector('[role="alert"]')).toBeNull();
  await renderHistory('333', 'US');
  expect(host.querySelector('.t10h-holder-name')?.textContent).toBe('Bob');
  await renderHistory('333', 'CN');
  expect(host.querySelector('.t10h-play:disabled')).not.toBeNull();
  expect(files).toHaveBeenCalledTimes(4);
});
