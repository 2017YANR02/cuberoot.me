import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Mini Program lookup localization and theme chrome sync', () => {
  it('localizes announced competition names and cities', async () => {
    vi.doMock('../src/lib/auth', () => ({
      requestJson: vi.fn(async () => ({
        comps: [{
          id: 'BeijingOpen2026',
          name: 'Beijing Open 2026',
          name_zh: '北京公开赛2026',
          city: 'Beijing',
          country: 'CN',
          start_date: '2026-06-06',
          end_date: '2026-06-07',
        }],
      })),
    }));
    const { fetchAnnouncedCompetitions } = await import('../src/lib/announced-competitions');
    try {
      expect(await fetchAnnouncedCompetitions()).toEqual([{
        id: 'BeijingOpen2026',
        title: '北京公开赛',
        detail: '2026-06-06~07 北京',
      }]);
    } finally {
      vi.doUnmock('../src/lib/auth');
    }
  });

  it.each(['douyin', 'wechat'])('localizes historical competition names and cities on %s players page', async target => {
    let pageOptions: Record<string, any> = {};
    vi.stubGlobal('Page', (opts: Record<string, any>) => { pageOptions = opts; });
    vi.stubGlobal(target === 'douyin' ? 'tt' : 'wx', { setNavigationBarTitle: vi.fn(), pageScrollTo: vi.fn() });
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', target);
    vi.doMock('../src/lib/public-query', () => ({
      publicQuery: vi.fn(async (path: string) => {
        if (path === '/stats/comp_names_zh.json') return { ' Shanghai Open 2026': '上海公开赛2026' };
        return {
          profile: { person: { name: 'Xuanyi Geng (耿暄一)', country_iso2: 'CN' }, personal_records: {} },
          comps: [{
            id: 'ShanghaiOpen2026', name: 'Shanghai Open 2026', city: 'Shanghai', country_iso2: 'CN',
            start_date: '2026-06-13', end_date: '2026-06-13',
          }, {
            id: 'WC2025',
            name: "Rubik's WCA World Championship 2025",
            city: 'Shanghai',
            country_iso2: 'CN',
            start_date: '2025-07-03',
            end_date: '2025-07-06',
          }],
        };
      }),
    }));
    try {
      await import('../src/pages/players/index');
      const page: Record<string, any> = {
        ...pageOptions,
        data: structuredClone(pageOptions.data),
        competitions: [],
        sequence: 0,
        setData(patch: Record<string, unknown>) { Object.assign(this.data, patch); },
      };
      await page.lookup('2023GENG02');
      expect(page.data.detail.history).toEqual([{
        id: 'ShanghaiOpen2026', name: '上海公开赛', detail: '2026-06-13 上海',
      }, {
        id: 'WC2025',
        name: '鲁比克世界锦标赛',
        detail: '2025-07-03~06 上海',
      }]);
    } finally {
      vi.doUnmock('../src/lib/public-query');
    }
  });

  it.each(['douyin', 'wechat'])('localizes world, national and recent records on %s', async target => {
    let pageOptions: Record<string, any> = {};
    vi.stubGlobal('Page', (opts: Record<string, any>) => { pageOptions = opts; });
    vi.stubGlobal(target === 'douyin' ? 'tt' : 'wx', { setNavigationBarTitle: vi.fn() });
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', target);
    vi.doMock('../src/lib/public-query', () => ({
      publicQuery: vi.fn(async (path: string) => {
        if (path === '/stats/comp_names_zh.json') return { 'Shanghai Open 2026': '上海公开赛2026' };
        if (path === '/wca/recent-records?v=2') {
          return {
            records: [{
              id: 'r1', tag: 'WR', type: 'single', attemptResult: 305,
              eventId: '333', personName: 'Xuanyi Geng (耿暄一)', countryIso2: 'CN',
              competitionId: 'WC2025',
            }, {
              id: 'r2', tag: 'WR', type: 'single', attemptResult: 310,
              eventId: '333', personName: 'A', countryIso2: 'CN',
              competitionId: 'BeijingOpen2026', competitionName: 'Beijing Open 2026', competitionNameZh: '北京公开赛2026',
            }, {
              id: 'r3', tag: 'WR', type: 'single', attemptResult: 320,
              eventId: '333', personName: 'B', countryIso2: 'US',
              competitionId: 'Seattle2026', competitionName: 'Seattle Winter Open 2026', competitionNameZh: null,
            }, {
              id: 'r4', tag: 'NR', type: 'single', attemptResult: 330,
              eventId: '333', personName: 'C', countryIso2: 'US', competitionId: 'UnknownOpen2026',
            }],
          };
        }
        return {
          updated: '2026-01-01',
          rows: [{
            e: '333', t: 's', l: 'WR', v: 305, d: '2025-07-05',
            p: '2023GENG02', pn: 'Xuanyi Geng (耿暄一)', pc: 'CN',
            c: 'WC2025', cn: "Rubik's WCA World Championship 2025", a: null,
          }, {
            e: '222', t: 's', l: 'WR', v: 42, d: '2026-06-13',
            p: '2023GENG02', pn: 'Xuanyi Geng (耿暄一)', pc: 'CN',
            c: 'ShanghaiOpen2026', cn: 'Shanghai Open 2026', a: null,
          }],
        };
      }),
    }));
    try {
      await import('../src/pages/records/index');
      const page: Record<string, any> = {
        ...pageOptions,
        data: structuredClone(pageOptions.data),
        sequence: 0,
        allRows: [],
        setData(patch: Record<string, unknown>) { Object.assign(this.data, patch); },
      };
      await page.load(0);
      expect(page.data.rows).toContainEqual(expect.objectContaining({ competition: '2025-07-05 鲁比克世界锦标赛' }));
      expect(page.data.rows).toContainEqual(expect.objectContaining({ competition: '2026-06-13 上海公开赛' }));
      await page.load(1);
      expect(page.data.rows).toContainEqual(expect.objectContaining({ competition: '2026-06-13 上海公开赛' }));
      await page.load(2);
      expect(page.data.rows.map((row: { competition: string }) => row.competition)).toEqual([
        '世界锦标赛2025', '北京公开赛2026', 'Seattle Winter Open 2026', 'Unknown Open 2026',
      ]);
    } finally {
      vi.doUnmock('../src/lib/public-query');
    }
  });

  it('skips the dictionary in English and still shows readable names when translation is offline', async () => {
    const query = vi.fn().mockRejectedValue(new Error('offline'));
    vi.doMock('../src/lib/public-query', () => ({ publicQuery: query }));
    try {
      const { loadLookupNames, lookupCompetitionName } = await import('../src/lib/lookup-competition-name');
      await loadLookupNames(false);
      expect(query).not.toHaveBeenCalled();
      expect(lookupCompetitionName('ShanghaiOpen2026', 'Shanghai Open 2026', false, '2026-06-13', '上海公开赛2026'))
        .toBe('Shanghai Open');
      await loadLookupNames(true);
      expect(lookupCompetitionName('ShanghaiOpen2026', undefined, true)).toBe('Shanghai Open 2026');
    } finally {
      vi.doUnmock('../src/lib/public-query');
    }
  });

  it('syncs Douyin native navigation bar and tab bar colors with dark and light theme changes', async () => {
    let appOptions: Record<string, any> = {};
    let themeListener: ((res: { theme: 'light' | 'dark' }) => void) | undefined;
    const setNavigationBarColor = vi.fn();
    const setBackgroundColor = vi.fn();
    const setTabBarStyle = vi.fn();
    const pageSetData = vi.fn();
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', 'douyin');
    vi.stubGlobal('App', (opts: Record<string, any>) => { appOptions = opts; });
    vi.stubGlobal('getCurrentPages', () => [{ setData: pageSetData }]);
    vi.stubGlobal('tt', {
      getAppBaseInfo: () => ({ theme: 'dark' }),
      getSystemInfoSync: () => ({ theme: 'dark' }),
      getStorageSync: () => ({ items: [], light: null, dark: null }),
      onThemeChange: (fn: (res: { theme: 'light' | 'dark' }) => void) => { themeListener = fn; },
      onWindowResize: vi.fn(),
      setTabBarItem: vi.fn(),
      setNavigationBarColor,
      setBackgroundColor,
      setTabBarStyle,
    });
    await import('../src/douyin/app');
    appOptions.onLaunch();
    expect(setNavigationBarColor).toHaveBeenLastCalledWith({ backgroundColor: '#111111', frontColor: '#ffffff' });
    expect(setTabBarStyle).toHaveBeenLastCalledWith({
      backgroundColor: '#111111',
      color: '#a3a3a3',
      selectedColor: '#87b6ff',
      borderStyle: 'black',
    });

    themeListener?.({ theme: 'light' });
    expect(setNavigationBarColor).toHaveBeenLastCalledWith({ backgroundColor: '#ffffff', frontColor: '#000000' });
    expect(setTabBarStyle).toHaveBeenLastCalledWith({
      backgroundColor: '#ffffff',
      color: '#626874',
      selectedColor: '#2563eb',
      borderStyle: 'white',
    });
    expect(pageSetData).toHaveBeenLastCalledWith({ nativeWallpaper: null, wallScheme: 'light' });
  });
});
