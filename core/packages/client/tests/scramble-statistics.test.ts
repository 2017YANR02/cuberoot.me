import { afterEach, describe, expect, it, vi } from 'vitest';
import { COMP_STEP_STAGES, fetchCompSteps, minimumCompSteps } from '@/lib/comp-steps';
import { fetchScrambleStatistics, findStatisticsScramble } from '@/lib/scramble-statistics';

const official = "B2 U2 F2 D L2 D B D2 R2 B2 U D B2 U F D' F2 R";
const optimal = "U' L F L2 U' F L2 U R2 D B' F D' U2 R D R'";
const row = {
  event_id: '333', round_type_id: '2', group_id: 'A', is_extra: false,
  scramble_num: 1, scramble: official, optimal_scramble: optimal,
};
afterEach(() => vi.unstubAllGlobals());

describe('precomputed scramble statistics', () => {
  it('matches reconstruction 2795 through its published optimal equivalent', () => {
    expect(findStatisticsScramble([row], `  ${optimal}  `)?.scramble).toBe(official);
    expect(findStatisticsScramble([row], official.replaceAll(' ', '  '))?.scramble).toBe(official);
    expect(findStatisticsScramble([row], 'R U')).toBeUndefined();
  });

  it('reads stage offsets in W Y R O B G order and preserves zero', () => {
    const values = [5, 5, 6, 5, 7, 6, 8, 9, 10, 11, 12, 13];
    expect(minimumCompSteps(values, 0, ['W', 'Y'])).toBe(5);
    expect(minimumCompSteps(values, 1, ['B', 'G'])).toBe(12);
    expect(minimumCompSteps([0, 1, 2, 3, 4, 5], 0, ['W'])).toBe(0);
  });

  it('does not call incomplete subsets a minimum, or confuse block shard layouts with solver menus', () => {
    expect(minimumCompSteps([-1, 5, 6, 7, 8, 9], 0, ['W', 'Y'])).toBeNull();
    expect(minimumCompSteps([5], 0, ['W', 'Y'])).toBeNull();
    expect(minimumCompSteps(undefined, 0, ['W'])).toBeNull();
    expect(COMP_STEP_STAGES['223']).toEqual(['block223']);
    expect(COMP_STEP_STAGES['123']).toEqual(['fbsquare', 'rouxs1']);
  });

  it('shares in-flight shards, normalizes keys, and does not convert null to zero', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ' R  U ': [null, 0, 6, 5, 7, 6] })));
    vi.stubGlobal('fetch', fetcher);
    const [a, b] = await Promise.all([fetchCompSteps('StatsShared2026', 'std'), fetchCompSteps('StatsShared2026', 'std')]);
    expect(a).toBe(b);
    expect(a?.get('R U')).toEqual([-1, 0, 6, 5, 7, 6]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][1]).toEqual({ cache: 'no-cache' });
  });

  it('retries failed shards and distinguishes errors from unpublished data', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(new Response('{}'))
      .mockResolvedValueOnce(new Response('', { status: 404 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(fetchCompSteps('StatsRetry2026', 'std')).rejects.toThrow('503');
    expect((await fetchCompSteps('StatsRetry2026', 'std'))?.size).toBe(0);
    expect(await fetchCompSteps('StatsMissing2026', 'std')).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('loads the original row for an optimal-only reconstruction and keeps partial results', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('/v1/wca/scrambles?')) return new Response(JSON.stringify([row]));
      if (url.includes('/comp_steps/')) return new Response(JSON.stringify({ [official]: [5, 6, 7, 8, 9, 10] }));
      if (url.includes('/comp_steps_eo/')) return new Response('', { status: 503 });
      return new Response('', { status: 404 });
    }));
    const data = await fetchScrambleStatistics('StatsRecon2026', optimal, true);
    expect(data.steps.std).toEqual([5, 6, 7, 8, 9, 10]);
    expect(data.steps.eo).toBeUndefined();
    expect(data.optimalScramble).toBe(optimal);
    expect(data.failed).toBe(true);
  });
});

it('treats all-404 shards as pending unpublished competition and allows immediate recovery', async () => {
  let published = false;
  const fetcher = vi.fn(async () => published
    ? new Response(JSON.stringify({ 'R U': Array(30).fill(3) }))
    : new Response('', { status: 404 }));
  vi.stubGlobal('fetch', fetcher);
  const pending = await fetchScrambleStatistics('StatsPendingPublish2026', 'R U', false);
  expect(pending.pending).toBe(true);
  expect(pending.failed).toBe(false);
  published = true;
  const recovered = await fetchScrambleStatistics('StatsPendingPublish2026', 'R U', false);
  expect(recovered.pending).toBe(false);
  expect(recovered.failed).toBe(false);
  expect(recovered.steps.daisy).toEqual(Array(30).fill(3));
});

it('reports a missing published shard as a load failure and allows immediate recovery', async () => {
  let repaired = false;
  const fetcher = vi.fn(async (url: string) => repaired || !url.includes('/comp_steps_daisy/')
    ? new Response(JSON.stringify({ 'R U': Array(30).fill(3) }))
    : new Response('', { status: 404 }));
  vi.stubGlobal('fetch', fetcher);
  const missing = await fetchScrambleStatistics('StatsMissingRepair2026', 'R U', false);
  expect(missing.pending).toBe(false);
  expect(missing.failed).toBe(true);
  repaired = true;
  const recovered = await fetchScrambleStatistics('StatsMissingRepair2026', 'R U', false);
  expect(recovered.failed).toBe(false);
  expect(recovered.steps.daisy).toEqual(Array(30).fill(3));
});

it('recovers Shenyang R1 G1 from official stage shards without an optimal-scramble lookup', async () => {
  const original = "D' F2 B2 L' F B D L' F2 L2 D2 R2 U2 R B2 U' F2 L F'";
  const displayed = "U' R U2 R2 U R D R2 F B' U B2 D2 L' D F D2 F";
  vi.stubGlobal('fetch', vi.fn(async () =>
    new Response(JSON.stringify({ [original]: [6, 6, 6, 6, 6, 6] }))));
  const data = await fetchScrambleStatistics('ShenyangOpen2023', displayed, false);
  expect(data.steps.std).toEqual([6, 6, 6, 6, 6, 6]);
  expect((await fetchScrambleStatistics('ShenyangOpen2023', displayed + ' U', false)).steps).toEqual({});
});
