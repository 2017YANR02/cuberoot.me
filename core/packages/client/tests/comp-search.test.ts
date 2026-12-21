import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveCnProvince } from '@/lib/city-localize';
import { competitionSuggestions, isCancelledComp, competitionMatcher, loadComps, loadLandingComps, searchComps, type Comp } from '@/lib/comp-search';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

const COMPS: Comp[] = [
  {
    id: 'XiamenOpen2013',
    name: 'Xiamen Open 2013',
    city: 'Xiamen',
    country: 'cn',
    start_date: '2013-09-20',
    end_date: '2013-09-22',
  },
  {
    id: 'FuzhouJiangxiOpen2026',
    name: 'Fuzhou Jiangxi Open 2026',
    city: 'Fuzhou, Jiangxi',
    country: 'cn',
    start_date: '2026-01-01',
    end_date: '2026-01-01',
  },
  {
    id: 'XiamenMalaysiaOpen2026',
    name: 'Xiamen Malaysia Open 2026',
    city: 'Kuala Lumpur',
    country: 'my',
    start_date: '2026-01-01',
    end_date: '2026-01-01',
  },
];

describe('competition picker eligibility', () => {
  // 2026-01-01 00:15 in China, even in cities far west of Beijing.
  const now = Date.parse('2025-12-31T16:15:00Z');
  const current = { ...COMPS[1], longitude_degrees: 88 };
  const future = { ...current, id: 'Scheduled', start_date: '2026-01-02', end_date: '2026-01-02' };
  const ongoing = { ...current, id: 'Ongoing', end_date: '2026-01-02' };

  it.each(['', 'China', 'Open'])('hides future competitions only when requested for query "%s"', query => {
    const comps = [future, current, ongoing];
    expect(competitionSuggestions(query, comps, {}, now)).toContain(future);
    expect(competitionSuggestions(query, comps, { hideFuture: true }, now)).toEqual([current, ongoing]);
    expect(competitionSuggestions(query, comps, { hideFuture: true, hideNotEnded: true }, now)).toEqual([current]);
  });

  it.each(['', 'China', 'Open'])('limits eligible results after filtering for query "%s"', query => {
    const rows = Array.from({ length: 40 }, (_, i) => ({
      ...COMPS[0], id: 'Example' + i, events: i < 20 ? [] : ['3'],
    }));
    expect(competitionSuggestions(query, [...rows, { ...rows[39], id: 'Extra' }], { hideCancelled: true }, now))
      .toEqual(rows.slice(20));
  });
});

describe('competition host country search', () => {
  it.each(['中国', 'China', 'CHINA'])('finds ordinary competitions hosted in %s', (query) => {
    const foreign = { ...COMPS[2], name: 'China Friendship Open' };
    const pool = [...COMPS.slice(0, 2), foreign];
    expect(searchComps(query, pool)).toEqual([COMPS[1], COMPS[0]]);
    expect(pool.filter(competitionMatcher(query))).toEqual(COMPS.slice(0, 2));
  });
});

describe('competition province search', () => {
  it('searches source-provided Chinese names without requiring the WCA name dictionary', () => {
    const comp = { ...COMPS[0], id: 'Example-Open-2026', name: 'Example Open 2026', name_zh: '示例公开赛' };
    expect(searchComps('示例', [comp])).toEqual([comp]);
    expect(searchComps('Example', [comp])).toEqual([comp]);
  });
  it.each(['福建', 'Fujian'])('finds a Chinese competition from its bare city using %s', (query) => {
    expect(searchComps(query, COMPS).map((c) => c.id)).toEqual(['XiamenOpen2013']);
  });

  it('prefers an explicit province segment for ambiguous city names', () => {
    expect(searchComps('江西', COMPS).map((c) => c.id)).toEqual(['FuzhouJiangxiOpen2026']);
    expect(searchComps('福建', COMPS).map((c) => c.id)).not.toContain('FuzhouJiangxiOpen2026');
  });

  it('does not infer a Chinese province for a foreign competition', () => {
    expect(searchComps('福建', [COMPS[2]])).toEqual([]);
  });

  it('finds every current Fujian competition even when the source omits the province', () => {
    const all = ['stats/all_past_comps.json', 'stats/all_upcoming_comps.json']
      .flatMap((path) => JSON.parse(readFileSync(join(REPO_ROOT, path), 'utf8')) as Comp[]);
    const expected = all.filter((comp) => (
      comp.country.toUpperCase() === 'CN'
      && resolveCnProvince(comp.city ?? '')?.zh === '福建'
    ));
    const found = new Set(searchComps('福建', all, all.length).map((comp) => comp.id));

    expect(expected.length).toBeGreaterThan(0);
    expect(expected.filter((comp) => !found.has(comp.id))).toEqual([]);
  });
});

describe('competition index loading', () => {
  it('does not permanently cache an all-source failure as an empty list', async () => {
    const attempts = new Map<string, number>();
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (!url.includes('all_past_comps') && !url.includes('all_upcoming_comps')) {
        return new Response('unavailable', { status: 503 });
      }
      const attempt = (attempts.get(url) ?? 0) + 1;
      attempts.set(url, attempt);
      if (attempt === 1) return new Response('unavailable', { status: 503 });
      if (url.includes('all_past_comps')) {
        return new Response(JSON.stringify([{
          id: 'Recovered2026',
          name: 'Recovered Open 2026',
          city: 'Recovered City',
          country: 'US',
          start_date: '2026-08-30',
          end_date: '2026-08-30',
        }]), { status: 200 });
      }
      return new Response('[]', { status: 200 });
    }));

    await expect(loadComps()).rejects.toThrow('competition indexes unavailable');
    await expect(loadComps()).resolves.toMatchObject([{ id: 'Recovered2026' }]);
  });
});

it('only suspects cancellation for an explicitly empty historical event list past the cutoff', () => {
  const cutoff = '2013-09-23';
  expect(isCancelledComp(COMPS[0], cutoff)).toBe(false);
  expect(isCancelledComp({ ...COMPS[0], events: ['3'] }, cutoff)).toBe(false);
  expect(isCancelledComp({ ...COMPS[0], events: [] }, '2013-09-22')).toBe(false);
  expect(isCancelledComp({ ...COMPS[0], events: [] }, cutoff)).toBe(true);
});

it('keeps actual results on overlap and distinguishes plans from results while waiting', async () => {
  const upcoming = COMPS.map(c => ({ ...c, events: ['3'], rounds: { '3': 3 }, registered: 170, event_regs: { '3': 165 } }));
  const past = [
    { ...COMPS[0], events: ['3'], competitors: 161, rounds: { '3': 2 }, event_regs: { '3': 155 } },
    { ...COMPS[1], events: ['4'], planned_rounds: { '4': 1 } },
    { ...COMPS[2], events: [], competitor_limit: 180 },
  ];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    return Response.json(url.includes('recent_past_comps') ? past : url.includes('all_upcoming_comps') ? upcoming.slice(0, 2) : {});
  }));
  const rows = await loadLandingComps();
  expect(rows[0]).toEqual(past[0]);
  expect(rows[1]).toMatchObject({
    events: ['4', '3'], planned_rounds: { '3': 3, '4': 1 },
    registered: 170, registered_by_event: { '3': 165 },
  });
  expect(rows[1]).not.toHaveProperty('competitors');
  expect(rows[1]).not.toHaveProperty('rounds');
  expect(rows[1]).not.toHaveProperty('event_regs');
  expect(rows[2]).toEqual(past[2]);
});
