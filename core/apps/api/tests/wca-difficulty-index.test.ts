import { afterEach, expect, it, vi } from 'vitest';
import { sampleDifficulty, sampleWcaReserve, warmWcaDifficultyIndex, wcaDifficultyMemory } from '../src/utils/wca-difficulty-index.js';

const source = vi.hoisted(() => ({ revision: 'a', rows: [] as object[] }));
vi.mock('../src/db/connection.js', () => ({
  query: async () => [{ layout: { length: 6, variants: { half_xcross: {
    half_xcross: { B: 1, G: 2, O: 3, R: 4, W: 5, Y: 6 },
  } } }, revision: source.revision }],
  sql: () => ({ cursor: () => Array.from({ length: Math.ceil(source.rows.length / 4096) }, (_, i) => source.rows.slice(i * 4096, (i + 1) * 4096)) }),
}));
vi.mock('node:fs/promises', () => ({
  open: async () => { throw new Error('no disk cache'); },
  mkdir: async () => { throw new Error('read-only test'); },
  unlink: async () => {},
}));

const row = (n: number, steps: string) => ({
  event_id: '333', competition_id: 'Test2026', name: 'Test', round_type_id: '1',
  group_id: 'A', is_extra: 0, scramble_num: n, scramble: 'R U', day: n,
  optimal_scramble: null, htm: null, occurrence: 1, steps,
});
const input = { revision: 'a', metric: [1, 2, 3, 4, 5, 6], events: ['333'],
  bins: [0], optimal: true, from: '', to: '' };
afterEach(() => { vi.restoreAllMocks(); });

it('reuses only complete sets up to 2048 slots and isolates filters, counts and revisions', async () => {
  source.rows = Array.from({ length: 4108 }, (_, i) => row(i,
    i < 10 ? '{0,1,1,1,1,1}' : i < 2058 ? '{1,1,1,1,1,1}' : i < 4107 ? '{2,2,2,2,2,2}' : '{}'));
  await warmWcaDifficultyIndex();
  await new Promise<void>(resolve => setImmediate(resolve));
  await new Promise<void>(resolve => setImmediate(resolve));
  // Probe the missing slot each time so the first draw has to enumerate the pool.
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.99999);
  const ids = (bin: number, count = 50) => (sampleDifficulty({ ...input, bins: [bin] }, count) as { n: number }[]).map(r => r.n);
  expect(new Set(ids(0))).toEqual(new Set(Array.from({ length: 10 }, (_, i) => i)));
  expect(ids(0, 3)).toHaveLength(3);
  expect(ids(0)).toHaveLength(10);
  expect(sampleDifficulty({ ...input, metric: [2] }, 50)).toEqual([]);
  expect(sampleDifficulty({ ...input, from: '1970-01-06' }, 50)).toHaveLength(5);
  expect(sampleDifficulty({ ...input, events: ['333oh'] }, 50)).toEqual([]);
  expect(new Set(ids(1)).size).toBe(50);
  random.mockClear();
  expect(ids(1)).toHaveLength(50);
  expect(random.mock.calls.length).toBe(50); // partial draw only
  expect(ids(2)).toHaveLength(50);
  random.mockClear();
  expect(ids(2)).toHaveLength(50);
  expect(random.mock.calls.length).toBeGreaterThan(50); // a sample of 2049 must be drawn again
  source.revision = 'b';
  source.rows = [row(999, '{0,0,0,0,0,0}')];
  await warmWcaDifficultyIndex();
  expect(sampleDifficulty({ ...input, revision: 'b' }, 50)).toMatchObject([{ n: 999 }]);
});

it('excludes both ends for the selected colours without changing eligibility or optimal fallback', async () => {
  const revision = source.revision = 'complement';
  source.rows = [
    { ...row(1, '{2,2,2,2,1,6}'), htm: 17 },
    row(2, '{5,5,5,5,1,1}'),
    row(3, '{1,1,1,1,2,4}'), // 1 for six colours but 2 for WY
    row(4, '{1,1,1,1,10,10}'),
    row(5, '{1,2,1,1,NULL,NULL}'),
    row(6, '{}'),
    { ...row(7, '{5,5,5,5,9,NULL}'), htm: 17 },
    { ...row(8, '{8,8,8,8,8,8}'), event_id: '333oh' },
    row(9, '{9,9,9,9,9,9}'),
  ];
  await warmWcaDifficultyIndex();
  await new Promise<void>(resolve => setImmediate(resolve));
  const selected = { ...input, revision, metric: [5, 6], bins: [2,3,4,5,6,7,8,9] };
  // A short draw must be exhaustive, even if the ordinary 1-step cache
  // contains only the preferred row and the excluded range contains both.
  const ids = (patch: Partial<typeof selected>) =>
    (sampleDifficulty({ ...selected, ...patch }, 50) as { n: number }[]).map(r => r.n).sort();
  expect(ids({ bins: [1] })).toEqual([1]);
  expect(ids({})).toEqual([7]);
  expect(ids({ optimal: false })).toEqual([3,7,9]);
  expect(ids({ to: '1970-01-05' })).toEqual([3]);
  expect(ids({ events: ['333oh'] })).toEqual([8]);
  expect(ids({ metric: input.metric, optimal: false })).toEqual([7,9]);
  expect(ids({ bins: [2, 4, 9], optimal: false })).toEqual([3,7,9]);
});

it.each([2048, 2049])('uses a complete exclusion list only up to 2048 rows (%i excluded)', async count => {
  const revision = source.revision = 'limit-' + count;
  // Neither tail alone crosses the threshold. Only the sum matters.
  source.rows = Array.from({ length: 4608 }, (_, i) => row(i,
    i < 40 ? '{1,1,1,1,1,1}' : i < 100 ? '{2,2,2,2,2,2}' :
      i < count ? '{4,4,4,4,9,9}' : '{4,4,4,4,4,4}'));
  await warmWcaDifficultyIndex();
  await new Promise<void>(resolve => setImmediate(resolve));
  await new Promise<void>(resolve => setImmediate(resolve));
  const selected = { ...input, revision, metric: [5, 6], bins: [3,4,5,6,7,8], optimal: false };
  const low = { ...selected, bins: [1, 2] };
  const all = sampleDifficulty(low, 100) as { n: number }[];
  expect(new Set(all.map(r => r.n))).toEqual(new Set(Array.from({ length: 100 }, (_, i) => i)));
  expect(wcaDifficultyMemory().wcaIncludeBytes).toBe(100 * 4);
  const wide = sampleDifficulty({ ...selected, bins: [...selected.bins, 9] }, 50) as { n: number }[];
  expect(wide.every(r => r.n >= 100)).toBe(true);
  expect(sampleDifficulty(selected, 50)).toHaveLength(50);
  // The wide range excludes 100 rows. The two-tail plan should only
  // retain a second list when both ends combined are within the cap.
  expect(wcaDifficultyMemory().wcaExcludeBytes).toBe(4 * (100 + (count === 2048 ? count : 0)));
  const draw = sampleDifficulty(selected, 50) as { n: number }[];
  expect(new Set(draw.map(r => r.n)).size).toBe(50);
  expect(draw.every(r => r.n >= count)).toBe(true);
});

it('keeps reserve rows independent of the selected range and aligned with the matching snapshot', async () => {
  source.revision = 'reserve';
  source.rows = Array.from({ length: 64 }, (_, i) => row(i, `{1,2,3,4,${i},NULL}`));
  await warmWcaDifficultyIndex();
  const reserve = sampleWcaReserve()!;
  expect(reserve.variants.half_xcross.half_xcross.W).toBe(5);
  expect(new Set(reserve.rows.map(r => r.item.n)).size).toBe(32);
  for (const r of reserve.rows) expect(r.steps).toEqual([1, 2, 3, 4, r.item.n, 255]);
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000);
  expect(sampleWcaReserve()).toBeUndefined();
});
