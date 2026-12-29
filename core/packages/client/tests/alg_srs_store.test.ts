// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlgCase } from '@cuberoot/shared/alg';
import { dayKey, newSrsRec, scheduleNext } from '@cuberoot/shared/practice/alg-srs';

const mocks = vi.hoisted(() => ({
  token: 'test-session-token' as string | null,
  fetchMock: vi.fn(),
  scramble: vi.fn(() => "R U R' U'"),
}));

vi.mock('@cuberoot/timer-ui/practice/services', async () => {
  return {
    practiceStorage: {
      getItem: (k: string) => localStorage.getItem(k),
      setItem: (k: string, v: string) => localStorage.setItem(k, v),
      removeItem: (k: string) => localStorage.removeItem(k),
      get length() { return localStorage.length; },
      key: (i: number) => localStorage.key(i),
    },
    persistItem: (k: string, v: string) => { localStorage.setItem(k, v); return true; },
    sessionFetch: (input: RequestInfo | URL, init?: RequestInit) => mocks.fetchMock(input, init),
    apiUrl: (path: string) => `https://api.test${path}`,
    authHeaders: () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${mocks.token}` }),
    handleApi: async <T,>(res: Response): Promise<T> => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json() as T;
    },
    getSessionToken: () => mocks.token,
  };
});

vi.mock('@cuberoot/timer-ui/practice/PracticeHost', () => ({
  default: ({ children }: { children?: React.ReactNode }) => createElement('a', null, children),
  CaseThumb: () => createElement('div', { 'data-testid': 'case-thumb' }),
  usePracticeActive: () => true,
}));

vi.mock('@cuberoot/timer-ui/practice/trainer-components', () => ({
  CaseMarkBar: () => null,
  CaseThumbAction: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
}));

vi.mock('@cuberoot/timer-ui/practice/trainer-scramble', async (importOriginal) => ({
  ...await importOriginal<typeof import('@cuberoot/timer-ui/practice/trainer-scramble')>(),
  generateScramble: mocks.scramble,
  purifyScramble: (_puzzle: string, s: string) => s,
}));

import { preferredAlgRef, preferredAlgSlot, usePreferredAlgs } from '@cuberoot/timer-ui/practice/alg-preferred-algs';
import {
  flushSrs,
  gradeChainStep,
  foldLocalSrs,
  loadSrsDashboard,
  resetAlgSrsProfile,
  resetSetSrs,
  resetSrsDaily,
  useAlgSrs,
} from '@cuberoot/timer-ui/practice/alg-srs-store';
import { flushSweep, memoSweepBaseline, readSweep, resetAlgSweepProfile, useAlgSweep } from '@cuberoot/timer-ui/practice/alg-sweep-store';
import { useTrainerMarks, markStatus, resetSetMarks } from '@cuberoot/timer-ui/practice/trainer-marks';
import { useTrainerStore } from '@cuberoot/timer-ui/practice/trainer-store';
import { caseKey } from '@cuberoot/shared/practice/trainer-case-key';
import MemoryTrainer from '@cuberoot/timer-ui/practice/MemoryTrainer';
import { firstLooks, loadChainCases, pairScope, caseLibrary, targetOf } from '@cuberoot/timer-ui/practice/lsll/chain';
import { solvedZbllKey, zbllRoundKeys } from '@cuberoot/timer-ui/practice/lsll/class3';
import { invertAlg } from '@cuberoot/shared/alg-transform';

const CASES: AlgCase[] = [
  { name: 'T', subgroup: '', setup: 'R U', standard: "R U R' U'", algs: [[{ alg: "R U R' U'" }]], sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' } },
  { name: 'Y', subgroup: '', setup: 'F R', standard: "F R U' R'", algs: [[{ alg: "F R U' R'" }]], sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' } },
  { name: 'Jb', subgroup: '', setup: 'R2 U', standard: "R U R' F'", algs: [[{ alg: "R U R' F'" }]], sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' } },
];

function okJson(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('alg-srs-store cloud sync recovery & undo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    mocks.token = 'test-session-token';
    mocks.fetchMock.mockReset();
    resetAlgSrsProfile();
    resetAlgSweepProfile();
    useTrainerMarks.setState({ puzzle: '3x3', set: 'pll', sets: null, marks: {} });
  });

  afterEach(() => {
    resetAlgSrsProfile();
    resetAlgSweepProfile();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('merges resets before excluding unscheduled cards and fully reset sets from progress', async () => {
    const now = Date.now();
    const reset = { ...newSrsRec(), t: now };
    const graded = scheduleNext(undefined, 0, now - 100);
    localStorage.setItem('srs:recs:3x3/oll', JSON.stringify({ A: reset }));
    localStorage.setItem('srs:recs:3x3/pll', JSON.stringify({ T: graded, Y: graded, Z: reset }));
    mocks.fetchMock.mockResolvedValue(okJson({ sets: [
      { puzzle: '3x3', set: 'oll', recs: { A: graded } },
      { puzzle: '3x3', set: 'pll', recs: { T: reset } },
      { puzzle: '3x3', set: 'f2l', recs: { B: reset } },
    ] }));
    const dashboard = await loadSrsDashboard(now);
    expect(dashboard.recs).toEqual({ '3x3/pll': { Y: graded } });
    expect(Object.keys(dashboard.overview)).toEqual(['3x3/pll']);
    expect(dashboard.overview['3x3/pll'].due).toBe(1);

    mocks.token = null;
    expect((await loadSrsDashboard(now)).recs).toEqual({ '3x3/pll': { T: graded, Y: graded } });
  });

  it.each([true, false])('waits for cloud memory before establishing the sweep baseline (all rated %s)', async full => {
    const card = scheduleNext(undefined, 2, Date.now());
    let finish!: (response: Response) => void;
    mocks.fetchMock.mockImplementation(() => new Promise<Response>(resolve => { finish = resolve; }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    const baseline = () => memoSweepBaseline(useAlgSrs.getState(), '3x3', 'pll', ['T', 'Y']);
    await vi.advanceTimersByTimeAsync(0);
    expect(baseline()).toBeNull();
    finish(okJson({ recs: { T: card, Y: full ? card : newSrsRec() } }));
    await vi.advanceTimersByTimeAsync(0);
    expect(baseline()).toBe(full);
    expect(memoSweepBaseline(useAlgSrs.getState(), '3x3', 'oll', ['T'])).toBeNull();
    if (!full) {
      useAlgSrs.getState().grade('Y', 2);
      expect(baseline()).toBe(true);
    }
  });

  it.each(['same', 'switched', 'failed'])('protects late cloud marks when a remote sweep arrives first (%s)', async outcome => {
    const now = Date.now();
    const old = scheduleNext(undefined, 2, now - 1000);
    const storage = 'srs:recs:3x3/lsll';
    localStorage.setItem(storage, JSON.stringify({ T: old, Y: old }));
    let finish!: (response: Response) => void;
    mocks.fetchMock.mockImplementation((url: string) => {
      if (url.includes('/marks/3x3/lsll')) return new Promise<Response>(resolve => { finish = resolve; });
      if (url.includes('/marks/')) return okJson({ marks: {} });
      return okJson({ sweeps: { zbls: 1 }, foldedAt: now });
    });
    useTrainerMarks.getState().loadMarks('3x3', 'lsll');
    useAlgSweep.getState().loadSweep('3x3', 'lsll');
    await vi.advanceTimersByTimeAsync(0);
    expect(useAlgSweep.getState().foldedAt).toBe(now);
    expect(JSON.parse(localStorage.getItem(storage)!)).toEqual({ T: old, Y: old });
    if (outcome === 'switched') useTrainerMarks.getState().loadMarks('3x3', 'oll');
    finish(outcome === 'failed' ? new Response(null, { status: 503 }) : okJson({ marks: { T: { s: 'mastered', t: now } } }));
    await vi.advanceTimersByTimeAsync(0);
    expect(JSON.parse(localStorage.getItem(storage)!)).toEqual(outcome === 'same' ? { T: old } : { T: old, Y: old });
  });

  function seedOfflineReviews() {
    const rec = { d: Date.now(), iv: 1, ef: 2.5, n: 1, l: 0, st: 1, t: Date.now(), h: 2 };
    const cards = Object.fromEntries(Array.from({ length: 2137 }, (_, i) => [`case${i}`, rec]));
    localStorage.setItem('srs:recs:3x3/1lll', JSON.stringify(cards));
    useAlgSrs.getState().loadSrs('3x3', '1lll');
  }

  it('splits large local merges and retries only the failed chunk without overwriting a newer grade', async () => {
    const writes: Array<Array<{ k: string; n: number }>> = [];
    mocks.fetchMock.mockImplementation(async (_url, init) => {
      if (!init?.body) return okJson({ recs: {} });
      const { items } = JSON.parse(init.body);
      if (items) {
        writes.push(items);
        if (writes.length === 2) {
          useAlgSrs.getState().grade(items[0].k, 2);
          return new Response('offline', { status: 503 });
        }
      }
      return okJson({ ok: true });
    });
    seedOfflineReviews();
    await vi.advanceTimersByTimeAsync(1200);
    expect(writes.map(chunk => chunk.length)).toEqual([1000, 1000, 137]);
    expect(new Set(writes.flat().map(item => item.k)).size).toBe(2137);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(writes).toHaveLength(4);
    expect(writes[3].map(item => item.k)).toEqual(writes[1].map(item => item.k));
    expect(writes[3][0].n).toBe(2);
  });

  it('does not send the remaining chunks under a different account', async () => {
    mocks.fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method === 'PUT') mocks.token = 'other-account';
      return okJson({ recs: {} });
    });
    seedOfflineReviews();
    await vi.advanceTimersByTimeAsync(1200);
    await flushSrs();
    expect(mocks.fetchMock.mock.calls.filter(([, init]) => init?.method === 'PUT')).toHaveLength(1);
  });

  it('omits folded cards from unsent chunks and keeps daily requests within their separate limit', async () => {
    const days = Array.from({ length: 401 }, (_, i) => dayKey(new Date(2026, 11, 31 - i, 12).getTime()));
    localStorage.setItem('srs:daily', JSON.stringify(Object.fromEntries(days.map(day => [day, [1, 0]]))));
    const sent: string[] = [];
    let sentDays: string[] = [];
    mocks.fetchMock.mockImplementation(async (_url, init) => {
      if (!init?.body) return okJson({ recs: {} });
      const payload = JSON.parse(init.body);
      if (payload.days) sentDays = payload.days.map(([day]: [string]) => day);
      if (payload.items) {
        if (!sent.length) foldLocalSrs('3x3', '1lll', ['case2136']);
        sent.push(...payload.items.map((item: { k: string }) => item.k));
      }
      return okJson({ ok: true });
    });
    seedOfflineReviews();
    await vi.advanceTimersByTimeAsync(1200);
    expect(sentDays).toEqual(days.slice(0, 400).reverse());
    expect(sent).toHaveLength(2136);
    expect(sent).not.toContain('case2136');
  });

  it('waits for the debounced upload and any new grades before requesting the progress dashboard', async () => {
    let finish!: (res: Response) => void;
    const held = new Promise<Response>(resolve => { finish = resolve; });
    const events: string[] = [];
    mocks.fetchMock.mockImplementation(async (url, init) => {
      if (init?.body) {
        const { items } = JSON.parse(init.body);
        if (items) {
          events.push(items[0].k);
          if (events.length === 1) return held;
        }
      } else if (url.endsWith('/alg/srs')) events.push('dashboard');
      return okJson({ recs: {} });
    });
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    useAlgSrs.getState().grade('T', 2);
    await vi.advanceTimersByTimeAsync(1200);
    useAlgSrs.getState().grade('Y', 2);
    const dashboard = loadSrsDashboard(Date.now());
    await vi.advanceTimersByTimeAsync(0);
    expect(events).toEqual(['T']);
    finish(okJson({ ok: true }));
    await dashboard;
    expect(events).toEqual(['T', 'Y', 'dashboard']);
  });

  it.each(['other-account', null])('discards pending daily, schedule and sweep writes after switching to %s', async token => {
    mocks.fetchMock.mockImplementation(async () => okJson({ recs: {}, sweeps: {} }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    useAlgSweep.getState().loadSweep('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    useAlgSrs.getState().grade('T', 2);
    useAlgSweep.getState().recordSweep(null, []);
    mocks.fetchMock.mockClear();
    mocks.token = token;
    await vi.advanceTimersByTimeAsync(2000);
    expect(mocks.fetchMock).not.toHaveBeenCalled();
  });

  it('does not let a slow overview response erase a round completed after entering the trainer', async () => {
    let finish!: (response: Response) => void;
    mocks.fetchMock.mockReturnValueOnce(new Promise<Response>(resolve => { finish = resolve; }))
      .mockResolvedValueOnce(okJson({ sweeps: {} }));
    const overview = readSweep('3x3', 'pll');
    useAlgSweep.getState().loadSweep('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    useAlgSweep.getState().recordSweep(null, []);
    finish(okJson({ sweeps: {} }));
    expect((await overview).counts).toEqual({ '': 1 });
    mocks.fetchMock.mockResolvedValueOnce(okJson({ sweeps: { '': 1 } }));
    await flushSweep();
    expect(JSON.parse(mocks.fetchMock.mock.calls.at(-1)![1].body).sweeps).toEqual({ '': 1 });
  });

  it('recovers after a failed read and retries a failed write without dropping rapid set changes', async () => {
    mocks.fetchMock.mockRejectedValueOnce(new Error('offline')).mockImplementation(async (_url, init) =>
      okJson(init?.body ? JSON.parse(init.body) : { sweeps: {} }));
    useAlgSweep.getState().loadSweep('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    useAlgSweep.getState().recordSweep(null, []);
    useAlgSweep.getState().loadSweep('3x3', 'oll');
    useAlgSweep.getState().recordSweep(null, []);
    await vi.advanceTimersByTimeAsync(0);
    mocks.fetchMock.mockRejectedValueOnce(new Error('connection lost'));
    await flushSweep();
    await flushSweep();
    const writes = mocks.fetchMock.mock.calls.filter(([, init]) => init?.method === 'PUT');
    expect(writes.map(([url]) => url.split('/').pop())).toEqual(['pll', 'oll', 'pll']);
    for (const [, init] of writes) expect(JSON.parse(init.body).sweeps).toEqual({ '': 1 });
  });

  it('does not claim a successful reset when a second device cannot read the cloud', async () => {
    mocks.fetchMock.mockRejectedValue(new Error('offline'));
    await expect(resetSetSrs('3x3', 'pll')).rejects.toThrow('cloud read failed');
    await expect(resetSetMarks('3x3', 'pll')).rejects.toThrow('cloud read failed');
    expect(localStorage.length).toBe(0);
    localStorage.setItem('srs:daily', '{"2025-01-01":[1,0]}');
    await expect(resetSrsDaily()).rejects.toThrow('offline');
    expect(localStorage.getItem('srs:daily')).toContain('2025-01-01');
  });

  it('forces cloud-only cards back to zero without an older clock reviving them', async () => {
    const ahead = Date.now() + 60000;
    mocks.fetchMock.mockResolvedValueOnce(okJson({ recs: { Y: { t: ahead, n: 2 } } }))
      .mockResolvedValueOnce(okJson({ ok: true }));
    await resetSetSrs('3x3', 'pll');
    const [, init] = mocks.fetchMock.mock.calls[1];
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body).items).toEqual([expect.objectContaining({ k: 'Y', n: 0, force: true, t: ahead })]);
  });

  it('stops between reset requests when the account changes', async () => {
    mocks.fetchMock.mockImplementationOnce(async () => {
      mocks.token = 'owner-b';
      return okJson({ recs: { Y: { t: 1, n: 1 } } });
    });
    await expect(resetSetSrs('3x3', 'pll')).rejects.toThrow();
    expect(mocks.fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends force: true on restore() for both brand-new and previously reviewed cards and decrements daily counts', async () => {
    mocks.fetchMock.mockImplementation(async () => okJson({ recs: {}, daily: [], ok: true }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(10);

    // 1. Grade a brand-new card, then undo back to an unscheduled card.
    const rec1 = useAlgSrs.getState().grade('T', 0);
    const today = dayKey(rec1.t);
    expect(useAlgSrs.getState().daily[today]).toEqual([1, 1]);

    useAlgSrs.getState().restore('T', undefined, { grade: 0, ts: rec1.t });
    expect(useAlgSrs.getState().recs['T']).toMatchObject({ n: 0, d: 0 });
    expect(useAlgSrs.getState().daily[today]).toBeUndefined();

    // 2. Grade an already-reviewed card (moving its timestamp forward), then undo back to older prev.t.
    const prevRec = { d: Date.now() - 1000, iv: 3, ef: 2.5, n: 2, l: 0, st: 2, t: Date.now() - 86_400_000, h: 2 };
    useAlgSrs.setState({ recs: { Y: prevRec } });
    const rec2 = useAlgSrs.getState().grade('Y', 2);
    useAlgSrs.getState().restore('Y', prevRec, { grade: 2, ts: rec2.t });
    expect(useAlgSrs.getState().recs['Y']).toEqual(prevRec);

    await flushSrs();

    const srsPut = mocks.fetchMock.mock.calls.find(
      ([url, init]) => String(url).includes('/v1/alg/srs/3x3/pll') && (init as RequestInit)?.method === 'PUT',
    );
    expect(srsPut).toBeDefined();
    const payload = JSON.parse(String((srsPut![1] as RequestInit).body)) as { items: Array<{ k: string; n: number; iv: number; t: number; force?: boolean }> };
    expect(payload.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ k: 'T', n: 0, iv: 0, force: true }),
      expect.objectContaining({ k: 'Y', n: 2, iv: 3, t: prevRec.t, force: true }),
    ]));
  });

  it('keeps a first-grade undo through an offline reload and a stale cloud merge before the debounce', async () => {
    mocks.fetchMock.mockResolvedValueOnce(okJson({ recs: {} }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    const graded = useAlgSrs.getState().grade('T', 2);
    useAlgSrs.getState().restore('T', undefined, { grade: 2, ts: graded.t });
    resetAlgSrsProfile(); // reload cancels pending uploads but retains storage
    mocks.token = null;
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    const blank = useAlgSrs.getState().recs.T;
    expect(blank).toMatchObject({ n: 0, d: 0 });
    expect(blank.t).toBeGreaterThan(graded.t);

    mocks.token = 'test-session-token';
    mocks.fetchMock.mockResolvedValueOnce(okJson({ recs: { T: graded } }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    expect(useAlgSrs.getState().recs.T).toEqual(blank);
    mocks.fetchMock.mockResolvedValueOnce(okJson({ ok: true }));
    await flushSrs();
    const put = mocks.fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(JSON.parse(put![1].body).items).toEqual([{ k: 'T', ...blank }]);
  });

  it('keeps the member set undo when a combined session hydrates after the first grade', async () => {
    let finish!: (res: Response) => void;
    mocks.fetchMock.mockReturnValueOnce(new Promise<Response>(resolve => { finish = resolve; }))
      .mockResolvedValueOnce(okJson({ recs: {} }));
    useAlgSrs.getState().loadSrsMulti('3x3', ['pll', 'oll']);
    await vi.advanceTimersByTimeAsync(0);
    const graded = useAlgSrs.getState().grade('pll:T', 2);
    useAlgSrs.getState().restore('pll:T', undefined, { grade: 2, ts: graded.t });
    finish(okJson({ recs: { T: graded } }));
    await vi.advanceTimersByTimeAsync(0);
    expect(useAlgSrs.getState().recs['pll:T']).toMatchObject({ n: 0, d: 0 });
    expect(JSON.parse(localStorage.getItem('srs:recs:3x3/pll')!).T).toMatchObject({ n: 0, d: 0 });
  });

  it('keeps an LSLL component unscheduled after undoing the first grade twice', async () => {
    const step = { set: 'pll', key: 'T' };
    gradeChainStep(step, 2)();
    await vi.advanceTimersByTimeAsync(10);
    const undo = gradeChainStep(step, 2);
    const graded = JSON.parse(localStorage.getItem('srs:recs:3x3/pll')!).T;
    undo();
    resetAlgSrsProfile();
    mocks.fetchMock.mockResolvedValueOnce(okJson({ recs: { T: graded } }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    expect(useAlgSrs.getState().recs.T).toMatchObject({ n: 0, d: 0 });
  });

  it('recovers from transient cloudGet failure on online event and on next loadSrs', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // First loadSrs cloudGet fails with 503.
    mocks.fetchMock.mockResolvedValueOnce(new Response('err', { status: 503 }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(10);

    // Grade a card during backoff, then fire browser online event: must clear backoff and flush!
    mocks.fetchMock.mockImplementation(async () => okJson({ ok: true }));
    useAlgSrs.getState().grade('T', 2);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(20);

    const putAfterOnline = mocks.fetchMock.mock.calls.some(
      ([url, init]) => String(url).includes('/v1/alg/srs/3x3/pll') && (init as RequestInit)?.method === 'PUT',
    );
    expect(putAfterOnline).toBe(true);

    // A second failure followed by a fresh loadSrs() must also clear backoff immediately.
    mocks.fetchMock.mockReset();
    mocks.fetchMock
      .mockResolvedValueOnce(new Response('err', { status: 500 }))
      .mockResolvedValueOnce(okJson({ recs: { Y: { d: Date.now() + 86_400_000, iv: 3, ef: 2.5, n: 2, l: 0, st: 2, t: Date.now(), h: 2 } }, daily: [] }));
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(10);
    const revBefore = useAlgSrs.getState().cloudRev;
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(10);
    expect(useAlgSrs.getState().cloudRev).toBeGreaterThan(revBefore);
    expect(useAlgSrs.getState().recs['Y']?.iv).toBe(3);
    warn.mockRestore();
  });
});

describe('MemoryTrainer undo mark restoration & async cloud hydration', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    mocks.token = 'test-session-token';
    mocks.fetchMock.mockReset();
    resetAlgSrsProfile();
    resetAlgSweepProfile();
    useTrainerStore.setState({ srsNewLimit: 20, srsSessionLimit: 20, srsAutoMark: true, srsFillExtra: false });
    useTrainerMarks.setState({ puzzle: '3x3', set: 'pll', sets: null, marks: {} });
    usePreferredAlgs.setState({ snapshots: {} });
    mocks.fetchMock.mockImplementation(async () => okJson({ items: {}, updatedAt: 0 }));
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    resetAlgSrsProfile();
    resetAlgSweepProfile();
    vi.restoreAllMocks();
  });

  it('keeps the revealed card and scramble when the preferred algorithm arrives, then conceals the next card', async () => {
    const preferred = { alg: "R U R' U' R' F R2 U' R' U' R U R' F'" };
    const t = CASES[0]!;
    const cases = [{ ...t, algs: [[...t.algs[0]!, preferred]] }, CASES[1]!];
    let deliver!: (res: Response) => void;
    const response = new Promise<Response>(resolve => { deliver = resolve; });
    mocks.fetchMock.mockReturnValueOnce(response);
    mocks.scramble.mockClear();
    await act(async () => root.render(createElement(MemoryTrainer, {
      puzzle: '3x3', set: 'pll', cases, pool: cases.map(caseKey), scrambleKind: 'inv', onExit: vi.fn(),
    })));
    expect(mocks.fetchMock.mock.calls[0]?.[0]).toContain('/preferred-algs/3x3/pll');
    const click = (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
    await click('.srs-reveal-btn');
    const answer = () => host.querySelector('.srs-answer-alg')?.textContent;
    expect(answer()).toBeTruthy();
    expect(answer()).not.toBe(preferred.alg);
    await act(async () => deliver(okJson({
      items: { [preferredAlgSlot(t)]: preferredAlgRef(preferred) },
      updatedAt: Date.now(),
    })));
    expect(answer()).toBe(preferred.alg);
    expect(mocks.scramble).toHaveBeenCalledTimes(1);
    await click('.srs-grade.is-good');
    expect(answer()).toBeUndefined();
    expect(mocks.scramble).toHaveBeenCalledTimes(2);
  });

  it.each(['keyboard', 'button'])('consumes a revealed card only once for same-frame %s grades', async mode => {
    mocks.token = null;
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    mocks.scramble.mockClear().mockReturnValueOnce('R U').mockReturnValueOnce('F R');
    await act(async () => root.render(createElement(MemoryTrainer, {
      puzzle: '3x3', set: 'pll', cases: CASES, pool: CASES.map(caseKey), scrambleKind: 'inv', onExit: vi.fn(),
    })));
    await act(async () => host.querySelector<HTMLButtonElement>('.srs-reveal-btn')!.click());
    const grade = host.querySelector<HTMLButtonElement>('.srs-grade.is-good')!;
    await act(async () => {
      for (let i = 0; i < 2; i++) {
        if (mode === 'keyboard') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3' }));
        else grade.click();
      }
    });
    expect(useAlgSrs.getState().daily[dayKey(Date.now())]?.[0]).toBe(1);
    expect(host.querySelector('.srs-scramble')?.textContent).toBe('F R');
    expect(host.querySelector('.srs-reveal-btn')).not.toBeNull();
  });

  it.each([0, 1])('undoes only the provisional ZBLS grade on LSLL card at index %i', async index => {
    mocks.token = null;
    const offline = vi.spyOn(globalThis, 'fetch').mockRejectedValue(Error('offline'));
    const scope = pairScope(firstLooks().slice(0, 2), [zbllRoundKeys().find(l => l !== solvedZbllKey())!]);
    const cases = await loadChainCases(scope);
    offline.mockRestore();
    const lib = await caseLibrary(cases[0]);
    mocks.scramble.mockReset();
    for (const c of cases) {
      const { z, l } = targetOf(c)!;
      mocks.scramble.mockReturnValueOnce(invertAlg(lib.z.get(z)!.moves + ' ' + lib.l.get(l)!.moves));
    }
    useAlgSrs.getState().loadSrs('3x3', 'lsll');
    await act(async () => root.render(createElement(MemoryTrainer, {
      puzzle: '3x3', set: 'lsll', cases, pool: cases.map(caseKey), scrambleKind: 'inv', onExit: vi.fn(),
    })));
    const click = (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
    if (index) {
      for (let step = 0; step < 2; step++) {
        await click('.srs-reveal-btn');
        await click('.srs-grade.is-good');
      }
      expect(useAlgSrs.getState().recs[caseKey(cases[0])]?.n).toBe(1);
    }
    const records = () => JSON.stringify([useAlgSrs.getState().recs, useAlgSrs.getState().daily,
      ...['zbls', 'zbll', 'pll'].map(set => localStorage.getItem('srs:recs:3x3/' + set))]);
    const before = records();
    const scramble = host.querySelector('.srs-scramble')!.textContent;
    await click('.srs-reveal-btn');
    const answer = host.querySelector('.srs-answer-alg')!.textContent;
    await click('.srs-grade.is-again');
    expect(host.querySelector('.srs-question strong')?.textContent).toContain('ZBLL');
    if (index) {
      await click('.srs-reveal-btn');
      await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyU' })); });
    } else {
      // Hydration arriving between steps must not treat this as an untouched deck.
      await act(async () => { useAlgSrs.setState(s => ({ cloudRev: s.cloudRev + 1 })); });
      expect(host.querySelector('.srs-question strong')?.textContent).toContain('ZBLL');
      await click('[aria-keyshortcuts="U"]');
    }
    expect(host.querySelector('.srs-question strong')?.textContent).toContain('ZBLS');
    expect(host.querySelector('.srs-scramble')?.textContent).toBe(scramble);
    expect(host.querySelector('.srs-answer-alg')?.textContent).toBe(answer);
    expect(records()).toBe(before);
    await click('.srs-grade.is-good');
    await click('.srs-reveal-btn');
    await click('.srs-grade.is-good');
    expect(useAlgSrs.getState().recs[caseKey(cases[index])]).toMatchObject({ n: 1, l: 0 });
  });

  it.each(['button', 'keyboard'])('restores the revealed answer and exact scramble via %s undo', async mode => {
    mocks.scramble.mockClear().mockReturnValueOnce('R U').mockReturnValueOnce('F R');
    mocks.token = null;
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    await act(async () => root.render(createElement(MemoryTrainer, {
      puzzle: '3x3', set: 'pll', cases: CASES, pool: CASES.map(caseKey), scrambleKind: 'inv', onExit: vi.fn(),
    })));
    const click = (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
    await click('.srs-reveal-btn');
    const answer = host.querySelector('.srs-answer')!.textContent;
    expect(host.querySelector('.srs-scramble')?.textContent).toBe('R U');
    await click('.srs-grade.is-good');
    expect(host.querySelector('.srs-scramble')?.textContent).toBe('F R');
    if (mode === 'keyboard') {
      await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyU' })); });
    } else {
      const undo = [...host.querySelectorAll<HTMLButtonElement>('.srs-card-foot button')].find(b => /Undo|撤销/.test(b.textContent ?? ''));
      await act(async () => undo!.click());
    }
    expect(host.querySelector('.srs-answer')?.textContent).toBe(answer);
    expect(host.querySelector('.srs-scramble')?.textContent).toBe('R U');
    expect(mocks.scramble).toHaveBeenCalledTimes(2);
    await click('.srs-grade.is-good');
    expect(host.querySelector('.srs-reveal-btn')).not.toBeNull();
    expect(mocks.scramble).toHaveBeenCalledTimes(3);
  });

  it('restores previous mark state and daily count when undoing a grade in MemoryTrainer', async () => {
    // Seed a card already close to mastery so grading Good triggers autoMark -> 'learned',
    // and pre-mark it 'unfamiliar' so undo must restore 'unfamiliar' (not leave 'learned'!).
    const kT = caseKey(CASES[0]!);
    const kY = caseKey(CASES[1]!);
    const now = Date.now();
    useAlgSrs.setState({
      puzzle: '3x3',
      set: 'pll',
      sets: null,
      recs: {
        [kT]: { d: now - 1000, iv: 15, ef: 2.5, n: 4, l: 0, st: 4, t: now - 86_400_000, h: 0b10101010 },
      },
      daily: {},
      sessionCount: 0,
      cloudRev: 0,
    });
    useTrainerMarks.setState({
      puzzle: '3x3',
      set: 'pll',
      sets: null,
      marks: { [kT]: { s: 'learning', t: now - 10_000 } },
    });

    await act(async () => {
      root.render(createElement(MemoryTrainer, {
        puzzle: '3x3',
        set: 'pll',
        cases: CASES,
        pool: [kT, kY],
        scrambleKind: 'inv',
        onExit: vi.fn(),
      }));
    });

    // Reveal the answer, then grade "Good" (triggers autoMarkFromSrs -> 'learned' since iv >= 21).
    const revealBtn = host.querySelector<HTMLButtonElement>('.srs-reveal-btn')!;
    expect(revealBtn).not.toBeNull();
    await act(async () => revealBtn.click());

    const goodBtn = host.querySelector<HTMLButtonElement>('.srs-grade.is-good')!;
    expect(goodBtn).not.toBeNull();
    await act(async () => goodBtn.click());

    expect(markStatus(useTrainerMarks.getState().marks, kT)).toBe('mastered');
    const today = dayKey(Date.now());
    expect(useAlgSrs.getState().daily[today]?.[0]).toBe(1);

    // Click Undo: mark must revert to 'learning' and daily count must decrement back to absent/0!
    const undoBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('.srs-card-foot button')).find(
      (b) => /Undo|撤销/.test(b.textContent ?? ''),
    )!;
    expect(undoBtn).not.toBeNull();
    await act(async () => undoBtn.click());

    expect(markStatus(useTrainerMarks.getState().marks, kT)).toBe('learning');
    expect(useAlgSrs.getState().daily[today]).toBeUndefined();
  });

  it('rebuilds the unstarted queue when async cloud hydration finishes after mount', async () => {
    const kT = caseKey(CASES[0]!);
    const kY = caseKey(CASES[1]!);
    const kJb = caseKey(CASES[2]!);
    let resolveCloud!: (res: Response) => void;
    const cloudPromise = new Promise<Response>((resolve) => { resolveCloud = resolve; });
    mocks.fetchMock.mockReturnValueOnce(cloudPromise);

    useAlgSrs.getState().loadSrs('3x3', 'pll');

    await act(async () => {
      root.render(createElement(MemoryTrainer, {
        puzzle: '3x3',
        set: 'pll',
        cases: CASES,
        pool: [kT, kY, kJb],
        scrambleKind: 'inv',
        onExit: vi.fn(),
      }));
    });

    // Before cloud finishes, all 3 cards appear as 'new' -> first card badge says New/新学 and footer is-new.
    expect(host.querySelector('.srs-phase')?.className).toContain('is-new');
    expect(host.querySelector('.srs-session-count')?.textContent?.trim()).toBe('0/3');

    // Cloud resolves: T and Y are already mastered (not due for 30 days), Jb is due now (relearn)!
    const now = Date.now();
    await act(async () => {
      resolveCloud(okJson({
        recs: {
          [kT]: { d: now + 30 * 86_400_000, iv: 30, ef: 2.5, n: 5, l: 0, st: 5, t: now - 1000, h: 2 },
          [kY]: { d: now + 30 * 86_400_000, iv: 30, ef: 2.5, n: 5, l: 0, st: 5, t: now - 1000, h: 2 },
          [kJb]: { d: now - 60_000, iv: 0, ef: 2.2, n: 2, l: 1, st: 0, t: now - 1000, h: 0 },
        },
        daily: [],
      }));
      await Promise.resolve();
      await Promise.resolve();
    });

    // Queue must rebuild to match hydrated cloud state: only Jb is due (phase = relearn), session count = 0/1.
    expect(host.querySelector('.srs-phase')?.className).toContain('is-relearn');
    expect(host.querySelector('.srs-session-count')?.textContent?.trim()).toBe('0/1');
  });
});
