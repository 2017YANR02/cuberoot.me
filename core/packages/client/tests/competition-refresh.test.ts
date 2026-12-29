// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useCompetitionRecheck, useCompetitionWindow } from '@/app/[lang]/wca/comp/[slug]/useCompetitionRecheck';
import { normalizeLiveRound, useWcaLiveStream, type WcaLiveRoundUpdate } from '@/hooks/useWcaLiveStream';
import { type CompetitionSnapshot, acceptCompetitionSnapshot, competitionWindow, readChangedCompetition, retryDelayMs } from '@/lib/competition-refresh';

vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('@/lib/competition-access', () => ({
  CompetitionVerificationRequired: class extends Error {},
  competitionFetch: (...args: Parameters<typeof fetch>) => fetch(...args),
}));

const slug = 'Competition2026';
const request = vi.fn<typeof fetch>();
const accept = vi.fn();
const denied = vi.fn();
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-11T11:59:00Z'));
  vi.stubGlobal('fetch', request.mockReset());
  accept.mockClear();
  denied.mockClear();
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const data = { slug, source: 'wca', fetchedAt: 10, firstRoundAt: Date.parse('2026-12-11T12:00:00Z'), endDate: '2026-12-12' };
function Probe() {
  const { upcoming, past } = useCompetitionWindow(data);
  useCompetitionRecheck(data, false, !upcoming && !past, accept, denied);
  return null;
}

it('does not start while waiting for the first round or after the last local competition day', async () => {
  expect(competitionWindow({ endDate: '2026-12-04' }, Date.now()).past).toBe(true);
  expect(competitionWindow({ endDate: '2026-12-11' }, Date.now()).past).toBe(false);
  request.mockResolvedValueOnce(Response.json({ ...data, fetchedAt: 15, hasResults: false }));
  request.mockResolvedValueOnce(Response.json({ ...data, fetchedAt: 20, hasResults: true }));
  request.mockResolvedValueOnce(Response.json({ ...data, fetchedAt: 20, resultsByRound: { '333:1': [{}] } }));
  await act(async () => root.render(createElement(Probe)));
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(request).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toBe('/api/comp/Competition2026?v=5&only=status');
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(request).toHaveBeenCalledTimes(3);
  expect(accept).toHaveBeenCalledWith(expect.objectContaining({ fetchedAt: 20 }));
});

it('reuses a complete legacy response and discards outdated or wrong-competition snapshots', async () => {
  const previous = { ...data, stale: true };
  const current = { ...data, resultsByRound: { '333:1': [{}] }, fetchedAt: 40 };
  for (const body of [current, { ...current, fetchedAt: 9 }, { ...current, slug: 'Other2026' }]) {
    request.mockResolvedValueOnce(Response.json(body));
    const result = await readChangedCompetition('/api/comp/Competition2026?v=5', previous, true, new AbortController().signal);
    expect(result).toEqual(body === current ? current : null);
  }
  expect(request).toHaveBeenCalledTimes(3);
});

it('catches the first results shortly after opening, including a pending backend refresh', async () => {
  const start = Date.now();
  const seen: number[] = [];
  request.mockImplementation(async () => {
    const elapsed = Date.now() - start;
    seen.push(elapsed);
    return Response.json(elapsed < 75_000 ? { ...data, stale: true } :
      { ...data, fetchedAt: 25, resultsByRound: { '333:1': [{}] } });
  });
  await act(async () => root.render(createElement(Probe)));
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(seen).toEqual([70_000, 80_000]);
  expect(accept).toHaveBeenCalledTimes(1);
});

it('limits rapid stale retries and returns to the regular polling interval', async () => {
  const start = Date.now();
  const seen: number[] = [];
  request.mockImplementation(async () => {
    seen.push(Date.now() - start);
    return Response.json({ ...data, stale: true });
  });
  await act(async () => root.render(createElement(Probe)));
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  await act(async () => vi.advanceTimersByTimeAsync(160_000));
  expect(seen).toEqual([70_000, 80_000, 100_000, 160_000, 220_000]);
  expect(accept).not.toHaveBeenCalled();
});

it('honors status Retry-After even when a newer snapshot changes the effect dependencies', async () => {
  function Checking({ version }: { version: number }) {
    useCompetitionRecheck({ ...data, fetchedAt: version, stale: true }, false, true, accept, denied);
    return null;
  }
  request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '60' } }));
  request.mockResolvedValueOnce(Response.json({ ...data, fetchedAt: 35, resultsByRound: { '333:1': [{}] } }));
  await act(async () => root.render(createElement(Checking, { version: 10 })));
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  await act(async () => root.render(createElement(Checking, { version: 20 })));
  await act(async () => vi.advanceTimersByTimeAsync(59_999));
  expect(request).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(accept).toHaveBeenCalledWith(expect.objectContaining({ fetchedAt: 35 }));
});

const round = { eventId: '333', roundTypeId: 'f', liveId: '53' };
const update: WcaLiveRoundUpdate = {
  ...round, snapshot: { id: '53', fetchedAt: 11, format: { id: 'a' }, finished: false, active: true,
    results: [41, 42].map(id => ({ id: String(id), best: 700, average: null,
      singleRecordTag: null, averageRecordTag: null, attempts: [{ result: 700 }],
      person: { id: String(id + 10), wcaId: null, country: { iso2: 'US' }, name: 'Entrant' } })) },
};
it('preserves newcomers without WCA IDs and allocates different numbers for new entrants', () => {
  const existing = { number: 7, name: 'Entrant', region: 'us', wcaid: '', livePersonId: '51' };
  const first = normalizeLiveRound(update, { '7': existing }, []);
  expect(first.rows.map(r => r.n)).toEqual([7, 8]);
  const next = normalizeLiveRound(update, first.users, []);
  expect(next.rows.map(r => r.n)).toEqual([7, 8]);
  expect(next.users).toBe(first.users);
});
function Live({ enabled = true, liveId = round.liveId }: { enabled?: boolean; liveId?: string }) {
  const state = useWcaLiveStream({ slug, round: enabled ? { ...round, liveId } : null, onRoundUpdate: accept });
  return createElement('span', null, state);
}
it('retains the WCA cooldown across round switches and fetches just the current round', async () => {
  request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '50' } }));
  request.mockResolvedValueOnce(Response.json({ ...update.snapshot, id: '54' }));
  await act(async () => root.render(createElement(Live)));
  await act(async () => root.render(createElement(Live, { liveId: '54' })));
  await act(async () => vi.advanceTimersByTimeAsync(49_999));
  expect(request).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(request).toHaveBeenCalledTimes(2);
  expect(accept).toHaveBeenCalledWith(expect.objectContaining({ liveId: '54' }));
});
it('aligns active WCA rounds with server cache expiry without speeding up inactive polls', async () => {
  const start = Date.now();
  const seen: number[] = [];
  request.mockImplementation(async () => {
    const elapsed = Date.now() - start;
    seen.push(elapsed);
    return Response.json({ ...update.snapshot, fetchedAt: Date.now(), active: elapsed === 0 });
  });
  await act(async () => root.render(createElement(Live)));
  await act(async () => vi.advanceTimersByTimeAsync(30_000));
  expect(seen).toEqual([0, 12_500, 27_500]);
  expect(accept).toHaveBeenCalledTimes(2);
});
it('uses the protected WCA round only, honors Retry-After, and stops after unmounting the active round', async () => {
  request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '40' } }));
  request.mockResolvedValueOnce(Response.json(update.snapshot));
  await act(async () => root.render(createElement(Live)));
  await act(async () => vi.advanceTimersByTimeAsync(39_999));
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toBe('/v1/cubing-live/Competition2026/wca-round/53?v=1');
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(accept).toHaveBeenCalledWith(update);
  await act(async () => root.render(createElement(Live, { enabled: false })));
  await act(async () => vi.advanceTimersByTimeAsync(120_000));
  expect(request).toHaveBeenCalledTimes(2);
});
it.each([403, 404])('does not switch to upstream polling after HTTP %i', async status => {
  request.mockResolvedValueOnce(Response.json({}, { status }));
  await act(async () => root.render(createElement(Live)));
  await act(async () => vi.advanceTimersByTimeAsync(120_000));
  expect(request).toHaveBeenCalledTimes(1);
  expect(host.textContent).toBe(status === 404 ? 'closed' : 'blocked');
});

it('keeps a newer live round when an older complete snapshot arrives', () => {
  const current: CompetitionSnapshot = { ...data, latestRoundAt: 20 };
  expect(acceptCompetitionSnapshot(current, { ...data, fetchedAt: 15 })).toBe(current);
  expect(acceptCompetitionSnapshot<CompetitionSnapshot>(data, { ...data, fetchedAt: 15, partial: true })).toBe(data);
  expect(acceptCompetitionSnapshot(data, { ...data, fetchedAt: 15, slug: 'Earlier2026' })).toBe(data);
  const next = { ...data, fetchedAt: 25 };
  expect(acceptCompetitionSnapshot(current, next)).toBe(next);
});

it('respects an HTTP-date Retry-After header', () => {
  expect(retryDelayMs(new Date(Date.now() + 43_000).toUTCString())).toBe(43_000);
});

it('does not redraw unchanged rows and applies a confirmed deletion', async () => {
  request.mockResolvedValueOnce(Response.json(update.snapshot));
  request.mockResolvedValueOnce(Response.json({ ...update.snapshot, fetchedAt: 12 }));
  request.mockResolvedValueOnce(Response.json({ ...update.snapshot, fetchedAt: 13, results: [] }));
  await act(async () => root.render(createElement(Live)));
  await act(async () => vi.advanceTimersByTimeAsync(15_000));
  expect(accept).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTimeAsync(15_000));
  expect(accept).toHaveBeenCalledTimes(2);
  expect(accept.mock.calls[1][0].snapshot.results).toEqual([]);
});

it('limits recovery of an expired archive and makes no requests while hidden', async () => {
  const stale = { ...data, stale: true };
  function Archive() {
    useCompetitionRecheck(stale, true, true, accept, denied, { live: false });
    return null;
  }
  request.mockImplementation(async () => Response.json(stale));
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  await act(async () => root.render(createElement(Archive)));
  await act(async () => vi.advanceTimersByTimeAsync(180_000));
  expect(request).not.toHaveBeenCalled();
  visibility.mockReturnValue('visible');
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(360_000);
  });
  expect(request).toHaveBeenCalledTimes(3);
  expect(accept).not.toHaveBeenCalled();
});

function Pinned({ source }: { source: string }) {
  useCompetitionRecheck({ ...data, source, stale: true }, true, true, accept, denied,
    { live: false, requestedSource: source });
  return null;
}

it('rechecks the selected source only, cancelling the previous request when the user switches', async () => {
  let release!: (response: Response) => void;
  request.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  await act(async () => root.render(createElement(Pinned, { source: 'cubing' })));
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  const priorSignal = request.mock.calls[0][1]?.signal;
  expect(priorSignal?.aborted).toBe(false);
  await act(async () => root.render(createElement(Pinned, { source: 'wca_live' })));
  expect(priorSignal?.aborted).toBe(true);
  const fresh = { ...data, source: 'wca_live', fetchedAt: 25 };
  request.mockResolvedValueOnce(Response.json({ ...fresh, hasResults: true }));
  request.mockResolvedValueOnce(Response.json({ ...fresh, resultsByRound: { '333:1': [{}] } }));
  await act(async () => {
    release(Response.json({ ...fresh, source: 'cubing', hasResults: true }));
    await vi.advanceTimersByTimeAsync(10_000);
  });
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    '/v1/cubing-live/Competition2026?v=5&source=cubing&only=status',
    '/v1/cubing-live/Competition2026?v=5&source=wca_live&only=status',
    '/v1/cubing-live/Competition2026?v=5&source=wca_live',
  ]);
  expect(accept).toHaveBeenCalledTimes(1);
  expect(accept).toHaveBeenCalledWith(expect.objectContaining(fresh));
});

it('bounds stale pinned archive checks and rejects mismatched source responses', async () => {
  request.mockResolvedValueOnce(Response.json({ ...data, source: 'wca', fetchedAt: 20, hasResults: true }));
  request.mockImplementation(async () => Response.json({ ...data, source: 'cubing', stale: true }));
  await act(async () => root.render(createElement(Pinned, { source: 'cubing' })));
  await act(async () => vi.advanceTimersByTimeAsync(600_000));
  expect(accept).not.toHaveBeenCalled();
  expect(request.mock.calls.map(([url]) => url)).toEqual(
    Array(3).fill('/v1/cubing-live/Competition2026?v=5&source=cubing&only=status'),
  );
});

it('uses legacy metadata to disable live requests when the snapshot carries no dates', async () => {
  function Legacy() {
    const timing = useCompetitionWindow({}, { start_date: '2026-12-04', end_date: '2026-12-05' });
    return createElement(Live, { enabled: !timing.upcoming && !timing.past });
  }
  await act(async () => root.render(createElement(Legacy)));
  await act(async () => vi.advanceTimersByTimeAsync(300_000));
  expect(request).not.toHaveBeenCalled();
});

it('shows live links from the venue day before the first round, regardless of the viewer clock', async () => {
  vi.setSystemTime(new Date('2026-12-11T10:59:59Z'));
  function Link({ zone }: { zone: string }) {
    const timing = useCompetitionWindow({
      startDate: '2026-12-12', firstRoundAt: Date.parse('2026-12-11T20:00:00Z'),
    }, null, zone);
    return timing.beforeVenueDay ? null : createElement('a', null, 'Live');
  }
  await act(async () => root.render(createElement(Link, { zone: 'Pacific/Auckland' })));
  expect(host.textContent).toBe('');
  await act(async () => vi.advanceTimersByTimeAsync(1_000));
  expect(host.textContent).toBe('Live');
  await act(async () => root.render(createElement(Link, { zone: 'Asia/Shanghai' })));
  expect(host.textContent).toBe('');
  await act(async () => vi.advanceTimersByTimeAsync(5 * 3600_000));
  expect(host.textContent).toBe('Live');
});

it.each([
  ['2026-12-11', false],
  ['2026-12-04', true],
] as const)('uses cached dates on the first render without switching request modes (%s)', async (date, past) => {
  const load = vi.fn();
  function Initial() {
    const { upcoming, beforeVenueDay, past } = useCompetitionWindow(null, { start_date: date, end_date: date }, 'Asia/Shanghai');
    useEffect(() => { load({ upcoming, beforeVenueDay, past }); }, [upcoming, beforeVenueDay, past]);
    return null;
  }
  await act(async () => root.render(createElement(Initial)));
  expect(load.mock.calls).toEqual([[{ upcoming: false, beforeVenueDay: false, past }]]);
});
