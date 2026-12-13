import { afterEach, expect, it, vi } from 'vitest';
import { sampleDifficulty, warmWcaDifficultyIndex } from '../src/utils/wca-difficulty-index.js';

const source = vi.hoisted(() => ({ revision: 'a', rows: [] as object[] }));
vi.mock('../src/db/connection.js', () => ({
  query: async () => [{ layout: { length: 6 }, revision: source.revision }],
  sql: () => ({ cursor: () => [source.rows] }),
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

it('reuses only complete sets up to 256 slots and isolates filters, counts and revisions', async () => {
  source.rows = Array.from({ length: 524 }, (_, i) => row(i,
    i < 10 ? '{0,1,1,1,1,1}' : i < 266 ? '{1,1,1,1,1,1}' : i < 523 ? '{2,2,2,2,2,2}' : '{}'));
  await warmWcaDifficultyIndex();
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
  expect(random.mock.calls.length).toBeLessThan(256); // shuffle only
  expect(ids(2)).toHaveLength(50);
  random.mockClear();
  expect(ids(2)).toHaveLength(50);
  expect(random.mock.calls.length).toBeGreaterThan(256); // a sample of 257 must be drawn again
  source.revision = 'b';
  source.rows = [row(999, '{0,0,0,0,0,0}')];
  await warmWcaDifficultyIndex();
  expect(sampleDifficulty({ ...input, revision: 'b' }, 50)).toMatchObject([{ n: 999 }]);
});
