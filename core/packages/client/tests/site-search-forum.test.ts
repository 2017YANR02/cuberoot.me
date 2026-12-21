// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const { searchForum, loadPersonsIndex, searchLocalPersons } = vi.hoisted(() => ({ searchForum: vi.fn(), loadPersonsIndex: vi.fn(), searchLocalPersons: vi.fn() }));
vi.mock('@/lib/forum-api', () => ({ searchForum }));
vi.mock('@cuberoot/shared/persons-index', () => ({ loadPersonsIndex, searchLocalPersons }));
vi.mock('@/lib/comp-search', () => ({ loadCompetitionSearch: async () => [{ id: 'ShanghaiOpen' }],
  searchComps: (query: string, rows: unknown[]) => query === '上海' ? rows : [] }));
vi.mock('@/lib/recon-api', () => ({ listRecons: async () => [] }));
vi.mock('@/lib/country-flags', () => ({ compNameZh: () => '', flagDataVersion: () => 0, loadCompNames: async () => 1 }));
vi.mock('@/app/[lang]/wiki/glossary.json', () => ({ default: { sections: [] } }));
vi.mock('@/app/[lang]/dev/stack/_lib/stack_meta', () => ({ STACK_TOOLS_META: [] }));
vi.mock('@/app/[lang]/wca/about/[id]/_lib/registry', () => ({ ABOUT_REGISTRY: {} }));

import { useSiteSearch, INITIAL_RENDER_CAP, type SiteSearchResult } from '@/lib/site-search';
import { MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES } from '@cuberoot/shared/mobile-embed';
let latest: SiteSearchResult;
function Probe({ query }: { query: string }) { latest = useSiteSearch(query, 'lazy'); return null; }
let root: Root;
let host: HTMLDivElement;
const render = async (query: string) => { await act(async () => root.render(createElement(Probe, { query }))); };
const advance = async (ms = 300) => { await act(async () => vi.advanceTimersByTimeAsync(ms)); };
const hit = { id: 8, title: '智能魔方接入指南', snippet: '低功耗蓝牙' };

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  loadPersonsIndex.mockReset().mockResolvedValue([]);
  searchLocalPersons.mockReset().mockReturnValue([]);
  searchForum.mockReset().mockResolvedValue({ threads: [hit], total: 15, page: 1, size: INITIAL_RENDER_CAP });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(
    url.includes('/wca/translations?') ? { ready: true, stale: false, results: [{ matches: [] }] }
      : url.includes('/stats/') ? { categories: [] } : url.includes('/platform/') ? { results: [] } : [],
  )));
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
});

it('waits for region confirmation before searching the forum inside the iOS app', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue({} as Window);
  vi.stubGlobal('name', MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES.tools);
  const fetchOther = vi.mocked(fetch).getMockImplementation()!;
  let allowForum = false;
  vi.mocked(fetch).mockImplementation((input, init) => input === '/api/installed-forum'
    ? Promise.resolve(Response.json({ available: allowForum })) : fetchOther(input, init));

  await render('蓝牙');
  await advance();
  expect(searchForum).not.toHaveBeenCalled();
  expect(latest.forumMatches).toEqual([]);

  allowForum = true;
  await act(async () => window.dispatchEvent(new Event('online')));
  await advance();
  expect(searchForum).toHaveBeenCalledOnce();
  expect(latest.forumMatches).toEqual([hit]);

  allowForum = false;
  await act(async () => window.dispatchEvent(new Event('online')));
  expect(latest.forumMatches).toEqual([]);
});

it('searches forum content after typing settles and includes its full count', async () => {
  await render('蓝'); await advance();
  expect(searchForum).not.toHaveBeenCalled();
  await render('蓝牙'); await advance(299);
  expect(latest.forumSearchPending).toBe(true);
  expect(searchForum).not.toHaveBeenCalled();
  await advance(1);
  expect(searchForum).toHaveBeenCalledExactlyOnceWith('蓝牙', 1, INITIAL_RENDER_CAP, expect.any(AbortSignal));
  expect(latest.forumMatches).toEqual([hit]);
  expect(latest.forumTotal).toBe(15);
  expect(latest.totalCount).toBe(15);
  expect(latest.forumSearchPending).toBe(false);
});

it('aborts old searches and prevents late responses from replacing a newer query or cleared input', async () => {
  let resolveOld!: (data: unknown) => void;
  searchForum.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }));
  await render('蓝牙'); await advance();
  const signal: AbortSignal = searchForum.mock.calls[0][3];
  await render('计时');
  expect(signal.aborted).toBe(true);
  expect(latest.forumMatches).toEqual([]);
  await advance();
  await render('');
  await act(async () => resolveOld({ threads: [hit], total: 99 }));
  expect(latest.forumMatches).toEqual([]);
  expect(latest.forumTotal).toBe(0);
  expect(latest.forumSearchPending).toBe(false);
});

it('reports forum failure without blocking other searches and retries on the next query', async () => {
  searchForum.mockRejectedValueOnce(new Error('offline'));
  await render('蓝牙'); await advance();
  expect(latest.forumSearchError).toBe(true);
  expect(latest.forumSearchPending).toBe(false);
  expect(latest.localSearchError).toBe(false);
  await render('智能'); await advance();
  expect(latest.forumSearchError).toBe(false);
  expect(latest.forumMatches).toEqual([hit]);
});

it('reports person index failure and retries without waiting for other search categories', async () => {
  loadPersonsIndex.mockRejectedValue(new Error('index unavailable'));
  await render('耿'); await advance();
  expect(latest.localSearchError).toBe(true);
  const person = { wcaId: '2023GENG02', name: '耿暄一', iso2: 'CN', avatarUrl: '' };
  loadPersonsIndex.mockResolvedValue([]);
  searchLocalPersons.mockReturnValue([person]);
  await render('耿暄一'); await advance();
  expect(latest.localSearchError).toBe(false);
  expect(latest.personMatches).toEqual([person]);
});

it('includes official translations and discards late replies after clearing the query', async () => {
  const translated = { component: 'locales', unitId: 144155, en: 'WCA Integrity Committee', zh: 'WCA廉政委员会 (WIC)' };
  let resolveOld!: (response: Response) => void;
  const fetcher = vi.mocked(fetch);
  const fallbackFetch = fetcher.getMockImplementation()!;
  fetcher.mockImplementation((url, init) => String(url).includes('/wca/translations?')
    ? new Promise(resolve => { resolveOld = resolve; }) : fallbackFetch(url, init));
  await render('WIC'); await advance();
  expect(latest.translationSearchPending).toBe(true);
  const call = fetcher.mock.calls.find(([url]) => String(url).includes('/wca/translations?'))!;
  expect(String(call[0])).toContain('q=WIC&limit=3&v=1');
  expect(call[1]?.credentials).toBe('omit');
  await act(async () => resolveOld(Response.json({ ready: true, stale: true, results: [{ matches: [translated] }] })));
  expect(latest.translationMatches).toEqual([translated]);
  expect(latest.translationStale).toBe(true);
  expect(latest.totalCount).toBe(16);
  await render('WCAT'); await advance();
  await render('');
  await act(async () => resolveOld(Response.json({ ready: true, results: [{ matches: [translated] }] })));
  expect(latest.translationMatches).toEqual([]);
  expect(latest.translationSearchPending).toBe(false);
});


it('shows competition and catalog results even when the person index never settles', async () => {
  loadPersonsIndex.mockReturnValue(new Promise(() => {}));
  await render('上海');
  await advance();
  expect(latest.xLoaded).toBe(false);
  expect(latest.compMatches.map(comp => comp.id)).toEqual(['ShanghaiOpen']);
  await render('PLL');
  expect(latest.compMatches).toEqual([]);
  expect(latest.algSetMatches.some(hit => hit.setSlug === 'pll')).toBe(true);
  await render('');
  expect(latest.algSetMatches).toEqual([]);
});
