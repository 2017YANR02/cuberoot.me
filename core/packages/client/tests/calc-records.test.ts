import { afterEach, expect, it, vi } from 'vitest';
import { getAvgWR12, getPlayerOverride, isWR, load } from '@/app/[lang]/calc/_components/engine/wr_data';

afterEach(() => { vi.unstubAllGlobals(); });

it('loads records for all events without activating either player, retrying after failure', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({
      '333': { single: 251, avg_1: 351, avg_2: 367 },
      '444': { single: 1800, avg_1: 2000, avg_2: 2100 },
      '333mbf': {},
    }));
  vi.stubGlobal('fetch', fetch);
  await load();
  expect(isWR('333', 'single', 251)).toBe(false);
  await Promise.all([load(), load()]);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(isWR('333', 'single', 251)).toBe(true);
  expect(isWR('333', 'single', 252)).toBe(false);
  expect(getAvgWR12('333')).toEqual([351, 367]);
  expect(getAvgWR12('444')).toEqual([2000, 2100]);
  expect(getAvgWR12('333mbf')).toBeNull();
  expect([getPlayerOverride(0), getPlayerOverride(1)]).toEqual([null, null]);
});
