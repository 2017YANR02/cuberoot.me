import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Douyin lookup localization and theme chrome sync', () => {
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

  it('localizes competition names and cities on Douyin players page', async () => {
    let pageOptions: Record<string, any> = {};
    vi.stubGlobal('Page', (opts: Record<string, any>) => { pageOptions = opts; });
    vi.stubGlobal('tt', { setNavigationBarTitle: vi.fn(), pageScrollTo: vi.fn() });
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', 'douyin');
    vi.doMock('../src/lib/public-query', () => ({
      publicQuery: vi.fn(async () => ({
        profile: { person: { name: 'Xuanyi Geng (耿暄一)', country_iso2: 'CN' }, personal_records: {} },
        comps: [{
          id: 'WC2025',
          name: "Rubik's WCA World Championship 2025",
          city: 'Shanghai',
          country_iso2: 'CN',
          start_date: '2025-07-03',
          end_date: '2025-07-06',
        }],
      })),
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
        id: 'WC2025',
        name: '鲁比克世界锦标赛',
        detail: '2025-07-03~06 上海',
      }]);
    } finally {
      vi.doUnmock('../src/lib/public-query');
    }
  });

  it('localizes competition names on Douyin records page for world and recent scopes', async () => {
    let pageOptions: Record<string, any> = {};
    vi.stubGlobal('Page', (opts: Record<string, any>) => { pageOptions = opts; });
    vi.stubGlobal('tt', { setNavigationBarTitle: vi.fn() });
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', 'douyin');
    vi.doMock('../src/lib/public-query', () => ({
      publicQuery: vi.fn(async (path: string) => {
        if (path === '/wca/recent-records') {
          return {
            records: [{
              id: 'r1', tag: 'WR', type: 'single', attemptResult: 305,
              eventId: '333', personName: 'Xuanyi Geng (耿暄一)', countryIso2: 'CN',
              competitionId: 'WC2025',
            }],
          };
        }
        return {
          updated: '2026-01-01',
          rows: [{
            e: '333', t: 's', l: 'WR', v: 305, d: '2025-07-05',
            p: '2023GENG02', pn: 'Xuanyi Geng (耿暄一)', pc: 'CN',
            c: 'WC2025', cn: "Rubik's WCA World Championship 2025", a: null,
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
      expect(page.data.rows[0].competition).toBe('2025-07-05 鲁比克世界锦标赛');
      await page.load(2);
      expect(page.data.rows[0].competition).toBe('世界锦标赛2025');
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
