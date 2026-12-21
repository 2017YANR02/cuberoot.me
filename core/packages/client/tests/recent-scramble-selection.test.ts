import { afterEach, describe, expect, it, vi } from 'vitest';
import { recentScramblesHome, type RecentScramblesJson, type DistributionJson } from '@cuberoot/shared/recent-scrambles';
import { diversifyRecentScrambles, matchesRecentMoves } from '@/lib/recent-scramble-selection';

describe('homepage scramble highlights', () => {
  const meta = { ci: 'Open2026', cn: 'Open 2026', cd: '2026-12-05', r: 'f', g: 'A', n: 1, e: '333oh' };
  const data: RecentScramblesJson = {
    export_date: '2026-12-10', new_count: 3, meta: { a: meta, b: meta, c: meta },
    scr: { a: 'R', b: "R U R' F F'", c: 'F' }, opt: { b: "R U R'" },
    rank: { std: { cross: { W: { 1: [['b', 'W'], ['a', 'W']], 2: [['b', 'W'], ['c', 'W']] } } } },
  };
  const dist: DistributionJson = { sets: { wca: { variants: {
    std: { data: { cross: { W: { counts: { 1: 1, 2: 9 } } } } },
  } } } };
  const home = recentScramblesHome(data, dist);
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('shares one small request, keeping tie order, optimal notation and attribution', async () => {
    const { loadRecentScrambleHighlights } = await import('@/lib/recent-scrambles');
    const now = vi.spyOn(Date, 'now').mockReturnValue(0);
    const fetch = vi.fn(async () => Response.json(home));
    vi.stubGlobal('fetch', fetch);
    const [snapshot] = await Promise.all([loadRecentScrambleHighlights(), loadRecentScrambleHighlights()]);
    expect(await loadRecentScrambleHighlights()).toBe(snapshot);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/recent_scrambles_home.json'), expect.anything());
    expect(snapshot?.items).toMatchObject([
      { id: 'b', scramble: "R U R'", optimal: true, p: 0.1, meta },
      { id: 'a', scramble: 'R', optimal: false, p: 0.1, meta },
    ]);
    now.mockReturnValue(60_001);
    await loadRecentScrambleHighlights();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each(['missing', 'malformed'])('derives the same cards if the published summary is %s', async kind => {
    const { loadRecentScrambleHighlights } = await import('@/lib/recent-scrambles');
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('recent_scrambles_home')) {
        if (kind === 'missing') return new Response(null, { status: 404 });
        return Response.json({ ...home, items: [{ ...home.items[0], p: 'invalid' }] });
      }
      return Response.json(url.includes('distribution') ? dist : data);
    });
    expect(await loadRecentScrambleHighlights()).toEqual(home);
  });
});

describe('recent scramble browsing', () => {
  it('spreads stages and competitions without repeating a scramble', () => {
    const rows = [
      { id: 'a', uiVariant: 'eo', metric: 'xc', comp: 'A' },
      { id: 'b', uiVariant: 'eo', metric: 'xc', comp: 'A' },
      { id: 'a', uiVariant: 'std', metric: 'cross', comp: 'A' },
      { id: 'c', uiVariant: 'std', metric: 'cross', comp: 'A' },
      { id: 'd', uiVariant: 'std', metric: 'cross', comp: 'B' },
      { id: 'e', uiVariant: 'eo', metric: 'xc', comp: 'C' },
    ];
    expect(diversifyRecentScrambles(rows, row => row.comp).map(row => row.id)).toEqual(['a', 'd', 'e', 'c', 'b']);
    expect(rows.map(row => row.id)).toEqual(['a', 'b', 'a', 'c', 'd', 'e']);
  });
  it('keeps zero-move filters and distinguishes a ceiling from an exact depth', () => {
    expect([0, 1, 4, 5, 6].filter(n => matchesRecentMoves(n, 5, 'max'))).toEqual([0, 1, 4, 5]);
    expect([0, 1, 4, 5, 6].filter(n => matchesRecentMoves(n, 5, 'exact'))).toEqual([5]);
    expect([0, 1].filter(n => matchesRecentMoves(n, 0, 'exact'))).toEqual([0]);
    expect(matchesRecentMoves(8, null, 'max')).toBe(true);
  });
});
