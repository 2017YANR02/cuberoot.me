import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { CompCell } from '@/components/CompCell/CompCell';
import { loadFlagData } from '@/lib/country-flags';

const props = {
  compId: 'GuangzhouGrandOpen2026',
  compName: '2026WCA广州魔方公开赛',
  isZh: true,
  date: '2026-10-05',
};
afterEach(() => vi.unstubAllGlobals());

it('loads translated names first and only adds country tables on demand', async () => {
  vi.resetModules();
  const flags = await import('@/lib/country-flags');
  const files: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    const file = url.split('/').at(-1)!;
    files.push(file);
    if (file === 'cn-comp-names') return Response.json({ names: { Example: '旧名', NewOpen: '新增比赛' } });
    return Response.json(file === 'comp_names_zh.json' ? { Example: '示例赛' } : {});
  });
  const first = flags.loadCompNames();
  expect(files).toEqual(['comp_names_zh.json', 'cn-comp-names']);
  await Promise.all([first, flags.loadCompNames()]);
  expect(flags.compNameZh('Example')).toBe('示例赛');
  expect(flags.compNameZh('NewOpen')).toBe('新增比赛');
  expect(files).not.toContain('comp_countries.json');
  expect(files).not.toContain('person_countries.json');
  const version = flags.compNamesVersion();
  await flags.loadFlagData({ persons: false });
  expect(files).not.toContain('person_countries.json');
  await flags.loadFlagData();
  expect(flags.compNamesVersion()).toBe(version);
  expect(files.filter(file => file.endsWith('.json'))).toEqual([
    'comp_names_zh.json', 'comp_countries.json', 'person_countries.json',
  ]);
});

it('searches published names while the supplement is pending, then picks up new names on the same rows', async () => {
  vi.resetModules();
  const flags = await import('@/lib/country-flags');
  const { searchComps, competitionMatcher } = await import('@/lib/comp-search');
  let finish!: (value: Response) => void;
  const supplement = new Promise<Response>(resolve => { finish = resolve; });
  vi.stubGlobal('fetch', async (url: string) => url.endsWith('cn-comp-names')
    ? supplement : Response.json({ 'Example Open': '示例赛' }));
  const row = { id: 'AnotherOpen', name: 'Another Open', country: 'cn', start_date: '2026-10-02', end_date: '2026-10-02' };
  const ready = flags.loadCompNames();
  await flags.loadCompNames('published');
  expect(flags.compNameZh('Example Open')).toBe('示例赛');
  expect(searchComps('补充赛', [row])).toEqual([]);
  expect(competitionMatcher('补充赛')(row)).toBe(false);
  finish(Response.json({ names: { 'Example Open': '旧名', 'Another Open': '补充赛' } }));
  await ready;
  expect(flags.compNameZh('Example Open')).toBe('示例赛');
  expect(searchComps('补充赛', [row])).toEqual([row]);
  expect(competitionMatcher('补充赛')(row)).toBe(true);
});

it('renders the host flag when a recon has a competition ID but no country', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    ok: true,
    json: async () => url.includes('comp_countries.json')
      ? { GuangzhouGrandOpen2026: 'China' } : {},
  })));
  await loadFlagData({ persons: false });
  const html = renderToStaticMarkup(createElement(CompCell, props));
  expect(html).toContain('fi-cn');
  expect(html).not.toContain('fi-hk');
});

it('preserves an explicit country for competitions missing from the index', () => {
  const html = renderToStaticMarkup(createElement(CompCell, { ...props, compId: '', country: 'HK' }));
  expect(html).toContain('fi-hk');
});

it('does not invent a flag for an unknown competition', () => {
  const html = renderToStaticMarkup(createElement(CompCell, { ...props, compId: 'unknown' }));
  expect(html).not.toContain('fi-');
});
