'use client';

// 全站搜索匹配 — 落地页 LandingSearch 共用。
// Ported from packages/client-vite/src/utils/site_search.ts (1:1 data layer,
// 调整路径到 client 别名 + 不依赖 react-router)。
import { wikiHeadingRank, wikiSlug } from './wiki-slug';
import { reconLocation, reconMethod } from './recon-labels';
import { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { loadPersonsIndex, searchLocalPersons, type IndexDiagnostic } from '@cuberoot/shared/persons-index';
import type { WcaPerson } from '@cuberoot/shared/wca-search';
import { loadCompetitionSearch, searchComps, type Comp } from '@/lib/comp-search';
import { fetchWcaStatIndex, type StatEntry, type StatCategory, type StatIndex, type MetricEntry } from '@/lib/wca-stat-index';
import { listRecons } from '@/lib/recon-api';
import { observeReconViewer, useReconViewerRevision } from '@/lib/recon-cache';
import { compNameZh } from '@/lib/country-flags';
import { useFlagData } from '@/hooks/useFlagData';
import { formatReconSingle, formatAvg, expandContinentRecord } from '@/lib/recon-utils';
import { API_ORIGIN, apiUrl } from '@/lib/api-base';
import type { StackToolMeta } from '@/app/[lang]/dev/stack/_lib/stack_meta';
import { WR_METRICS, resultsQueryForMetric } from '@/lib/wr-metrics';
import { ALG_CATALOG } from '@cuberoot/shared/alg-catalog';
import { buildFormulaLookup, isFormulaQuery, type FormulaHit, type FormulaSearchSet } from './formula-search';
import { searchForum, type SearchData, type SearchThread } from '@/lib/forum-api';
import { useWcaTranslationSearch, type TranslationMatch } from '@/lib/wca-translation-search';
import { isInstalledCommunityHref, useInstalledCommunityDisabled } from '@/lib/installed-content';

const localSources = ['posts', 'glossary', 'stack', 'about'] as const;
const lastReport = new Map<string, number>();
function reportSearchFailure(event: IndexDiagnostic | { stage: typeof localSources[number] }) {
  // Limit repeated failures while typing. Never include the query or exception text.
  const key = event.stage + ('attempt' in event ? event.attempt : '');
  const now = Date.now();
  if (now - (lastReport.get(key) ?? -Infinity) < 60_000) return;
  lastReport.set(key, now);
  void fetch(apiUrl('/v1/search/diagnostics'), {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event),
  }).catch(() => {});
}

export interface SiteSearchCard {
  id: string;
  href: string;
  internal: boolean;
  adminOnly?: boolean;
  lockedForNonAdmin?: boolean;
  nameEn: string;
  nameZh: string;
  sectionTitleEn: string;
  sectionTitleZh: string;
  /** Additional aliases/descriptions from the page's existing catalog. */
  keywords?: string;
}

export interface ToolItem { path: string; zh: string; en: string; }
export interface LookupItem { path: string; extraQuery?: string; zh: string; en: string; }

export type { MetricEntry, StatEntry, StatCategory, StatIndex } from '@/lib/wca-stat-index';

export type StatItem =
  | { kind: 'stat'; stat: StatEntry }
  | { kind: 'metric'; parent: StatEntry; metric: MetricEntry };

export interface ReconHit {
  id: number;
  person: string;
  personIso2: string;
  valueStr: string;
  matchedAverage?: string;
  event: string;
  comp?: string;
  compWcaId?: string;
  date?: string;
  aoType?: string;
  recordTag?: string;
}
export interface GlossaryHit extends GlossaryEntry { slug: string }
export interface AboutHit { id: string; titleZh: string; titleEn: string
 }
export interface StackHit extends StackToolMeta {}
export interface AlgSetHit {
  puzzle: string;
  setSlug: string;
  path: string;
  nameEn: string;
  nameZh: string;
}

/**
 * DB 里有、但 `/alg/<puzzle>/<slug>` 这条路由**不存在**的 set。
 *
 * 那条路由的 `generateStaticParams` 是从 `ALG_CATALOG`(硬编码表)生成的,配
 * `dynamicParams = false` ⟹ 只进 `alg_sets` 表不进 catalog 的 set,拼出来的地址是 404。
 * 3BLD 换位子字典就是这种:数据在 DB(admin 才改得动),UI 在 `/alg/3bld/comm`。
 */
const ALG_SET_PATH_OVERRIDE: Record<string, string> = {
  '3x3/comm-corner': '/alg/3bld/comm',
  '3x3/comm-edge': '/alg/3bld/comm',
};

export const METRIC_LABEL_OVERRIDE: Record<string, string> = { 'Mo3': 'Mo3' };

export const TOOL_ITEMS: ToolItem[] = [
  { path: '/f2l-lookahead', zh: 'F2L 预判与控制', en: 'F2L Lookahead & Control' },
  { path: '/alg/photo', zh: '拍照查公式', en: 'Photo algorithm lookup' },
  { path: '/wca/comp',       zh: '比赛',   en: 'Comp'
},
  { path: '/wca/comp?view=globe', zh: '地球', en: 'Globe' },
  { path: '/wca/prediction', zh: '纪录预测', en: 'Record Forecast'
},
  { path: '/nemesizer',      zh: '宿敌',   en: 'Nemesizer'
},
  { path: '/calc',           zh: '计算器', en: 'Calculator'
},
];

export const LOOKUP_ITEMS: LookupItem[] = [
  { path: '/wca/teams', zh: '厂商与战队', en: 'Brands & Teams' },
  { path: '/wca/achievements', zh: '荣誉徽章', en: 'Achievement badges' },
  { path: '/wca/grand-slam',       zh: '大满贯',       en: 'Grand Slam'
},
  { path: '/wca/results',          zh: '全部成绩排名', en: 'All Results'
},
  { path: '/wca/kinch',            zh: 'Kinch 综合分', en: 'Kinch Ranks'
},
  { path: '/wca/cohort-ranks',     zh: '参赛届别排名', en: 'Cohort Ranks'
},
  { path: '/wca/success-rate',     zh: '项目成功率',   en: 'Success Rate'
},
  { path: '/wca/all-events-done',  zh: '全项目达成',   en: 'All Events Done'
},
  { path: '/wca/results',         extraQuery: 'events=all', zh: '全项目排名',   en: 'Sum of Ranks'
},
  { path: '/wca/results', extraQuery: 'events=all&hidePodium=1', zh: '全能但无牌', en: 'All-Around, No Podium'
},
  // wr_metric 退役并入 /wca/results 后,把 13 个指标登记回搜索(单次/平均→排名,其余→指标视图),别丢可搜索性
  ...WR_METRICS.map((m): LookupItem => ({
    path: '/wca/results',
    extraQuery: resultsQueryForMetric(m.id),
    zh: `${m.zh} 排名`,
    en: `${m.en} rankings`,
  })),
];

const MIN_LEN_LATIN = 2;
const hasNonLatin = (s: string) => /[^\x00-\x7F]/.test(s);

const MATCH_HARD_CAP = 500;
export const INITIAL_RENDER_CAP = 50;

function tokenize(q: string): string[] {
  const withBoundary = q
    .replace(/([^\x00-\x7F])([a-z0-9])/gi, '$1 $2')
    .replace(/([a-z0-9.])([^\x00-\x7F])/gi, '$1 $2');
  return withBoundary.split(/\s+/).map(t => t.trim()).filter(t => t.length > 0);
}
function allTokensIn(haystack: string, tokens: readonly string[]): boolean {
  for (const t of tokens) if (!haystack.includes(t)) return false;
  return true;
}

export function searchSiteCards(cards: readonly SiteSearchCard[], query: string): SiteSearchCard[] {
  const tokens=tokenize(query.trim().toLowerCase());
  if(!tokens.length) return [];
  return cards.filter(c=>allTokensIn(`${c.nameEn}\n${c.nameZh}\n${c.sectionTitleEn}\n${c.sectionTitleZh}\n${c.href}\n${c.keywords ?? ''}`.toLowerCase(),tokens));
}

interface GlossaryEntry {
  head: string;
  body: string;
  headEn?: string;
  headZh?: string;
  bodyEn?: string;
  bodyZh?: string;
}
interface GlossarySection { entries?: GlossaryEntry[] }
interface GlossaryRoot { sections?: GlossarySection[] }
interface GlossaryRecord extends GlossaryHit { hay: string }
function glossaryRecords(root: GlossaryRoot): GlossaryRecord[] {
  const out: GlossaryRecord[] = [];
  for (const sec of root.sections ?? []) {
    for (const e of sec.entries ?? []) {
      out.push({
        ...e,
        slug: wikiSlug(e.head),
        hay: `${e.head}\n${e.body}`.toLowerCase(),
      });
    }
  }
  return out;
}

interface AboutRecord { id: string; titleZh: string; titleEn: string; hay: string
 }

// ABOUT_REGISTRY 是 /wca/about 那七个 entry 文件的静态汇总 —— 460KB 的双语长文 + SQL
// 源码,而这里只要标题和 badge。桌宠会在空闲时预热搜索面板(DeskPet 的 requestIdleCallback),
// 于是那 460KB 曾经跟着 site-search 落到全站每一页(实测 /timer 和 /support 都有一个
// 394KB 的 chunk)。改成「用户真敲了字才 import」:注册表仍是唯一数据源(不另存一份索引,
// 不需要同步守卫),代价只是首次输入时 about 那一组结果晚一帧出现。
let aboutEntriesCache: AboutRecord[] | null = null;
let aboutEntriesPending: Promise<AboutRecord[]> | null = null;
function loadAboutEntries(): Promise<AboutRecord[]> {
  if (aboutEntriesCache) return Promise.resolve(aboutEntriesCache);
  aboutEntriesPending ??= import('@/app/[lang]/wca/about/[id]/_lib/registry')
    .then(({ ABOUT_REGISTRY }) => {
      aboutEntriesCache = Object.values(ABOUT_REGISTRY).map(e => ({
        id: e.id,
        titleZh: e.titleZh,
        titleEn: e.titleEn,
        hay: `${e.id}\n${e.titleZh}\n${e.titleEn}\n${e.badgeZh ?? ''}\n${e.badgeEn ?? ''}`.toLowerCase(),
      }));
      return aboutEntriesCache;
    })
    .catch(error => { aboutEntriesPending = null; throw error; });
  return aboutEntriesPending;
}

interface StackRecord { meta: StackToolMeta; hay: string }
function stackRecords(entries: StackToolMeta[]): StackRecord[] { return entries.map(m => ({
  meta: m,
  hay: `${m.slug}\n${m.name}\n${m.zh.tagline}\n${m.zh.role}\n${m.en.tagline}\n${m.en.role}`.toLowerCase(),
})); }

// Keep search input and keyboard focus eager; load data only after actual input.
type PostSearch = typeof import('@/lib/regulation-post-search').searchRegulationPosts;
interface LocalEntries { posts: PostSearch; glossary: GlossaryRecord[]; stack: StackRecord[]; about: AboutRecord[] }
const localEntriesCache: Partial<LocalEntries> = {};
function cachedEntries<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () => pending ??= load().catch(error => { pending = null; throw error; });
}
const loadGlossaryEntries = cachedEntries(() => import('@/app/[lang]/wiki/glossary.json').then(data => glossaryRecords(data.default)));
const loadStackEntries = cachedEntries(() => import('@/app/[lang]/dev/stack/_lib/stack_meta').then(data => stackRecords(data.STACK_TOOLS_META)));

type FormulaLookup = ReturnType<typeof buildFormulaLookup>;
const formulaGroups = ['cfop', 'other'] as const;
type FormulaGroup = typeof formulaGroups[number];
const formulaLoads = new Map<FormulaGroup, { time: number; request: Promise<FormulaLookup> }>();

function loadFormulaGroup(group: FormulaGroup): Promise<FormulaLookup> {
  const cached = formulaLoads.get(group);
  if (cached && Date.now() - cached.time < 3600_000) return cached.request;
  const request = fetch('/api/alg/search-index/' + group).then(async response => {
    if (!response.ok) throw new Error('Algorithm index unavailable');
    return buildFormulaLookup(await response.json() as FormulaSearchSet[]);
  }).catch(error => {
    formulaLoads.delete(group);
    throw error;
  });
  formulaLoads.set(group, { time: Date.now(), request });
  return request;
}

type ReconSolve = Awaited<ReturnType<typeof listRecons>>[number];
interface ReconRecord { hit: ReconHit; avgStr: string; hay: string }

function buildReconRecord(r: ReconSolve): ReconRecord {
  const valueStr = formatReconSingle(r.event, r.value, r.rawTime);
  const avgStr = typeof r.average === 'number' && r.average > 0 ? formatAvg(r.average) : '';
  const personRaw = r.person ?? '';
  // 详情页头部徽章用单次记录;存原始值 (CR),由 RecordBadge 按 iso2 展开成 AsR/ER/…
  const recordTag = r.regionalSingleRecord || '';
  const recordExpanded = expandContinentRecord(r.regionalSingleRecord, r.personCountry) || '';
  const hit: ReconHit = {
    id: r.id,
    person: personRaw,
    personIso2: (r.personCountry ?? '').toLowerCase(),
    valueStr,
    matchedAverage: !valueStr && avgStr ? avgStr : undefined,
    event: r.event,
    comp: r.comp,
    compWcaId: r.compWcaId,
    date: r.date,
    aoType: r.aoType,
    recordTag,
  };
  const hay = [
    personRaw, r.personId ?? '', valueStr, r.value ?? '', avgStr,
    r.event, reconLocation(r, true), reconLocation(r, false), r.compWcaId ?? '',
    r.note ?? '', r.caption ?? '',
    r.reconer ?? '', r.reconerId ?? '',
    r.aoType ?? '',
    r.regionalSingleRecord ?? '', r.regionalAverageRecord ?? '', r.regionalAoxrRecord ?? '',
    recordExpanded, r.method ?? '', reconMethod(r.method, false), reconMethod(r.method, true),
    r.date ?? '',
  ].join('\n').toLowerCase();
  return { hit, avgStr, hay };
}

let reconRecordsPromise: Promise<ReconRecord[] | null> | null = null;
observeReconViewer(() => { reconRecordsPromise = null; });

function loadReconRecords(): Promise<ReconRecord[] | null> {
  return reconRecordsPromise ??= listRecons().then(rows => rows.map(buildReconRecord)).catch(() => null);
}

interface AlgSetRow { puzzle: string; setSlug: string }
interface AlgSetRecord { hit: AlgSetHit; hay: string }
const CATALOG_ALG_SET_RECORDS: AlgSetRecord[] = [
  {
    hit: { puzzle: '3x3', setSlug: 'cross', path: '/alg/3x3/cross', nameEn: 'Cross', nameZh: '十字' },
    hay: '3x3\ncross\n十字',
  },
  ...Object.entries(ALG_CATALOG).flatMap(([puzzle, sets]) => sets.map(meta => ({
    hit: {
      puzzle,
      setSlug: meta.slug,
      path: `/alg/${puzzle}/${meta.slug}`,
      nameEn: meta.short ?? meta.en,
      nameZh: meta.short ?? meta.zh,
    },
    hay: `${puzzle}\n${meta.slug}\n${meta.short ?? ''}\n${meta.en}\n${meta.zh}`.toLowerCase(),
  }))),
  {
    hit: { puzzle: '3x3', setSlug: 'lsll', path: '/alg/lsll', nameEn: 'LSLL', nameZh: 'LSLL' },
    hay: '3x3\nlsll\nlast slot and last layer',
  },
];

function matchAlgSetRecords(records: readonly AlgSetRecord[], tokens: readonly string[]): AlgSetHit[] {
  const hits: AlgSetHit[] = [];
  for (const rec of records) {
    if (allTokensIn(rec.hay, tokens)) hits.push(rec.hit);
    if (hits.length >= MATCH_HARD_CAP) break;
  }
  return hits;
}

export function searchKnownAlgSets(query: string): AlgSetHit[] {
  const tokens = tokenize(query.trim().toLowerCase());
  return tokens.length > 0 ? matchAlgSetRecords(CATALOG_ALG_SET_RECORDS, tokens) : [];
}

let algSetsPromise: Promise<AlgSetRecord[]> | null = null;
function loadAlgSets(): Promise<AlgSetRecord[]> {
  if (algSetsPromise) return algSetsPromise;
  algSetsPromise = fetch(`${API_ORIGIN}/v1/alg/sets`)
    .then(r => (r.ok ? r.json() as Promise<AlgSetRow[]> : null))
    .then(rows => {
      const records = [...CATALOG_ALG_SET_RECORDS];
      const known = new Set(records.map(r => `${r.hit.puzzle}/${r.hit.setSlug}`));
      for (const row of rows ?? []) {
        const key = `${row.puzzle}/${row.setSlug}`;
        if (known.has(key)) continue;
        records.push({
          hit: {
            puzzle: row.puzzle,
            setSlug: row.setSlug,
            path: ALG_SET_PATH_OVERRIDE[key] ?? `/alg/${key}`,
            nameEn: row.setSlug,
            nameZh: row.setSlug,
          },
          hay: key.toLowerCase(),
        });
      }
      return records;
    })
    .catch(() => CATALOG_ALG_SET_RECORDS);
  return algSetsPromise;
}

export interface UseSiteSearchOptions {
  cards?: SiteSearchCard[];
  tools?: ToolItem[];
  lookups?: LookupItem[];
}

export interface PlatformSearchHit { id: string; type: string; href: string; titleZh: string; titleEn: string; }

export interface SiteSearchResult {
  q: string;
  qRaw: string;
  xSearchEnabled: boolean;
  xLoaded: boolean;
  localSearchPending: boolean;
  localSearchError: boolean;
  cardMatches: SiteSearchCard[];
  toolMatches: ToolItem[];
  lookupMatches: LookupItem[];
  statMatches: { cat: StatCategory; items: StatItem[] }[];
  personMatches: WcaPerson[];
  compMatches: Comp[];
  reconMatches: ReconHit[];
  reconFirst: boolean;
  glossaryMatches: GlossaryHit[];
  postMatches: ReturnType<PostSearch>;
  aboutMatches: AboutHit[];
  stackMatches: StackHit[];
  algSetMatches: AlgSetHit[];
  formulaMatches: FormulaHit[];
  formulaSearchPending: boolean;
  formulaSearchError: boolean;
  platformMatches: PlatformSearchHit[];
  platformSearchError: boolean;
  forumMatches: SearchThread[];
  forumTotal: number;
  forumSearchPending: boolean;
  forumSearchError: boolean;
  translationMatches: TranslationMatch[];
  translationSearchPending: boolean;
  translationSearchError: boolean;
  translationStale: boolean;
  totalCount: number;
  yearMatch: string | null;
  statIndexLoaded: boolean;
}

export function useSiteSearch(
  query: string,
  prefetch: 'eager' | 'lazy',
  options?: UseSiteSearchOptions,
): SiteSearchResult {
  const cards = options?.cards ?? [];
  const tools = options?.tools ?? TOOL_ITEMS;
  const lookups = options?.lookups ?? LOOKUP_ITEMS;
  const forumDisabled = useInstalledCommunityDisabled();

  const [statIndex, setStatIndex] = useState<StatIndex | null>(null);
  const [personMatches, setPersonMatches] = useState<WcaPerson[]>([]);
  const [competitions, setCompetitions] = useState<Comp[] | null>(null);
  const viewer = useReconViewerRevision();
  const [reconIndex, setReconIndex] = useState<{ viewer: number; rows: ReconRecord[] | null } | null>(null);
  const recons = reconIndex?.viewer === viewer ? reconIndex.rows : null;
  const [platformHits, setPlatformMatches] = useState<PlatformSearchHit[]>([]);
  const platformMatches = forumDisabled ? platformHits.filter(item => !isInstalledCommunityHref(item.href)) : platformHits;
  const [platformSearchError, setPlatformSearchError] = useState(false);
  const [forumSearch, setForumSearch] = useState<{ query: string; data: SearchData | null; error: boolean } | null>(null);
  const [algSets, setAlgSets] = useState(CATALOG_ALG_SET_RECORDS);
  const [loadedViewer, setLoadedViewer] = useState<number | null>(null);
  const xLoaded = loadedViewer === viewer;

  const [localEntries, setLocalEntries] = useState<Partial<LocalEntries>>(() => ({ ...localEntriesCache }));
  const [localSearchError, setLocalSearchError] = useState(false);
  const [personSearchError, setPersonSearchError] = useState(false);
  const [personSearchPending, setPersonSearchPending] = useState(false);

  const deferredRawQuery = useDeferredValue(query);
  const q = deferredRawQuery.trim().toLowerCase();
  const qRaw = deferredRawQuery.trim();
  const xSearchEnabled = qRaw.length >= (hasNonLatin(qRaw) ? 1 : MIN_LEN_LATIN);
  const tokens = useMemo(() => tokenize(q), [q]);
  const formulaQuery = isFormulaQuery(query) ? query.trim() : '';
  const [formulaResults, setFormulaResults] = useState<{
    query: string; groups: Partial<Record<FormulaGroup, FormulaHit[] | null>>;
  }>({ query: '', groups: {} });
  const groups = formulaResults.query === formulaQuery ? formulaResults.groups : {};
  const formulaMatches = formulaGroups.flatMap(group => groups[group] ?? []);
  const formulaSearchPending = !!formulaQuery && formulaGroups.some(group => groups[group] === undefined);
  const formulaSearchError = !!formulaQuery && formulaGroups.some(group => groups[group] === null);

  useEffect(() => {
    if (!formulaQuery) return;
    let cancelled = false;
    const publish = (group: FormulaGroup, matches: FormulaHit[] | null) => {
      if (!cancelled) setFormulaResults(previous => ({ query: formulaQuery,
        groups: { ...(previous.query === formulaQuery ? previous.groups : {}), [group]: matches } }));
    };
    const timer = setTimeout(() => {
      for (const group of formulaGroups) {
        void loadFormulaGroup(group).then(lookup => publish(group, lookup(formulaQuery)))
          .catch(() => publish(group, null));
      }
    }, 180);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [formulaQuery]);
  const translationSearch = useWcaTranslationSearch(
    xSearchEnabled && qRaw.length <= 200 && !/[\u0000-\u001f]/.test(qRaw) && !/^(19|20)\d{2}$/.test(qRaw) ? qRaw : '', 3, 300,
  );

  const forumSearchEnabled = !forumDisabled && qRaw.length >= 2;
  const currentForumSearch = forumSearchEnabled && forumSearch?.query === qRaw ? forumSearch : null;
  const forumMatches = currentForumSearch?.data?.threads ?? [];
  const forumTotal = currentForumSearch?.data?.total ?? 0;
  const forumSearchPending = forumSearchEnabled && currentForumSearch === null;
  const forumSearchError = currentForumSearch?.error ?? false;

  useEffect(() => {
    setForumSearch(null);
    if (!forumSearchEnabled) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchForum(qRaw, 1, INITIAL_RENDER_CAP, controller.signal)
        .then(data => { if (!controller.signal.aborted) setForumSearch({ query: qRaw, data, error: false }); })
        .catch(() => { if (!controller.signal.aborted) setForumSearch({ query: qRaw, data: null, error: true }); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [qRaw, forumSearchEnabled]);

  useEffect(() => {
    setPlatformMatches([]);
    setPlatformSearchError(false);
    if (qRaw.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch(apiUrl('/v1/platform/search?v=3&q=' + encodeURIComponent(qRaw)), { signal: controller.signal })
        .then(async response => {
          if (!response.ok) throw new Error('search_failed');
          const data = await response.json() as { results?: PlatformSearchHit[] };
          if (!controller.signal.aborted) setPlatformMatches((data.results ?? []).filter(item => typeof item.href === 'string' && item.href.startsWith('/platform/')));
        }).catch(() => { if (!controller.signal.aborted) setPlatformSearchError(true); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [qRaw]);

  useEffect(() => {
    if (prefetch === 'lazy' && !xSearchEnabled) return;
    const controller = new AbortController();
    void fetchWcaStatIndex(controller.signal)
      .then(index => { if (!controller.signal.aborted) setStatIndex(index); })
      .catch(() => { /* Keep any already loaded, route-validated results. */ });
    return () => controller.abort();
  }, [prefetch, xSearchEnabled]);

  useEffect(() => {
    if (q === '') return;
    let cancelled = false;
    setLocalSearchError(false);
    // Publish each category immediately: a slow or failed category cannot hold the others.
    const receive = <K extends keyof LocalEntries>(key: K, entries: LocalEntries[K]) => {
      localEntriesCache[key] = entries;
      if (!cancelled) setLocalEntries(previous => ({ ...previous, [key]: entries }));
    };
    void Promise.allSettled([
      import('@/lib/regulation-post-search').then(module => receive('posts', module.searchRegulationPosts)),
      loadGlossaryEntries().then(entries => receive('glossary', entries)),
      loadStackEntries().then(entries => receive('stack', entries)),
      loadAboutEntries().then(entries => receive('about', entries)),
    ]).then(results => {
      if (cancelled) return;
      results.forEach((result, i) => {
        if (result.status === 'rejected') reportSearchFailure({ stage: localSources[i] });
      });
      setLocalSearchError(results.some(result => result.status === 'rejected'));
    });
    return () => { cancelled = true; };
  }, [q]);

  useEffect(() => {
    if (xLoaded) return;
    if (prefetch === 'lazy' && !xSearchEnabled) return;

    let cancelled = false;
    const kick = () => {
      if (cancelled) return;
      // Completion is aggregate status only. Each ready source can answer the current query.
      void Promise.allSettled([
        loadPersonsIndex(reportSearchFailure),
        loadCompetitionSearch().then(rows => { if (!cancelled) setCompetitions(rows); }),
        loadReconRecords().then(rows => { if (!cancelled) setReconIndex({ viewer, rows }); }),
        loadAlgSets().then(rows => { if (!cancelled) setAlgSets(rows); }),
      ]).then(() => { if (!cancelled) setLoadedViewer(viewer); });
    };

    // Eager, but not during the caller's entrance animation: the desk-pet overlay
    // grows in over ~260ms, and the first idle slot lands inside it — so the 4MB
    // persons index used to download and parse right there (measured: 79/159/90ms
    // long tasks while the panel was still animating). Hold the kick until the
    // animation is done. Once the user actually types, xSearchEnabled flips, this
    // effect re-runs and falls through to the immediate kick below — so nobody
    // waits on the delay for results they asked for.
    if (prefetch === 'eager' && !xSearchEnabled) {
      type RIC = (cb: () => void, opts?: { timeout?: number }) => number;
      type CIC = (id: number) => void;
      const w = window as Window & { requestIdleCallback?: RIC; cancelIdleCallback?: CIC };
      const ENTRANCE_MS = 320;
      let ricId: number | undefined;
      const id = setTimeout(() => {
        if (w.requestIdleCallback) ricId = w.requestIdleCallback(kick, { timeout: 2000 });
        else kick();
      }, ENTRANCE_MS);
      return () => {
        cancelled = true;
        clearTimeout(id);
        if (ricId !== undefined) w.cancelIdleCallback?.(ricId);
      };
    }
    kick();
    return () => { cancelled = true; };
  }, [prefetch, xSearchEnabled, xLoaded, viewer]);

  // Publish persons as soon as their own index is ready. A failed load may be
  // retried by the next query, independently of the other categories' xLoaded.
  useEffect(() => {
    setPersonMatches([]);
    setPersonSearchError(false);
    setPersonSearchPending(xSearchEnabled);
    if (!xSearchEnabled) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void loadPersonsIndex(reportSearchFailure).then(() => {
        if (!cancelled) setPersonMatches(searchLocalPersons(qRaw, MATCH_HARD_CAP) ?? []);
      }).catch(() => {
        if (!cancelled) setPersonSearchError(true);
      }).finally(() => {
        if (!cancelled) setPersonSearchPending(false);
      });
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [qRaw, xSearchEnabled]);

  const namesVersion = useFlagData(xSearchEnabled ? 'names' : false);
  const compMatches = useMemo(() => xSearchEnabled && competitions
    ? searchComps(qRaw, competitions, competitions.length) : [], [qRaw, competitions, xSearchEnabled, namesVersion]);
  const [, averageOnly, timeQuery] = /^(?:(平均|avg|average)\s*)?((?:\d+:)?\d+\.\d{1,3})$/.exec(q) ?? [];
  const reconMatches = useMemo(() => {
    if (!xSearchEnabled || !recons || !tokens.length) return [];
    const hits: ReconHit[] = [];
    // 单次和平均分别匹配，命中的平均随结果展示。同一把只放进优先级最高的一组。
    if (timeQuery) {
      const partial = /\.\d$/.test(timeQuery);
      const exactTime = partial ? timeQuery + '0' : timeQuery;
      const matches = (value: string) => value === exactTime || (partial && value.startsWith(timeQuery));
      const singles: ReconHit[] = [];
      const averages: ReconHit[] = [];
      const averagePrefixes: ReconHit[] = [];
      for (const { hit, avgStr } of recons) {
        const single = !averageOnly && matches(hit.valueStr);
        const average = matches(avgStr);
        if (!single && !average) continue;
        const result = average ? { ...hit, matchedAverage: avgStr } : hit;
        if (single) {
          if (hit.valueStr === exactTime) hits.push(result);
          else singles.push(result);
        } else if (avgStr === exactTime) averages.push(result);
        else averagePrefixes.push(result);
      }
      return hits.concat(singles, averages, averagePrefixes).slice(0, MATCH_HARD_CAP);
    }
    for (const rec of recons) {
      // The cached record can predate a new competition translation.
      const zh = rec.hit.comp ? compNameZh(rec.hit.comp).toLowerCase() : '';
      if (tokens.every(t => rec.hay.includes(t) || zh.includes(t))) hits.push(rec.hit);
      if (hits.length >= MATCH_HARD_CAP) break;
    }
    return hits;
  }, [tokens, timeQuery, averageOnly, recons, xSearchEnabled, namesVersion]);
  const reconFirst = !!timeQuery && reconMatches.length > 0;
  const algSetMatches = useMemo(() => xSearchEnabled && tokens.length
    ? matchAlgSetRecords(algSets, tokens) : [], [algSets, tokens, xSearchEnabled]);

  const cardMatches = useMemo(() => {
    return searchSiteCards(forumDisabled ? cards.filter(card => !isInstalledCommunityHref(card.href)) : cards, q);
  }, [cards, forumDisabled, q]);

  const toolMatches = useMemo(() => {
    if (q === '' || tokens.length === 0) return [];
    return tools.filter(t => (!forumDisabled || !isInstalledCommunityHref(t.path)) && allTokensIn(`${t.zh}\n${t.en}`.toLowerCase(), tokens));
  }, [tools, forumDisabled, q, tokens]);

  const lookupMatches = useMemo(() => {
    if (q === '' || tokens.length === 0) return [];
    return lookups.filter(it => (!forumDisabled || !isInstalledCommunityHref(it.path)) && allTokensIn(`${it.zh}\n${it.en}`.toLowerCase(), tokens));
  }, [lookups, forumDisabled, q, tokens]);

  const statMatches = useMemo(() => {
    if (!statIndex || q === '' || tokens.length === 0) return [] as { cat: StatCategory; items: StatItem[] }[];
    return statIndex.categories
      .map(cat => {
        const items: StatItem[] = [];
        for (const stat of cat.stats) {
          if (allTokensIn(`${stat.titleEn}\n${stat.titleZh}`.toLowerCase(), tokens)) {
            items.push({ kind: 'stat', stat });
          }
          if (stat.metrics) {
            for (const m of stat.metrics) {
              const override = METRIC_LABEL_OVERRIDE[m.labelEn] ?? '';
              const hay = `${m.labelEn}\n${m.labelZh}\n${override}\n${stat.titleEn}\n${stat.titleZh}`.toLowerCase();
              if (allTokensIn(hay, tokens)) items.push({ kind: 'metric', parent: stat, metric: m });
            }
          }
        }
        return { cat, items };
      })
      .filter(g => g.items.length > 0);
  }, [statIndex, q, tokens]);

  const glossaryMatches = useMemo(() => {
    if (q === '' || tokens.length === 0) return [] as GlossaryHit[];
    const ranked: GlossaryHit[][] = [[], [], []];
    for (const e of localEntries?.glossary ?? []) {
      if (allTokensIn(e.hay, tokens)) {
        ranked[wikiHeadingRank(e, q)].push(e);
      }
    }
    return ranked.flat().slice(0, MATCH_HARD_CAP);
  }, [q, tokens, localEntries]);

  const postMatches = useMemo(() => q ? localEntries.posts?.(q) ?? [] : [], [q, localEntries.posts]);

  const aboutMatches = useMemo(() => {
    if (q === '' || tokens.length === 0) return [] as AboutHit[];
    const out: AboutHit[] = [];
    for (const e of localEntries?.about ?? []) {
      if (allTokensIn(e.hay, tokens)) {
        out.push({ id: e.id, titleZh: e.titleZh, titleEn: e.titleEn });
        if (out.length >= MATCH_HARD_CAP) break;
      }
    }
    return out;
  }, [q, tokens, localEntries]);

  const stackMatches = useMemo(() => {
    if (q === '' || tokens.length === 0) return [] as StackHit[];
    const out: StackHit[] = [];
    for (const e of localEntries?.stack ?? []) {
      if (allTokensIn(e.hay, tokens)) {
        out.push(e.meta);
        if (out.length >= MATCH_HARD_CAP) break;
      }
    }
    return out;
  }, [q, tokens, localEntries]);

  // 纯 4 位年份(1982~2099)→ 让调用方置顶「该年比赛日历」直达,并把选手沉底
  const yearMatch = useMemo(() => {
    if (!/^(19|20)\d{2}$/.test(q)) return null;
    const y = Number(q);
    return y >= 1982 && y <= 2099 ? q : null;
  }, [q]);

  const totalCount =
    cardMatches.length +
    toolMatches.length +
    lookupMatches.length +
    statMatches.reduce((s, g) => s + g.items.length, 0) +
    personMatches.length +
    compMatches.length +
    reconMatches.length +
    glossaryMatches.length +
    postMatches.length +
    aboutMatches.length +
    stackMatches.length +
    formulaMatches.length + algSetMatches.length + platformMatches.length + forumTotal + translationSearch.matches.length;

  return {
    formulaMatches, formulaSearchPending, formulaSearchError,
    q, qRaw, xSearchEnabled, xLoaded,
    localSearchPending: personSearchPending || (q !== '' && (!localEntries.posts || !localEntries.glossary || !localEntries.stack || !localEntries.about) && !localSearchError),
    localSearchError: localSearchError || personSearchError,
    cardMatches, toolMatches, lookupMatches, statMatches,
    personMatches, compMatches,
    reconMatches, reconFirst, glossaryMatches, postMatches, aboutMatches, stackMatches, algSetMatches,
    platformMatches, platformSearchError,
    forumMatches, forumTotal, forumSearchPending, forumSearchError,
    translationMatches: translationSearch.matches,
    translationSearchPending: translationSearch.loading,
    translationSearchError: translationSearch.failed,
    translationStale: translationSearch.data?.stale ?? false,
    totalCount,
    yearMatch,
    statIndexLoaded: statIndex !== null,
  };
}
