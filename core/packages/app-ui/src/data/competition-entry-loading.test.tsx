// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useCompetitionEntry } from './competition-entry';

const id = '2019TEST01';
const previous = { id: 'Previous', start_date: '2026-12-10', country: 'CN' };
const current = { id: 'Current', start_date: '2026-12-20', country: 'CN' };
const soon = { id: 'Soon', start_date: '2026-12-21', country: 'CN' };

function Entry() {
  return useCompetitionEntry(true, true, 'owner', id, 0);
}

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-20T04:00:00Z'));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function sources(source: 'live' | 'index' | 'official' | 'none') {
  const signals: AbortSignal[] = [];
  vi.stubGlobal('fetch', async (url: string, { signal }: { signal: AbortSignal }) => {
    if (url.includes('worldcubeassociation.org')) {
      signals.push(signal);
      if (source === 'official' && url.includes('/users/')) {
        return Response.json({ upcoming_competitions: [soon] });
      }
      return new Promise<Response>(() => {}); // Even a host ignoring abort must not hold the tab.
    }
    if (url.includes('/person-page?')) return Response.json({ comps: [previous] });
    if (url.includes('/person-live-results?')) return Response.json({ comps: source === 'live' ? [current] : [] });
    if (url.endsWith('/all_upcoming_comps.json')) return Response.json([current, soon]);
    if (url.endsWith('/cn_upcoming_registrations.json')) return Response.json(source === 'index' ? { Soon: [id] } : {});
    if (url.endsWith('/upcoming_comps.json')) return Response.json({ competitions: [] });
    if (url.endsWith('/schedule')) return Response.json({ schedule: { activities: [] } });
    throw new Error(url);
  });
  return signals;
}

it.each([
  ['live', 'Current?view=result'],
  ['index', 'Soon?view=schedule'],
] as const)('opens the %s match directly without waiting for either WCA endpoint', async (source, path) => {
  const signals = sources(source);
  await act(async () => root.render(<Entry />));
  expect(host.textContent).toBe('/wca/comp/' + path);
  expect(signals).toHaveLength(0);
});

it.each([
  ['official', 'Soon?view=schedule'],
  ['none', 'Previous?view=podium'],
] as const)('retains available results after a bounded official lookup (%s)', async (source, path) => {
  const signals = sources(source);
  await act(async () => root.render(<Entry />));
  expect(signals).toHaveLength(2);
  await act(async () => vi.advanceTimersByTimeAsync(800));
  expect(host.textContent).toBe('/wca/comp/' + path);
  expect(signals.every(signal => signal.aborted)).toBe(true);
});

it('cancels both fallback requests when the tab unmounts', async () => {
  const signals = sources('none');
  await act(async () => root.render(<Entry />));
  expect(signals).toHaveLength(2);
  await act(async () => root.render(null));
  expect(signals.every(signal => signal.aborted)).toBe(true);
});
