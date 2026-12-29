// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyResultPatch, mergeLiveRoundRows, useLiveStream, type LivePatch, type LiveResultRow } from '@/hooks/useLiveStream';

vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('@/lib/competition-access', () => ({
  CompetitionVerificationRequired: class extends Error {},
  competitionFetch: (...args: Parameters<typeof fetch>) => fetch(...args),
  ensureCompetitionAccess: () => Promise.resolve(),
}));

function resultRow(overrides: Partial<LiveResultRow> = {}): LiveResultRow {
  return {
    i: 7, c: 42, n: 9, e: '333', r: '1', f: 'a',
    b: 1000, a: 1200, v: [1000, 1200, 1400], sr: '', ar: '',
    ...overrides,
  };
}

describe('applyResultPatch', () => {
  it.each([
    ['a', [5, 4, 3, 1, 2]],
    ['3', [4, 3, 5, 1, 2]],
  ] as const)('sorts live %s updates by valid scores before breaking ties by number', (roundFormat, order) => {
    const rows = [[-1, -1], [-2, -2], [-1, 800], [0, 700]].map(([a, b], i) =>
      resultRow({ i, n: i + 1, a, b }));
    const next = applyResultPatch(rows, { kind: 'result.new', result: resultRow({ n: 5 }), roundFormat });
    expect(next.map(row => row.n)).toEqual(order);
  });

  it('preserves server PR ranks across a cubing.com result.all snapshot', () => {
    const previous = resultRow({ pS: 42, pA: 8 });
    const [updated] = mergeLiveRoundRows([previous], [resultRow()]);

    expect(updated).toMatchObject({ pS: 42, pA: 8 });
  });

  it('preserves server PR ranks when a cubing.com update keeps the scores unchanged', () => {
    const previous = resultRow({ pS: 42, pA: 8 });
    const [updated] = applyResultPatch([previous], {
      kind: 'result.update',
      result: resultRow({ v: [1000, 1100, 1200, 1300, 1400] }),
      roundFormat: 'a',
    });

    expect(updated).toMatchObject({ pS: 42, pA: 8 });
  });

  it('drops only the stale PR rank when its underlying score changes', () => {
    const previous = resultRow({ pS: 42, pA: 8 });
    const [updated] = applyResultPatch([previous], {
      kind: 'result.update',
      result: resultRow({ b: 900 }),
      roundFormat: 'a',
    });

    expect(updated.pS).toBeUndefined();
    expect(updated.pA).toBe(8);
  });
});

describe('useLiveStream REST refresh', () => {
  class Stream extends EventTarget {
    static instance: Stream;
    onopen?: () => void;
    onerror?: () => void;
    onmessage?: (event: MessageEvent) => void;
    close = vi.fn();
    constructor(public url: string) { super(); Stream.instance = this; }
    update(roundNumber = 1) {
      this.dispatchEvent(new MessageEvent('result.updated', { data: JSON.stringify({ payload: { round: { eventId: 'clock', roundNumber } } }) }));
    }
  }
  let host: HTMLDivElement;
  let root: Root;
  let patches: LivePatch[];
  let request: ReturnType<typeof vi.fn>;
  const snapshot = (roundTypeId = 'f') => ({
    round: { i: roundTypeId, e: 'clock', s: 1, rn: 1 },
    users: { '9': { number: 9, name: 'Competitor', wcaid: '', region: 'CN' } },
    results: [resultRow({ e: 'clock', r: roundTypeId })],
  });
  function Probe({ round = 'f', enabled = true, all = false }: { round?: string; enabled?: boolean; all?: boolean }) {
    const status = useLiveStream({
      cubingSlug: enabled ? 'Xian-One-More-Clock-2026' : null,
      focusRound: { eventId: 'clock', roundTypeId: round, roundNumber: round === 'f' ? 3 : 1 },
      rounds: all ? [{ eventId: 'clock', roundTypeId: '1', roundNumber: 1 }, { eventId: 'clock', roundTypeId: 'f', roundNumber: 3 }] : undefined,
      applyPatch: patch => patches.push(patch),
    });
    return createElement('span', null, status);
  }
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers();
    patches = [];
    request = vi.fn(async () => ({ ok: true, json: async () => snapshot() }));
    vi.stubGlobal('fetch', request);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it('fetches the final via our API, updates users before scores, and refreshes every 15s', async () => {
    await act(async () => root.render(createElement(Probe)));
    expect(request.mock.calls[0][0]).toBe('/v1/cubing-live/Xian-One-More-Clock-2026/round/clock/3?roundTypeId=f&v=5');
    expect(patches.map(patch => patch.kind)).toEqual(['users', 'round.update', 'result.all']);
    expect(host.textContent).toBe('open');
    await act(async () => vi.advanceTimersByTimeAsync(15_000));
    expect(request).toHaveBeenCalledTimes(2);
  });
  it('retries errors without clearing the displayed data', async () => {
    request.mockRejectedValueOnce(new Error('offline'));
    await act(async () => root.render(createElement(Probe)));
    expect(patches).toEqual([]);
    expect(host.textContent).toBe('error');
    await act(async () => vi.advanceTimersByTimeAsync(15_000));
    expect(host.textContent).toBe('open');
    expect(patches).toHaveLength(3);
  });
  it('aborts the previous round and ignores its late response', async () => {
    let resolve!: (value: unknown) => void;
    request.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    await act(async () => root.render(createElement(Probe)));
    const signal = request.mock.calls[0][1].signal as AbortSignal;
    request.mockResolvedValue({ ok: true, json: async () => snapshot('1') });
    await act(async () => root.render(createElement(Probe, { round: '1' })));
    expect(signal.aborted).toBe(true);
    await act(async () => resolve({ ok: true, json: async () => snapshot() }));
    expect(patches.filter(patch => patch.kind === 'result.all').map(patch => patch.roundTypeId)).toEqual(['1']);
  });
  it('pauses while hidden and refreshes when visible', async () => {
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(async () => root.render(createElement(Probe)));
    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(request).not.toHaveBeenCalled();
    visible.mockReturnValue('visible');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('does not fetch when disabled and rejects mismatched snapshots', async () => {
    await act(async () => root.render(createElement(Probe, { enabled: false })));
    expect(request).not.toHaveBeenCalled();
    request.mockResolvedValue({ ok: true, json: async () => snapshot('1') });
    await act(async () => root.render(createElement(Probe)));
    expect(host.textContent).toBe('error');
    expect(patches).toEqual([]);
  });
  it('does not fetch every round when switching the selection', async () => {
    request.mockImplementation(async (url: string) => ({ ok: true, json: async () => snapshot(url.includes('roundTypeId=1') ? '1' : 'f') }));
    await act(async () => root.render(createElement(Probe, { all: true })));
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => root.render(createElement(Probe, { all: true, round: '1' })));
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).toContain('roundTypeId=1');
  });
  it('stops on session limits and honors cooldowns when returning to the page', async () => {
    request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '75' } }));
    request.mockResolvedValueOnce(Response.json({ code: 'competition_session_limited' }, { status: 429 }));
    await act(async () => root.render(createElement(Probe)));
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(74_999);
    });
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(host.textContent).toBe('blocked');
    await act(async () => vi.advanceTimersByTimeAsync(180_000));
    expect(request).toHaveBeenCalledTimes(2);
  });
  it('coalesces continuous SSE without starving the changed round or focused polling', async () => {
    vi.stubGlobal('EventSource', Stream);
    const start = Date.now();
    const updates: number[] = [];
    const focused: number[] = [];
    request.mockImplementation(async (url: string) => {
      const isFirst = url.includes('roundTypeId=1');
      (isFirst ? updates : focused).push(Date.now() - start);
      return Response.json(snapshot(isFirst ? '1' : 'f'));
    });
    await act(async () => root.render(createElement(Probe, { all: true })));
    await act(async () => {
      Stream.instance.onopen?.();
      for (let i = 0; i < 80; i++) {
        Stream.instance.update();
        await vi.advanceTimersByTimeAsync(250);
      }
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(updates[0]).toBe(2000);
    expect(updates.length).toBeLessThanOrEqual(11);
    expect(updates.at(-1)).toBeGreaterThanOrEqual(19_750);
    expect(focused).toEqual([0, 15_000]);
  });
  it('retries only the failed rounds and preserves the longest simultaneous Retry-After', async () => {
    vi.stubGlobal('EventSource', Stream);
    await act(async () => root.render(createElement(Probe, { all: true })));
    request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '15' } }));
    request.mockResolvedValueOnce(Response.json({}, { status: 429, headers: { 'Retry-After': '45' } }));
    request.mockResolvedValueOnce(Response.json(snapshot('1')));
    request.mockResolvedValueOnce(Response.json({}, { status: 503 }));
    await act(async () => {
      Stream.instance.update(1);
      Stream.instance.update(3);
      await vi.advanceTimersByTimeAsync(500 + 44_999);
    });
    expect(request).toHaveBeenCalledTimes(3);
    await act(async () => vi.advanceTimersByTimeAsync(1 + 30_000));
    expect(request).toHaveBeenCalledTimes(6);
    expect(request.mock.calls[5][0]).toContain('roundTypeId=f');
  });
  it.each([429, 503])('keeps a %i cooldown if hiding the page aborts a slow sibling', async status => {
    vi.stubGlobal('EventSource', Stream);
    await act(async () => root.render(createElement(Probe, { all: true })));
    const stream = Stream.instance;
    let finish!: (value: Response) => void;
    request.mockResolvedValueOnce(Response.json({}, { status, headers: { 'Retry-After': '60' } }));
    request.mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }));
    await act(async () => {
      stream.onopen?.();
      stream.update(1);
      stream.update(3);
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(request).toHaveBeenCalledTimes(3);
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    expect(request.mock.calls[2][1].signal.aborted).toBe(true);
    visibility.mockReturnValue('visible');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => {
      finish(Response.json(snapshot()));
      await vi.advanceTimersByTimeAsync(59_999);
    });
    expect(request).toHaveBeenCalledTimes(3);
    expect(Stream.instance).toBe(stream);
    expect(patches).toHaveLength(3);
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(Stream.instance).not.toBe(stream);
    request.mockResolvedValueOnce(Response.json(snapshot('1')));
    await act(async () => { Stream.instance.onopen?.(); await vi.advanceTimersByTimeAsync(2000); });
    expect(request).toHaveBeenCalledTimes(5);
    expect(host.textContent).toBe('open');
  });
  it('stops immediately on a session denial while a sibling is still pending', async () => {
    vi.stubGlobal('EventSource', Stream);
    await act(async () => root.render(createElement(Probe, { all: true })));
    request.mockResolvedValueOnce(Response.json({ code: 'competition_session_limited' }, { status: 429 }));
    request.mockImplementationOnce((_: string, { signal }: RequestInit) => new Promise((_, reject) =>
      signal?.addEventListener('abort', () => reject(signal.reason))));
    await act(async () => {
      Stream.instance.update(1);
      Stream.instance.update(3);
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(host.textContent).toBe('blocked');
    expect(request.mock.calls[2][1].signal.aborted).toBe(true);
    expect(Stream.instance.close).toHaveBeenCalledTimes(1);
  });
  it('coalesces invalidations during a cooldown and stops on a sibling session denial', async () => {
    vi.stubGlobal('EventSource', Stream);
    request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '45' } }));
    await act(async () => root.render(createElement(Probe, { all: true })));
    request.mockResolvedValueOnce(Response.json({}, { status: 503 }));
    request.mockResolvedValueOnce(Response.json({ code: 'competition_session_limited' }, { status: 429 }));
    await act(async () => {
      for (let i = 0; i < 10; i++) {
        Stream.instance.update(1);
        Stream.instance.update(3);
        await vi.advanceTimersByTimeAsync(1000);
      }
      await vi.advanceTimersByTimeAsync(34_999);
    });
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(host.textContent).toBe('blocked');
    expect(Stream.instance.close).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(180_000));
    expect(request.mock.calls.map(call => call[0].split('?')[1])).toEqual(['roundTypeId=f&v=5', 'roundTypeId=f&v=5', 'roundTypeId=1&v=5']);
  });
  it('keeps the server cooldown when switching between isolated rounds', async () => {
    request.mockResolvedValueOnce(Response.json({}, { status: 503, headers: { 'Retry-After': '45' } }));
    await act(async () => root.render(createElement(Probe)));
    request.mockResolvedValueOnce(Response.json(snapshot('1')));
    await act(async () => root.render(createElement(Probe, { round: '1' })));
    await act(async () => vi.advanceTimersByTimeAsync(44_999));
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(request).toHaveBeenCalledTimes(2);
    expect(host.textContent).toBe('open');
  });
  it('refreshes affected rounds on SSE, restores all rounds on reconnect, and applies deletions', async () => {
    vi.stubGlobal('EventSource', Stream);
    request.mockImplementation(async (url: string) => ({ ok: true, json: async () => snapshot(url.includes('roundTypeId=1') ? '1' : 'f') }));
    await act(async () => root.render(createElement(Probe, { all: true })));
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => { Stream.instance.onopen?.(); await vi.advanceTimersByTimeAsync(500); });
    expect(request).toHaveBeenCalledTimes(1);
    expect(Stream.instance.url).toBe('/v1/cubing-live/Xian-One-More-Clock-2026/stream?v=5');
    request.mockImplementation(async () => ({ ok: true, json: async () => ({ ...snapshot('1'), results: [] }) }));
    await act(async () => {
      Stream.instance.update();
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(request).toHaveBeenCalledTimes(2);
    expect(patches.at(-1)).toEqual({ kind: 'result.all', eventId: 'clock', roundTypeId: '1', results: [] });
    request.mockImplementation(async (url: string) => ({ ok: true, json: async () => snapshot(url.includes('roundTypeId=1') ? '1' : 'f') }));
    await act(async () => { Stream.instance.onerror?.(); await vi.advanceTimersByTimeAsync(2000); });
    await act(async () => { Stream.instance.onopen?.(); await vi.advanceTimersByTimeAsync(500); });
    expect(request).toHaveBeenCalledTimes(4);
    await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
    expect(request).toHaveBeenCalledTimes(5);
    const stream = Stream.instance;
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    expect(stream.close).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    visibility.mockReturnValue('visible');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => vi.advanceTimersByTimeAsync(250));
    expect(request).toHaveBeenCalledTimes(5);
    await act(async () => { Stream.instance.onopen?.(); await vi.advanceTimersByTimeAsync(500); });
    expect(request).toHaveBeenCalledTimes(7);
    expect(request.mock.calls.slice(5).map(call => call[0])).toEqual([
      expect.stringContaining('roundTypeId=1'), expect.stringContaining('roundTypeId=f'),
    ]);
  });
});
