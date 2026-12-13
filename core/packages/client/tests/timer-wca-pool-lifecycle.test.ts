import { afterEach, expect, it, vi } from 'vitest';
import { createTimerWcaDifficultyDataAdapter, timerWcaDraftQuery } from '@cuberoot/shared/timer/wca-difficulty-data';
import { DEFAULT_TIMER_WCA_SOURCE_SETTINGS } from '@cuberoot/shared/timer/wca-source-config';
import { createWcaScramblePool, type WcaPoolDependencies, type WcaSourceSpec } from '@cuberoot/timer-ui/wca-scramble-pool';
const spec: WcaSourceSpec = { event: '333', mode: 'date', comp: '', compName: '', round: '', group: '', from: '', to: '', optimal: false };
const item = (n: number) => ({ scramble: 'R U', ci: 'Same2026', cn: 'Same', e: '333', r: '1', g: 'A', n, x: 0 });
const response = (rows: unknown[]) => new Response(JSON.stringify({ scrambles: rows }), { status: 200 });
const difficulty = { getCompetitionCoverage: () => null, probeCompetitionCoverage: async () => null } as unknown as WcaPoolDependencies['difficulty'];
const pools: ReturnType<typeof createWcaScramblePool>[] = [];
function pool(fetcher: typeof fetch, extra: Partial<WcaPoolDependencies> = {}) {
  const value = createWcaScramblePool({ apiUrl: p => p, fetcher, loadCompetition: async () => [], loadExamples: async () => null, difficulty, storage: () => null, ...extra });
  pools.push(value); return value;
}
afterEach(() => { pools.splice(0).forEach(p => p.dispose()); vi.useRealTimers(); });
const half: WcaSourceSpec = { ...spec, optimal: true,
  diff: { variant: 'half_xcross', stage: 'half_cross', colors: 'BGORWY', steps: [0], merged: true } };
const draftQuery = timerWcaDraftQuery('333', { ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS,
  wcaScrambleMode: 'comp', wcaComp: '', wcaDateFrom: '2025-01-01', wcaDifficultyOn: true,
  wcaUseOptimal: true, wcaDiffVariant: 'half_xcross',
  wcaDiffStage: 'half_cross', wcaDiffColors: 'BGORWY', wcaDiffSteps: [0], wcaDiffMerged: true });
it('hands off one pending draft draw without serving slots until Apply', async () => {
  vi.useFakeTimers();
  let deliver!: (value: Response) => void;
  const fetcher = vi.fn(() => new Promise<Response>(resolve => { deliver = resolve; }));
  const adapter = createTimerWcaDifficultyDataAdapter({ apiUrl: p => p, statsUrl: p => p, fetcher });
  const p = pool(fetcher, { difficulty: adapter });
  adapter.prepareRandom!(draftQuery + '&from=2025-01-01')();
  const close = adapter.prepareRandom!(draftQuery);
  await vi.advanceTimersByTimeAsync(100);
  expect(fetcher).toHaveBeenCalledOnce();
  expect(p.wcaPoolProgress(half)).toBeNull();
  close();
  const first = p.nextWcaRow(half);
  expect(fetcher).toHaveBeenCalledOnce();
  deliver(response([item(1), item(2)]));
  expect((await first)?.meta?.n).toBe(1);
  expect(p.wcaPoolProgress(half)).toEqual({ total: 2, seen: 1 });
  expect(adapter.takePreparedRandom!(draftQuery, new AbortController().signal)).toBeUndefined();
});
it('takes a parsed draft on the first synchronous history read without a blank slot', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => response([item(1), item(2)]));
  const adapter = createTimerWcaDifficultyDataAdapter({ apiUrl: p => p, statsUrl: p => p, fetcher });
  const p = pool(fetcher, { difficulty: adapter });
  adapter.prepareRandom!(draftQuery);
  await vi.advanceTimersByTimeAsync(20);
  expect(p.wcaPoolProgress(half)).toBeNull();
  const cancelDrag = adapter.prepareRandom!(draftQuery + '&from=2025-01-01');
  await vi.advanceTimersByTimeAsync(20);
  cancelDrag();
  expect(adapter.takeReadyRandom!(draftQuery + '&from=2025-01-01')).toBeUndefined();
  expect(p.peekWcaRow(half)?.meta?.n).toBe(1);
  expect(p.wcaPoolProgress(half)).toEqual({ total: 2, seen: 1 });
  expect(adapter.takeReadyRandom!(draftQuery)).toBeUndefined();
  expect(p.peekWcaRow(half)?.meta?.n).toBe(2);
  expect(fetcher).toHaveBeenCalledOnce();
});
it('keeps different dates separate and retries a failed speculative request normally', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => response([item(2)]))
    .mockResolvedValueOnce(new Response('', { status: 503 }));
  const adapter = createTimerWcaDifficultyDataAdapter({ apiUrl: p => p, statsUrl: p => p, fetcher });
  const p = pool(fetcher, { difficulty: adapter });
  adapter.prepareRandom!(draftQuery);
  await vi.advanceTimersByTimeAsync(100);
  expect((await p.nextWcaRow(half))?.meta?.n).toBe(2);
  fetcher.mockResolvedValueOnce(response([item(3)]));
  adapter.prepareRandom!(draftQuery);
  await vi.advanceTimersByTimeAsync(100);
  expect((await p.nextWcaRow({ ...half, from: '2025-01-01' }))?.meta?.n).toBe(2);
  expect(fetcher).toHaveBeenCalledTimes(4);
});
it('falls back promptly if a preview transport ignores cancellation', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => response([item(4)]))
    .mockImplementationOnce(() => new Promise<Response>(() => {}));
  const adapter = createTimerWcaDifficultyDataAdapter({ apiUrl: p => p, statsUrl: p => p, fetcher });
  const p = pool(fetcher, { difficulty: adapter });
  adapter.prepareRandom!(draftQuery);
  await vi.advanceTimersByTimeAsync(100);
  const first = p.nextWcaRow(half);
  await vi.advanceTimersByTimeAsync(200);
  expect((await first)?.meta?.n).toBe(4);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it('a cancelled waiter cannot eat an official slot or abort another waiter sharing its fill', async () => {
  let deliver!: (value: Response) => void;
  const fetcher = vi.fn(() => new Promise<Response>(resolve => { deliver = resolve; }));
  const p = pool(fetcher);
  const abort = new AbortController();
  const first = p.nextWcaRow(spec, abort.signal);
  const second = p.nextWcaRow(spec);
  abort.abort();
  deliver(response([item(1), item(2)]));
  expect(await first).toBeNull();
  expect((await second)?.meta?.n).toBe(1);
  expect((await p.nextWcaRow(spec))?.meta?.n).toBe(2);
  expect(p.wcaPoolProgress(spec)).toEqual({ total: 2, seen: 2 });
  await p.nextWcaRow(spec);
  expect(fetcher).toHaveBeenCalledOnce();
});
it('bounds a fetch that ignores abort and rejects its late results after a replacement fill', async () => {
  vi.useFakeTimers();
  let late!: (value: Response) => void;
  const fetcher = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => { late = resolve; })).mockResolvedValue(response([item(2)]));
  const p = pool(fetcher, { requestTimeoutMs: 20 });
  const first = p.nextWcaRow(spec);
  await vi.advanceTimersByTimeAsync(20);
  expect(await first).toBeNull();
  expect(p.isWcaSourceEmpty(spec)).toBe(false);
  expect((await p.nextWcaRow(spec))?.meta?.n).toBe(2);
  late(response([item(1)]));
  await vi.advanceTimersByTimeAsync(1);
  expect((await p.nextWcaRow(spec))?.meta?.n).toBe(2);
});
it('200 empty is retryable and a bounded date sample is never declared a closed set', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(response([])).mockImplementation(() => Promise.resolve(response([item(1)])));
  const p = pool(fetcher);
  const dated = { ...spec, from: '2026-01-01' };
  expect(await p.nextWcaRow(dated)).toBeNull();
  expect(p.isWcaSourceEmpty(dated)).toBe(false);
  expect((await p.nextWcaRow(dated))?.meta?.n).toBe(1);
  expect(p.wcaPoolProgress(dated)).toBeNull();
  await p.nextWcaRow(dated);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
it('source cancellation settles promptly and cannot overwrite the new same-source queue', async () => {
  let late!: (value: Response) => void;
  const fetcher = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => { late = resolve; })).mockResolvedValue(response([item(3)]));
  const p = pool(fetcher);
  const abort = new AbortController();
  const old = p.nextWcaRow(spec, abort.signal);
  abort.abort(); p.cancelSource(spec);
  const current = p.nextWcaRow(spec);
  expect(await old).toBeNull();
  expect((await current)?.meta?.n).toBe(3);
  late(response([item(1)]));
  await Promise.resolve();
  expect((await p.nextWcaRow(spec))?.meta?.n).toBe(3);
});
it('recovers after an examples loader ignores cancellation and never settles', async () => {
  vi.useFakeTimers();
  const loadExamples = vi.fn().mockImplementationOnce(() => new Promise(() => {})).mockResolvedValue(null);
  const fetcher = vi.fn(async () => response([{ ...item(1), e: '222', scramble: "R' U' F U F R' U2 F U2" }]));
  const p = pool(fetcher, { loadExamples, requestTimeoutMs: 20 });
  const filtered: WcaSourceSpec = { ...spec, event: '222', typeFilter: 'nobar' };
  const first = p.nextWcaRow(filtered);
  await vi.advanceTimersByTimeAsync(20);
  expect(await first).toBeNull();
  expect((await p.nextWcaRow(filtered))?.meta?.n).toBe(1);
  expect(loadExamples).toHaveBeenCalledTimes(2);
  expect(p.isWcaSourceEmpty(filtered)).toBe(false);
});
it('migrates a legacy source only once across factory restarts after consuming its queue', async () => {
  vi.useFakeTimers();
  const values = new Map<string, string>();
  const storage: Storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); },
    get length() { return values.size; }, clear: () => values.clear(), key: index => [...values.keys()][index] ?? null, removeItem: key => { values.delete(key); } };
  const { scramble, ...meta } = item(1);
  const restoreSource = vi.fn(() => [{ scramble, meta: { ...meta, x: 0 as const }, slot: null }]);
  const deps = { storage: () => storage, restoreSource };
  const fetcher = vi.fn(async () => response([]));
  const first = pool(fetcher, deps);
  expect(first.peekWcaRow(spec)?.meta?.n).toBe(1);
  await vi.advanceTimersByTimeAsync(601);
  first.dispose();
  const second = pool(fetcher, deps);
  expect(await second.nextWcaRow(spec)).toBeNull();
  expect(restoreSource).toHaveBeenCalledOnce();
});
it('keeps one competition queue when coverage changes from unknown to unindexed', async () => {
  let coverage: boolean | null = null;
  const adapter = { ...difficulty, getCompetitionCoverage: () => coverage,
    probeCompetitionCoverage: async () => { coverage = false; return false; } };
  const loadCompetition = vi.fn(async () => [1, 2, 3].map(n => ({ eventId: '333', roundTypeId: '1', groupId: 'A', scrambleNumber: n, isExtra: false, scramble: 'R U', optimalScramble: null })));
  const p = pool(vi.fn(), { difficulty: adapter, loadCompetition });
  const filtered: WcaSourceSpec = { ...spec, mode: 'comp', comp: 'Same2026', optimal: true,
    diff: { variant: 'std', stage: 'cross', colors: 'WY', steps: [3], merged: false } };
  const identity = p.sourceKey(filtered);
  expect((await p.nextWcaRow(filtered))?.meta?.n).toBe(1);
  expect(coverage).toBe(false);
  expect(p.sourceKey(filtered)).toBe(identity);
  expect((await p.nextWcaRow(filtered))?.meta?.n).toBe(2);
  expect((await p.nextWcaRow(filtered))?.meta?.n).toBe(3);
  expect(loadCompetition).toHaveBeenCalledOnce();
});

it('uses an ordinary draw’s reserve for 2–9 and 3–8 without a request, a false closed set or wrong colours', async () => {
  vi.useFakeTimers();
  const reserve = {
    variants: { half_xcross: { half_xcross: { B: 1, G: 2, O: 3, R: 4, W: 5, Y: 6 } } },
    rows: Array.from({ length: 24 }, (_, i) => ({
      item: { ...item(i + 1), o: 'U R' },
      steps: [1, 1, 1, 1, ...([0, 11].includes(i) ? [1, 2] : i === 12 ? [9, 9] : i === 13 ? [255, 255] : [4, 6])],
    })),
  };
  const fetcher = vi.fn(async (_url: unknown) => new Response(JSON.stringify({ scrambles: [item(100)], reserve })));
  const adapter = createTimerWcaDifficultyDataAdapter({ apiUrl: p => p, statsUrl: p => p, fetcher });
  const p = pool(fetcher, { difficulty: adapter });
  await p.nextWcaRow(spec);
  expect(fetcher.mock.calls[0][0]).toContain('&reserve=1');
  expect(fetcher.mock.calls[0][0]).not.toContain('steps=');
  const xc = (steps: number[]) => ({ ...half, diff: { ...half.diff!, stage: 'half_xcross', colors: 'WY', steps } });
  const wide = xc([2,3,4,5,6,7,8,9]), middle = xc([3,4,5,6,7,8]);
  const query = timerWcaDraftQuery('333', { ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS,
    wcaDifficultyOn: true, wcaDiffVariant: 'half_xcross', wcaDiffStage: 'half_xcross',
    wcaDiffColors: 'WY', wcaDiffSteps: wide.diff.steps });
  adapter.prepareRandom!(query);
  await vi.advanceTimersByTimeAsync(100);
  expect(adapter.takeReadyRandom!(query + '&from=2026-02-02')).toBeUndefined();
  expect(adapter.takeReadyRandom!(query.replace('colors=WY', 'colors=BGORWY'))).toBeUndefined();
  expect(p.peekWcaRow(wide)).toMatchObject({ scramble: 'U R', meta: { n: 2 } });
  expect(p.peekWcaRow(middle)?.meta?.n).toBe(15);
  expect(p.wcaPoolProgress(wide)).toBeNull();
  expect(p.wcaPoolProgress(middle)).toBeNull();
  expect(fetcher).toHaveBeenCalledOnce();
  expect(adapter.takeReadyRandom!(query)).toBeUndefined();
});
