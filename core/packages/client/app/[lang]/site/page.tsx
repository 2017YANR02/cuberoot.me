'use client';

import MoreToggle from '@/components/MoreToggle';
import { useContentRefreshKey } from '@/hooks/useContentRefreshKey';

/**
 * /site — 魔方网址导航页
 * 顶部话题/项目筛选 + 列表/卡片视图;搜索用 Fuse.js;数据源 /v1/nav/sites。
 * admin 看到行内 ✏️/🗑/⬆⬇ 按钮 + Add。
 *
 * 1:1 port from packages/client-vite/src/pages/sites/SitesPage.tsx (Vite SPA).
 * URL state (?q query, ?topic topics, ?events events, ?sets alg sets, ?methods methods,
 * ?countries countries, ?view list|grid, ?page page number) is managed via nuqs.
 */
import { Suspense, memo, useMemo, useCallback, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useQueryStates, parseAsArrayOf, parseAsInteger, parseAsString, parseAsStringEnum } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { Search, AlertTriangle, Pencil, Trash2, ArrowUp, ArrowDown, Plus, LayoutGrid, List } from '@app-foundation/icons/lucide';
import Fuse from 'fuse.js';
import { ALG_CATALOG } from '@cuberoot/shared/alg';
import { WCA_AUTHOR_BY_CREDIT } from './data/wca-authors';
import type { GroupId, Site } from './data/types';
import { GROUPS } from './data/categories';
import { SITE_ICON_CACHE_STORAGE_PREFIX, siteIconSources } from './site-icons';
import { captureView, siteViewMetrics, visibleSiteElements, type ViewSnapshot } from './view-transition';
import { useIsAdmin } from '@/lib/auth-store';
import { firstGlyph } from '@/lib/first-glyph';
import BackHome from '@/components/BackHome';
import { ClearButton } from '@/components/ClearButton';
import { CountryPinButton } from '@/components/CountryPinButton';
import { usePinnedCountries } from '@/hooks/usePinnedCountries';
import { partitionPinnedCountries } from '@/lib/pinned-countries';
import PersonLink from '@/components/PersonLink';
import PuzzlePicker, { type PuzzlePickerGroup } from '@/components/PuzzlePicker/PuzzlePicker';
import { ALL_EVENT_IDS, CANCELLED_EVENT_IDS } from '@/lib/event-constants';
import { eventDisplayName } from '@/lib/wca-events';
import { listSites, listTopics, saveTopic, deleteSite, reorderGroup } from './nav_sites_api';
import { useT } from '@/hooks/useT';
import SiteEditor from './SiteEditor';
import './sites.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import Paginator from '@/components/wca-stats/Paginator';

function YouTubeBadge() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden focusable="false">
      <rect x="1" y="5" width="22" height="14" rx="3" fill="var(--destructive)" />
      <polygon points="10,9 10,15 15,12" fill="#fff" />
    </svg>
  );
}

const DEFAULT_GROUP: GroupId = 'competition';
type ViewMode = 'list' | 'grid';
const VIEW_MODES: ViewMode[] = ['list', 'grid'];
const FLIP_TARGETS = '[data-flip-id]';

const GROUP_COLOR: Record<GroupId, string> = {
  competition: '#2f6fd8',
  timer:       '#0a8a6b',
  learning:    '#8c5ad1',
  algorithms:  '#c2410c',
  events:      '#b3248a',
  recon:       '#0891b2',
  simulators:  '#6b7c1f',
  solvers:     '#5b4bd4',
  cubers:      '#c2185b',
  shop:        '#8b6f18',
};

const TEXTS = {
  title:       { en: 'Web Directory', zh: '网站导航' },
  topics:      { en: 'Topics',        zh: '话题' },
  projects:    { en: 'Events',        zh: '项目' },
  algSets:     { en: 'Algorithm sets', zh: '公式集' },
  methods:     { en: 'Methods',        zh: '方法' },
  countries:   { en: 'Countries',      zh: '国家' },
  wcaProjects: { en: 'WCA events',    zh: 'WCA 项目' },
  otherProjects: { en: 'Non-WCA events', zh: '非 WCA 项目' },
  clearProjects: { en: 'Clear events', zh: '清除项目' },
  clearAlgSets: { en: 'Clear algorithm sets', zh: '清除公式集' },
  clearMethods: { en: 'Clear methods', zh: '清除方法' },
  clearCountries: { en: 'Clear countries', zh: '清除国家' },
  searchPh:    { en: 'Search name / description / URL…', zh: '搜索名称 / 描述 / 网址…'
},
  sites:       { en: 'sites',            zh: '个站点'
},
  dead:        { en: 'Offline',          zh: '不可访问'
},
  resultsFor:  { en: 'Results for',      zh: '搜索'
},
  altLink:     { en: 'related links',    zh: '相关链接'
},
  noResults:   { en: 'No matches.',      zh: '没有匹配结果。'
},
  colName:     { en: 'Name',             zh: '名称'
},
  colAuthor:   { en: 'Author',           zh: '作者' },
  colDesc:     { en: 'Description',      zh: '简介'
},
  loading:     { en: 'Loading…',         zh: '加载中…'
},
  err:         { en: 'Failed to load',   zh: '加载失败'
},
  add:         { en: 'Add',              zh: '新增' },
  confirmDel:  { en: 'Delete this site?', zh: '确认删除此站点?'
},
} as const;

const ACTIVE_WCA_EVENT_IDS = ALL_EVENT_IDS.filter((id) => !CANCELLED_EVENT_IDS.has(id));
const NON_WCA_SITE_PROJECT_IDS = ['fto'] as const;
const SITE_PROJECT_IDS = [...ACTIVE_WCA_EVENT_IDS, ...NON_WCA_SITE_PROJECT_IDS];
const SITE_PROJECTS = new Set<string>(SITE_PROJECT_IDS);

/** 网址目录的规范标签与项目之间的精确映射;这些标签只进项目菜单,不再重复显示为话题。 */
const SITE_EVENT_TAGS: Record<string, readonly string[]> = {
  '333': ['3x3 三阶'],
  '222': ['2x2 二阶'],
  '444': ['4x4 四阶'],
  '555': ['5x5 五阶'],
  '666': ['6x6 六阶'],
  '777': ['7x7 七阶'],
  '333bf': ['BLD 盲拧'],
  '333fm': ['FMC 最少步'],
  '333oh': ['OH 单手'],
  minx: ['Megaminx 五魔方'],
  pyram: ['Pyraminx 金字塔'],
  clock: ['Clock 魔表'],
  skewb: ['Skewb 斜转'],
  sq1: ['Square-1', 'SQ1'],
  fto: ['FTO'],
};

const PROJECT_TOPIC_TAGS = new Set(
  Object.values(SITE_EVENT_TAGS).flat().map((tag) => tag.toLowerCase()),
);

interface SiteFilterOption {
  id: string;
  label: { en: string; zh: string };
  aliases: readonly string[];
}

const normalizeFilterValue = (value: string): string => value.trim().toLowerCase();

/** 目录现有的解法标签;精确别名避免把一般教程词误判为方法。 */
const SITE_METHOD_OPTIONS: readonly SiteFilterOption[] = [
  { id: 'cfop', label: { en: 'CFOP', zh: 'CFOP' }, aliases: ['CFOP'] },
  { id: 'roux', label: { en: 'Roux', zh: '桥式' }, aliases: ['Roux', '桥式', 'Roux 桥式'] },
  { id: 'zz', label: { en: 'ZZ', zh: 'ZZ' }, aliases: ['ZZ'] },
  { id: 'petrus', label: { en: 'Petrus', zh: 'Petrus' }, aliases: ['Petrus'] },
  { id: 'lbl', label: { en: 'LBL', zh: '层先' }, aliases: ['LBL', '层先', 'LBL 层先'] },
];

const SITE_METHOD_BY_ALIAS = new Map<string, SiteFilterOption>();
for (const option of SITE_METHOD_OPTIONS) {
  SITE_METHOD_BY_ALIAS.set(option.id, option);
  for (const alias of option.aliases) SITE_METHOD_BY_ALIAS.set(normalizeFilterValue(alias), option);
}

/** 目录数据当前使用的国家标签;ID 采用稳定的 ISO 两字母代码。 */
const SITE_COUNTRY_OPTIONS: readonly SiteFilterOption[] = [
  { id: 'cn', label: { en: 'China', zh: '中国' }, aliases: ['China', '中国', 'China 中国'] },
  { id: 'jp', label: { en: 'Japan', zh: '日本' }, aliases: ['Japan', '日本', 'Japan 日本'] },
  { id: 'de', label: { en: 'Germany', zh: '德国' }, aliases: ['Germany', '德国', 'Germany 德国'] },
  { id: 'it', label: { en: 'Italy', zh: '意大利' }, aliases: ['Italy', '意大利', 'Italy 意大利'] },
  { id: 'fr', label: { en: 'France', zh: '法国' }, aliases: ['France', '法国', 'France 法国'] },
  { id: 'kr', label: { en: 'Korea', zh: '韩国' }, aliases: ['Korea', '韩国', 'Korea 韩国'] },
];

const SITE_COUNTRY_BY_ALIAS = new Map<string, SiteFilterOption>();
for (const option of SITE_COUNTRY_OPTIONS) {
  SITE_COUNTRY_BY_ALIAS.set(option.id, option);
  for (const alias of option.aliases) SITE_COUNTRY_BY_ALIAS.set(normalizeFilterValue(alias), option);
}

/** 公式集名称来自共享 ALG_CATALOG;目录只显示当前站点数据实际使用到的集合。 */
const SITE_ALG_SET_OPTIONS: SiteFilterOption[] = [];
const SITE_ALG_SET_BY_ID = new Map<string, SiteFilterOption>();
const SITE_ALG_SET_BY_ALIAS = new Map<string, SiteFilterOption>();
for (const sets of Object.values(ALG_CATALOG)) {
  for (const meta of sets) {
    const canonicalLabel = meta.short || meta.en;
    const id = normalizeFilterValue(canonicalLabel);
    let option = SITE_ALG_SET_BY_ID.get(id);
    if (!option) {
      option = { id, label: { en: canonicalLabel, zh: canonicalLabel }, aliases: [] };
      SITE_ALG_SET_BY_ID.set(id, option);
      SITE_ALG_SET_OPTIONS.push(option);
    }
    for (const alias of [meta.short, meta.scd, meta.en, meta.zh]) {
      if (!alias) continue;
      const key = normalizeFilterValue(alias);
      if (!SITE_ALG_SET_BY_ALIAS.has(key)) SITE_ALG_SET_BY_ALIAS.set(key, option);
    }
  }
}

// 兼容旧话题链接与目录数据中的简称;共享目录使用“棱块朝向”。
const eoOption = SITE_ALG_SET_BY_ID.get('eo');
if (eoOption) SITE_ALG_SET_BY_ALIAS.set(normalizeFilterValue('棱朝向'), eoOption);

/** 目录没有为高阶盲拧/多盲单列标签,只在名称与简介里按这些明确别名补充匹配。 */
const SITE_EVENT_TEXT_ALIASES: Record<string, readonly string[]> = {
  '444bf': ['4bld', '444bf', '四阶盲拧', '四盲'],
  '555bf': ['5bld', '555bf', '五阶盲拧', '五盲'],
  '333mbf': ['mbld', '333mbf', 'multi-blind', 'multiblind', '多盲'],
};

function siteMatchesEvent(site: Site, eventId: string): boolean {
  const acceptedTags = SITE_EVENT_TAGS[eventId];
  if (acceptedTags) {
    const normalized = new Set((site.tags ?? []).map((tag) => tag.trim().toLowerCase()));
    if (acceptedTags.some((tag) => normalized.has(tag.toLowerCase()))) return true;
  }
  const aliases = SITE_EVENT_TEXT_ALIASES[eventId];
  if (!aliases) return false;
  const text = [site.name, site.name_zh, site.name_en, site.desc_zh, site.desc_en, ...(site.tags ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return aliases.some((alias) => text.includes(alias));
}

function splitLangTag(s: string): { en: string; zh: string
 } {
  const idx = s.search(/[㐀-鿿\uF900-\uFAFF]/);
  if (idx < 0) return { en: s, zh: s };
  if (idx === 0) return { en: s, zh: s };
  return { en: s.slice(0, idx).trim(), zh: s.slice(idx).trim() };
}

function optionForTag(rawTag: string, byAlias: ReadonlyMap<string, SiteFilterOption>): SiteFilterOption | undefined {
  const { en, zh } = splitLangTag(rawTag);
  for (const value of [rawTag, en, zh]) {
    const option = byAlias.get(normalizeFilterValue(value));
    if (option) return option;
  }
  return undefined;
}

function methodForTag(rawTag: string): SiteFilterOption | undefined {
  return optionForTag(rawTag, SITE_METHOD_BY_ALIAS);
}

function countryForTag(rawTag: string): SiteFilterOption | undefined {
  return optionForTag(rawTag, SITE_COUNTRY_BY_ALIAS);
}

function algSetForTag(rawTag: string): SiteFilterOption | undefined {
  // 解法标签优先,避免未来公式目录出现同名集合时在两个菜单重复。
  if (methodForTag(rawTag)) return undefined;
  return optionForTag(rawTag, SITE_ALG_SET_BY_ALIAS);
}

function topicKey(label: string, lang: 'en' | 'zh'): string {
  return label.trim().toLocaleLowerCase(lang === 'zh' ? 'zh-Hans' : 'en');
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function linkLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    return `${host}${path}${parsed.search}${parsed.hash}`;
  } catch {
    return url;
  }
}


type SiteIconCacheValue = string | null;
const SITE_ICON_CACHE = new Map<string, SiteIconCacheValue>();

function siteIconCacheKey(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return url;
  }
}

function readSiteIconCache(url: string, sources: readonly string[]): SiteIconCacheValue | undefined {
  const key = siteIconCacheKey(url);
  if (SITE_ICON_CACHE.has(key)) return SITE_ICON_CACHE.get(key);
  if (typeof window === 'undefined') return undefined;
  try {
    const stored = window.sessionStorage.getItem(`${SITE_ICON_CACHE_STORAGE_PREFIX}${encodeURIComponent(key)}`);
    if (stored === 'fallback') {
      SITE_ICON_CACHE.set(key, null);
      return null;
    }
    if (stored && sources.includes(stored)) {
      SITE_ICON_CACHE.set(key, stored);
      return stored;
    }
  } catch {
    // Storage may be unavailable in private or restricted browsing contexts.
  }
  return undefined;
}

function writeSiteIconCache(url: string, source: SiteIconCacheValue): void {
  const key = siteIconCacheKey(url);
  SITE_ICON_CACHE.set(key, source);
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${SITE_ICON_CACHE_STORAGE_PREFIX}${encodeURIComponent(key)}`,
      source ?? 'fallback',
    );
  } catch {
    // The in-memory cache still avoids duplicate loads for the current page.
  }
}

function LetterAvatar({ name, group }: { name: string; group: GroupId }) {
  return (
    <span className="site-avatar" style={{ backgroundColor: GROUP_COLOR[group] }} aria-hidden>
      {firstGlyph(name)}
    </span>
  );
}

function SiteIcon({ name, url, group }: { name: string; url: string; group: GroupId }) {
  const sources = useMemo(() => siteIconSources(url), [url]);
  const cachedSource = useMemo(() => readSiteIconCache(url, sources), [url, sources]);
  const cachedIndex = typeof cachedSource === 'string' ? sources.indexOf(cachedSource) : -1;
  const initialSourceIndex = cachedSource === null
    ? sources.length
    : cachedIndex >= 0 ? cachedIndex : 0;
  const [sourceIndex, setSourceIndex] = useState(initialSourceIndex);

  useEffect(() => setSourceIndex(initialSourceIndex), [initialSourceIndex, url]);

  const source = sources[sourceIndex];
  if (!source) return <LetterAvatar name={name} group={group} />;

  return (
    <img
      className="site-avatar site-avatar-image"
      src={source}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => writeSiteIconCache(url, source)}
      onError={() => setSourceIndex((index) => {
        const nextIndex = index + 1;
        if (nextIndex >= sources.length) writeSiteIconCache(url, null);
        return nextIndex;
      })}
    />
  );
}

function groupLabel(group: GroupId, lang: 'en' | 'zh'): string {
  const meta = GROUPS.find((item) => item.id === group);
  return meta ? meta[lang === 'zh' ? 'label_zh' : 'label_en'] : group;
}

/** 精确子串(不区分大小写)命中在哪一档:名称 0 > 标签/作者/网址 1 > 简介 2 > 只是模糊像 3。 */
function matchTier(s: Site, lowerQuery: string): number {
  const has = (v?: string | null) => !!v && v.toLowerCase().includes(lowerQuery);
  if (has(s.name) || has(s.name_zh) || has(s.name_en)) return 0;
  if (has(s.author) || has(s.url) || has(s.github) || (s.alt_urls ?? []).some(has) || (s.tags ?? []).some(has)) return 1;
  if (has(s.desc_zh) || has(s.desc_en)) return 2;
  return 3;
}

function deadLast(sites: readonly Site[]): Site[] {
  return [...sites].sort((a, b) => Number(a.status === 'dead') - Number(b.status === 'dead'));
}

interface RowProps {
  site: Site;
  lang: 'en' | 'zh';
  admin: boolean;
  /** 搜索结果按相关度跨组混排,「组内上下移」在这种列表里没有可见反馈 → 只收起移动按钮,编辑/删除照常。 */
  reorderable: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEdit: (s: Site) => void;
  onDelete: (s: Site) => void;
  onMove: (s: Site, dir: -1 | 1) => void;
}

function entryClass(part: string): string {
  return `site-row${part} site-card${part}`;
}

const SiteEntry = memo(function SiteEntry({ site, lang, admin, reorderable, canMoveUp, canMoveDown, onEdit, onDelete, onMove }: RowProps) {
  // Keep the same DOM and icon state across layouts; replacing two component
  // trees was remounting every entry, including all offscreen images and links.
  const name = lang === 'zh' ? site.name_zh || site.name : site.name_en || site.name;
  const desc = lang === 'zh' ? site.desc_zh || site.desc_en : site.desc_en || site.desc_zh;
  const dead = site.status === 'dead';
  const wcaAuthor = site.author ? WCA_AUTHOR_BY_CREDIT[site.author] : undefined;
  const hasExternalLinks = Boolean(site.youtube || site.github);
  const hasMultipleExternalLinks = Boolean(site.youtube && site.github);

  return (
    <article className={`${entryClass('')}${dead ? ' is-dead' : ''}${admin ? ' is-admin' : ''}${hasExternalLinks ? ' has-external-links' : ''}${hasMultipleExternalLinks ? ' has-multiple-external-links' : ''}`} data-site-surface="panel" data-flip-id={`site-${site.id}`}>
      <a href={site.url} target="_blank" rel="noopener noreferrer" className={entryClass('-primary-link')} aria-label={name} />
      <div className="site-card-body site-row-main">
        <div className={entryClass('-head')}>
          <div className={entryClass('-icon')} data-flip-id={`site-${site.id}-icon`}>
            {dead ? <AlertTriangle size={20} className="site-dead-icon" /> : <SiteIcon name={name} url={site.url} group={site.group} />}
          </div>
          <div className={entryClass('-title')}>
            <div className={entryClass('-name-row')}>
              <span className={entryClass('-name')} data-flip-id={`site-${site.id}-name`}>{name}</span>
              {dead && <span className="site-row-dead-badge">{TEXTS.dead[lang]}</span>}
            </div>
            <span className={entryClass('-host')}>{hostOf(site.url)}</span>
            {site.tags && site.tags.length > 0 && (
              <div className={entryClass('-tags')}>
                {site.tags.map((tag) => <span key={tag} className="site-row-subgroup">{splitLangTag(tag)[lang]}</span>)}
              </div>
            )}
          </div>
        </div>
        <p className={entryClass('-desc')} title={desc || ''}>{desc || ''}</p>
        <div className={entryClass('-meta')}>
          <span className={entryClass('-author')} title={site.author || ''}>
            {wcaAuthor ? <PersonLink wcaId={wcaAuthor[0]} name={wcaAuthor[1]} isZh={lang === 'zh'} /> : site.author || ''}
          </span>
          <span className={entryClass('-group')}>{groupLabel(site.group, lang)}</span>
        </div>
      </div>

      {hasExternalLinks && (
        <div className={entryClass('-external-links')}>
          {site.youtube && (
            <a href={site.youtube} target="_blank" rel="noopener noreferrer" className="site-row-external-link" title="YouTube" aria-label="YouTube">
              <YouTubeBadge />
            </a>
          )}
          {site.github && (
            <a href={site.github} target="_blank" rel="noopener noreferrer" className="site-row-external-link" title="GitHub" aria-label="GitHub">
              <span className="site-row-github-label">GitHub</span>
            </a>
          )}
        </div>
      )}

      {admin && (
        <div className={entryClass('-admin')}>
          {reorderable && (
            <>
              <button type="button" className="site-admin-btn" disabled={!canMoveUp} title={lang === 'zh' ? '上移' : 'Move up'} aria-label={lang === 'zh' ? '上移' : 'Move up'} onClick={() => onMove(site, -1)}><ArrowUp size={14} /></button>
              <button type="button" className="site-admin-btn" disabled={!canMoveDown} title={lang === 'zh' ? '下移' : 'Move down'} aria-label={lang === 'zh' ? '下移' : 'Move down'} onClick={() => onMove(site, 1)}><ArrowDown size={14} /></button>
            </>
          )}
          <button type="button" className="site-admin-btn" title={lang === 'zh' ? '编辑' : 'Edit'} aria-label={lang === 'zh' ? '编辑' : 'Edit'} onClick={() => onEdit(site)}><Pencil size={14} /></button>
          <button type="button" className="site-admin-btn site-admin-del" title={lang === 'zh' ? '删除' : 'Delete'} aria-label={lang === 'zh' ? '删除' : 'Delete'} onClick={() => onDelete(site)}><Trash2 size={14} /></button>
        </div>
      )}

      {site.alt_urls && site.alt_urls.length > 0 && (
        <div className={entryClass('-alts')}>
          <span className="site-row-alts-label">{TEXTS.altLink[lang]}:</span>
          {site.alt_urls.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="site-row-alt">{linkLabel(u)}</a>)}
        </div>
      )}
    </article>
  );
});

function SitesPageInner() {
  const t = useT();
  const { i18n } = useTranslation();
  const lang: 'en' | 'zh' = (i18n.language.startsWith('zh') ? 'zh' : 'en');
  const admin = useIsAdmin();
  const resultsRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [pageSizes, setPageSizes] = useState({ list: 1, grid: 1 });
  const flipState = useRef<ViewSnapshot | null>(null);
  const flipAnimation = useRef<Animation[]>([]);
  const preparedView = useRef<{ state: ViewSnapshot; time: number } | null>(null);

  function prepareView(next: ViewMode) {
    const list = listRef.current;
    if (next === viewMode || !list || flipAnimation.current.some(animation => animation.playState === 'running')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    preparedView.current = { state: captureView(list, next), time: performance.now() };
  }

  function changeViewMode(next: ViewMode, animate: boolean) {
    if (next === viewMode) return;
    const list = listRef.current;
    // Capture the visible intermediate frame before ending a previous transition.
    // This lets a quick reversal continue from where the cards actually are.
    flipState.current = null;
    if (list && animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const prepared = preparedView.current;
      flipState.current = prepared && performance.now() - prepared.time < 1000 && !flipAnimation.current.some(animation => animation.playState === 'running')
        ? prepared.state : captureView(list, next);
    }
    preparedView.current = null;
    flipAnimation.current.forEach(animation => animation.cancel());
    flipAnimation.current = [];
    // Keep the visible page's first entry in the destination so its shared
    // elements stay mounted when the two layouts have different capacities.
    const nextPage = Math.floor(pageStart / pageSizes[next]) + 1;
    void setQuery({ view: next, page: nextPage });
  }

  const [params, setQuery] = useQueryStates(
    {
      q: parseAsString,
      topic: parseAsArrayOf(parseAsString).withDefault([]),
      events: parseAsArrayOf(parseAsString).withDefault([]),
      sets: parseAsArrayOf(parseAsString).withDefault([]),
      methods: parseAsArrayOf(parseAsString).withDefault([]),
      countries: parseAsArrayOf(parseAsString).withDefault([]),
      view: parseAsStringEnum<ViewMode>(VIEW_MODES).withDefault('list').withOptions({ clearOnDefault: false }),
      page: parseAsInteger.withDefault(1),
    },
    { history: 'replace', scroll: false },
  );
  const viewMode = params.view;
  const pageSize = pageSizes[viewMode];
  const query = params.q || '';
  const selectedTopics = useMemo(() => {
    const seen = new Set<string>();
    return params.topic
      .map((label) => label.trim())
      .filter(Boolean)
      .filter((label) => !algSetForTag(label) && !methodForTag(label) && !countryForTag(label))
      .filter((label) => {
        const key = topicKey(label, lang);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [params.topic, lang]);
  const selectedTopicKeys = useMemo(
    () => new Set(selectedTopics.map((label) => topicKey(label, lang))),
    [selectedTopics, lang],
  );
  const requestedAlgSetIds = useMemo(() => {
    const legacyIds = params.topic.map((label) => algSetForTag(label)?.id).filter((id): id is string => Boolean(id));
    return [...new Set([...params.sets.map(normalizeFilterValue), ...legacyIds])]
      .filter((id) => SITE_ALG_SET_BY_ID.has(id));
  }, [params.sets, params.topic]);
  const requestedMethodIds = useMemo(() => {
    const legacyIds = params.topic.map((label) => methodForTag(label)?.id).filter((id): id is string => Boolean(id));
    return [...new Set([...params.methods.map(normalizeFilterValue), ...legacyIds])]
      .filter((id) => SITE_METHOD_OPTIONS.some((option) => option.id === id));
  }, [params.methods, params.topic]);
  const requestedCountryIds = useMemo(() => {
    const legacyIds = params.topic.map((label) => countryForTag(label)?.id).filter((id): id is string => Boolean(id));
    return [...new Set([...params.countries.map(normalizeFilterValue), ...legacyIds])]
      .filter((id) => SITE_COUNTRY_OPTIONS.some((option) => option.id === id));
  }, [params.countries, params.topic]);
  const selectedEventIds = useMemo(
    () => params.events.filter((id) => SITE_PROJECTS.has(id)),
    [params.events],
  );
  const selectedEvents = useMemo(() => new Set(selectedEventIds), [selectedEventIds]);

  const [sites, setSites] = useState<Site[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<Site | null>(null);
  const [creating, setCreating] = useState(false);
  const [topicCatalog, setTopicCatalog] = useState<string[]>([]);
  const [manageTopics, setManageTopics] = useState(false);
  const [editingTopic, setEditingTopic] = useState<string | null>(null);
  const [topicName, setTopicName] = useState('');
  const [topicBusy, setTopicBusy] = useState(false);
  const [topicError, setTopicError] = useState('');
  const refreshKey = useContentRefreshKey(!editing && !creating && !manageTopics);

  useEffect(() => {
    let cancelled = false;
    listTopics().then((rows) => { if (!cancelled) setTopicCatalog(rows); })
      .catch(() => { if (!cancelled) setTopicError(t('话题加载失败，请重试', 'Could not load topics. Please retry.')); });
    return () => { cancelled = true; };
  }, [t, refreshKey]);

  const editableTopics = useMemo(() => [...new Set([
    ...topicCatalog, ...(sites ?? []).flatMap((site) => site.tags ?? []),
  ])].filter((tag) => !PROJECT_TOPIC_TAGS.has(tag.trim().toLowerCase())
    && !algSetForTag(tag) && !methodForTag(tag) && !countryForTag(tag)), [topicCatalog, sites]);

  async function mutateTopic(method: 'POST' | 'PUT' | 'DELETE', tag: string, replacement?: string) {
    if (method === 'DELETE' && !window.confirm(t(
      `删除话题“${splitLangTag(tag)[lang]}”？关联站点会移除此标签。`,
      `Delete “${splitLangTag(tag)[lang]}”? This tag will be removed from associated sites.`,
    ))) return;
    setTopicBusy(true);
    setTopicError('');
    try {
      await saveTopic(method, tag, replacement);
      // Update immediately; a failed refresh must not make a successful write look unsaved.
      const updateTags = (tags: string[]) => method === 'POST' ? [...tags, tag]
        : tags.flatMap((value) => value !== tag ? [value] : replacement ? [replacement] : []);
      setTopicCatalog((tags) => updateTags(tags));
      if (method !== 'POST') {
        setSites((rows) => rows?.map((site) => ({ ...site, tags: updateTags(site.tags ?? []) })) ?? null);
        const oldKey = topicKey(splitLangTag(tag)[lang], lang);
        const selection = selectedTopics.flatMap((value) => topicKey(value, lang) !== oldKey
          ? [value] : replacement ? [splitLangTag(replacement)[lang]] : []);
        void setQuery({ topic: selection.length ? selection : null, page: null });
      }
      setEditingTopic(null);
      setTopicName('');
    } catch (error) {
      setTopicError(error instanceof Error ? error.message : t('保存失败', 'Save failed'));
    } finally {
      setTopicBusy(false);
    }
  }

  useEffect(() => {
    let cancel = false;
    listSites()
      .then((rows) => { if (!cancel) setSites(rows); })
      .catch((e) => { if (!cancel) setLoadErr(e instanceof Error ? e.message : String(e)); });
    return () => { cancel = true; };
  }, [refreshKey]);

  const [inputValue, setInputValue] = useState(query);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    setInputValue((prev) => (prev === query ? prev : query));
  }, [query]);

  useEffect(() => {
    if (inputValue === query) return;
    if (composing) return;
    const t = setTimeout(() => {
      void setQuery({ q: inputValue || null, page: null });
    }, 150);
    return () => clearTimeout(t);
  }, [inputValue, composing, query, setQuery]);

  const algSetOptions = useMemo(() => {
    const present = new Set<string>();
    for (const site of sites ?? []) {
      for (const rawTag of site.tags ?? []) {
        const option = algSetForTag(rawTag);
        if (option) present.add(option.id);
      }
    }
    return SITE_ALG_SET_OPTIONS.filter((option) => present.has(option.id));
  }, [sites]);
  const methodOptions = useMemo(() => {
    const present = new Set<string>();
    for (const site of sites ?? []) {
      for (const rawTag of site.tags ?? []) {
        const option = methodForTag(rawTag);
        if (option) present.add(option.id);
      }
    }
    return SITE_METHOD_OPTIONS.filter((option) => present.has(option.id));
  }, [sites]);
  const selectedAlgSetIds = useMemo(() => {
    const available = new Set(algSetOptions.map((option) => option.id));
    return requestedAlgSetIds.filter((id) => available.has(id));
  }, [algSetOptions, requestedAlgSetIds]);
  const selectedAlgSets = useMemo(() => new Set(selectedAlgSetIds), [selectedAlgSetIds]);
  const selectedMethodIds = useMemo(() => {
    const available = new Set(methodOptions.map((option) => option.id));
    return requestedMethodIds.filter((id) => available.has(id));
  }, [methodOptions, requestedMethodIds]);
  const selectedMethods = useMemo(() => new Set(selectedMethodIds), [selectedMethodIds]);
  const countryOptions = useMemo(() => {
    const present = new Set<string>();
    for (const site of sites ?? []) {
      for (const rawTag of site.tags ?? []) {
        const option = countryForTag(rawTag);
        if (option) present.add(option.id);
      }
    }
    return SITE_COUNTRY_OPTIONS.filter((option) => present.has(option.id));
  }, [sites]);
  const selectedCountryIds = useMemo(() => {
    const available = new Set(countryOptions.map((option) => option.id));
    return requestedCountryIds.filter((id) => available.has(id));
  }, [countryOptions, requestedCountryIds]);
  const selectedCountries = useMemo(() => new Set(selectedCountryIds), [selectedCountryIds]);

  const topics = useMemo(() => {
    const byLabel = new Map<string, { label: string; count: number; firstSeen: number }>();
    let firstSeen = 0;
    for (const site of sites ?? []) {
      const seenForSite = new Set<string>();
      for (const rawTag of site.tags ?? []) {
        if (PROJECT_TOPIC_TAGS.has(rawTag.trim().toLowerCase())) continue;
        if (algSetForTag(rawTag) || methodForTag(rawTag) || countryForTag(rawTag)) continue;
        const label = splitLangTag(rawTag)[lang].trim();
        if (!label) continue;
        const key = label.toLocaleLowerCase(lang === 'zh' ? 'zh-Hans' : 'en');
        if (seenForSite.has(key)) continue;
        seenForSite.add(key);
        const existing = byLabel.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          byLabel.set(key, { label, count: 1, firstSeen });
          firstSeen += 1;
        }
      }
    }
    for (const tag of editableTopics) {
      const label = splitLangTag(tag)[lang].trim();
      const key = label.toLocaleLowerCase(lang === 'zh' ? 'zh-Hans' : 'en');
      if (label && !byLabel.has(key)) byLabel.set(key, { label, count: 0, firstSeen: firstSeen++ });
    }
    return [...byLabel.values()].sort((a, b) => b.count - a.count || a.firstSeen - b.firstSeen);
  }, [sites, lang, editableTopics]);

  const toggleTopic = useCallback((label: string) => {
    const key = topicKey(label, lang);
    const next = selectedTopicKeys.has(key)
      ? selectedTopics.filter((topic) => topicKey(topic, lang) !== key)
      : [...selectedTopics, label];
    void setQuery({
      page: null,
      topic: next.length > 0 ? next : null,
      sets: selectedAlgSetIds.length > 0 ? selectedAlgSetIds : null,
      methods: selectedMethodIds.length > 0 ? selectedMethodIds : null,
      countries: selectedCountryIds.length > 0 ? selectedCountryIds : null,
    });
  }, [
    selectedTopics, selectedTopicKeys, selectedAlgSetIds, selectedMethodIds,
    selectedCountryIds, lang, setQuery,
  ]);

  const eventPickerGroups = useMemo<readonly PuzzlePickerGroup[]>(() => [
    {
      id: 'wca',
      label: TEXTS.wcaProjects[lang],
      items: ACTIVE_WCA_EVENT_IDS.map((id) => ({
        id,
        label: eventDisplayName(id, lang === 'zh'),
        iconClass: `event-${id}`,
      })),
    },
    {
      id: 'non-wca',
      label: TEXTS.otherProjects[lang],
      items: [{ id: 'fto', label: 'FTO', iconClass: 'unofficial-fto' }],
    },
  ], [lang]);

  const algSetPickerGroups = useMemo<readonly PuzzlePickerGroup[]>(() => [{
    id: 'alg-sets',
    label: TEXTS.algSets[lang],
    items: algSetOptions.map((option) => ({ id: option.id, label: option.label[lang] })),
  }], [algSetOptions, lang]);

  const methodPickerGroups = useMemo<readonly PuzzlePickerGroup[]>(() => [{
    id: 'methods',
    label: TEXTS.methods[lang],
    items: methodOptions.map((option) => ({ id: option.id, label: option.label[lang] })),
  }], [methodOptions, lang]);

  const [countryPins, toggleCountryPin] = usePinnedCountries();
  const countryPickerGroups = useMemo<readonly PuzzlePickerGroup[]>(() => {
    const { pinned, others } = partitionPinnedCountries(countryOptions, countryPins, option => option.id);
    return [{
      id: 'countries',
      label: TEXTS.countries[lang],
      items: [...pinned, ...others].map((option) => ({ id: option.id, label: option.label[lang] })),
    }];
  }, [countryOptions, countryPins, lang]);

  const toggleAlgSet = useCallback((id: string) => {
    if (!algSetOptions.some((option) => option.id === id)) return;
    const next = new Set(selectedAlgSets);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const ordered = algSetOptions.map((option) => option.id).filter((optionId) => next.has(optionId));
    void setQuery({
      page: null,
      sets: ordered.length > 0 ? ordered : null,
      methods: selectedMethodIds.length > 0 ? selectedMethodIds : null,
      countries: selectedCountryIds.length > 0 ? selectedCountryIds : null,
      topic: selectedTopics.length > 0 ? selectedTopics : null,
    });
  }, [algSetOptions, selectedAlgSets, selectedMethodIds, selectedCountryIds, selectedTopics, setQuery]);

  const toggleMethod = useCallback((id: string) => {
    if (!methodOptions.some((option) => option.id === id)) return;
    const next = new Set(selectedMethods);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const ordered = methodOptions.map((option) => option.id).filter((optionId) => next.has(optionId));
    void setQuery({
      page: null,
      methods: ordered.length > 0 ? ordered : null,
      sets: selectedAlgSetIds.length > 0 ? selectedAlgSetIds : null,
      countries: selectedCountryIds.length > 0 ? selectedCountryIds : null,
      topic: selectedTopics.length > 0 ? selectedTopics : null,
    });
  }, [methodOptions, selectedMethods, selectedAlgSetIds, selectedCountryIds, selectedTopics, setQuery]);

  const toggleCountry = useCallback((id: string) => {
    if (!countryOptions.some((option) => option.id === id)) return;
    const next = new Set(selectedCountries);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const ordered = countryOptions.map((option) => option.id).filter((optionId) => next.has(optionId));
    void setQuery({
      page: null,
      countries: ordered.length > 0 ? ordered : null,
      sets: selectedAlgSetIds.length > 0 ? selectedAlgSetIds : null,
      methods: selectedMethodIds.length > 0 ? selectedMethodIds : null,
      topic: selectedTopics.length > 0 ? selectedTopics : null,
    });
  }, [countryOptions, selectedCountries, selectedAlgSetIds, selectedMethodIds, selectedTopics, setQuery]);

  const toggleEvent = useCallback((eventId: string) => {
    if (!SITE_PROJECTS.has(eventId)) return;
    const next = new Set(selectedEvents);
    if (next.has(eventId)) next.delete(eventId);
    else next.add(eventId);
    void setQuery({ events: SITE_PROJECT_IDS.filter((id) => next.has(id)), page: null });
  }, [selectedEvents, setQuery]);

  const fuse = useMemo(
    () =>
      new Fuse(sites ?? [], {
        keys: [
          { name: 'name', weight: 0.25 },
          { name: 'name_zh', weight: 0.25 },
          { name: 'name_en', weight: 0.18 },
          { name: 'desc_zh', weight: 0.12 },
          { name: 'desc_en', weight: 0.08 },
          { name: 'author', weight: 0.05 },
          {
            name: 'tagTokens',
            weight: 0.3,
            getFn: (s: Site) =>
              (s.tags ?? []).flatMap((t) => {
                const { en, zh } = splitLangTag(t);
                return [en, zh].filter(Boolean);
              }),
          },
          { name: 'url', weight: 0.05 },
          { name: 'github', weight: 0.05 },
        ],
        threshold: 0.35,
        minMatchCharLength: 2,
        ignoreLocation: true,
      }),
    [sites],
  );

  const filtered = useMemo(() => {
    if (!sites) return [];
    const locale = lang === 'zh' ? 'zh-Hans' : 'en';
    const topicCandidates = selectedTopicKeys.size > 0
      ? sites.filter((site) => (site.tags ?? []).some((rawTag) => (
        selectedTopicKeys.has(splitLangTag(rawTag)[lang].trim().toLocaleLowerCase(locale))
      )))
      : sites;
    const algSetCandidates = selectedAlgSetIds.length > 0
      ? topicCandidates.filter((site) => (site.tags ?? []).some((rawTag) => {
        const option = algSetForTag(rawTag);
        return option ? selectedAlgSets.has(option.id) : false;
      }))
      : topicCandidates;
    const methodCandidates = selectedMethodIds.length > 0
      ? algSetCandidates.filter((site) => (site.tags ?? []).some((rawTag) => {
        const option = methodForTag(rawTag);
        return option ? selectedMethods.has(option.id) : false;
      }))
      : algSetCandidates;
    const countryCandidates = selectedCountryIds.length > 0
      ? methodCandidates.filter((site) => (site.tags ?? []).some((rawTag) => {
        const option = countryForTag(rawTag);
        return option ? selectedCountries.has(option.id) : false;
      }))
      : methodCandidates;
    const candidates = selectedEventIds.length > 0
      ? countryCandidates.filter((site) => selectedEventIds.some((eventId) => siteMatchesEvent(site, eventId)))
      : countryCandidates;
    const q = query.trim();
    if (!q) return deadLast(candidates);
    // 先只认精确子串(不区分大小写),按命中字段分层排序 —— 搜 "MCC" 就该给含 MCC 的,
    // 而不是被 Fuse 判成「像 FMC」的一大片噪音(3 字母缩写编辑距离 2 就命中)。
    // 精确匹配独立于 Fuse 算,不受 threshold 影响,不会漏。
    const lower = q.toLowerCase();
    const exact = candidates
      .map((site, i) => ({ site, i, tier: matchTier(site, lower) }))
      .filter((r) => r.tier < 3)
      .sort((a, b) => a.tier - b.tier || a.i - b.i)
      .map((r) => r.site);
    if (exact.length) return deadLast(exact);
    // 一条精确的都没有(拼错 / 记岔了)才降级到 Fuse 模糊,保住容错。
    const candidateIds = new Set(candidates.map((site) => site.id));
    return deadLast(fuse.search(q).map((r) => r.item).filter((site) => candidateIds.has(site.id)));
  }, [
    sites, query, selectedTopicKeys, selectedAlgSetIds, selectedAlgSets,
    selectedMethodIds, selectedMethods, selectedCountryIds, selectedCountries,
    selectedEventIds, lang, fuse,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, params.page));
  const pageStart = (page - 1) * pageSize;

  useLayoutEffect(() => {
    const results = resultsRef.current;
    if (!results) return;

    const pageCapacity = (view: ViewMode) => {
      const { gap, columns, style } = siteViewMetrics(results, view);
      const rowHeight = Number.parseFloat(style.getPropertyValue(
        view === 'grid' ? '--site-grid-page-row' : '--site-list-page-row',
      ));
      const headingHeight = view === 'list'
        ? Number.parseFloat(style.getPropertyValue('--site-list-heading-space'))
        : 0;
      const rows = Math.max(1, Math.floor((results.clientHeight - headingHeight) / (rowHeight + gap)));
      return rows * columns;
    };
    const measure = () => {
      const list = pageCapacity('list');
      const grid = pageCapacity('grid');
      if (!Number.isFinite(list) || !Number.isFinite(grid)) return;
      setPageSizes((current) => current.list === list && current.grid === grid ? current : { list, grid });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(results);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const results = resultsRef.current;
    if (results?.scrollTop) results.scrollTop = 0;
  }, [page, pageSize, filtered, viewMode]);

  useLayoutEffect(() => {
    preparedView.current = null;
    const invalidate = () => { preparedView.current = null; };
    // A hover snapshot is only reusable while the actual geometry is unchanged.
    window.addEventListener('scroll', invalidate, true);
    window.addEventListener('resize', invalidate);
    const list = listRef.current;
    const observer = new ResizeObserver(invalidate);
    if (list) {
      observer.observe(list);
      list.addEventListener('load', invalidate, true);
    }
    document.fonts.addEventListener('loadingdone', invalidate);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', invalidate, true);
      window.removeEventListener('resize', invalidate);
      list?.removeEventListener('load', invalidate, true);
      document.fonts.removeEventListener('loadingdone', invalidate);
    };
  }, [viewMode, filtered, admin, lang, page]);

  useLayoutEffect(() => {
    const state = flipState.current;
    flipState.current = null;
    const list = listRef.current;
    if (!state || !list) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;
    // Only tween rows intersecting the result area in either layout.
    const area = resultsRef.current?.getBoundingClientRect();
    const inViewport = (bounds: DOMRect) => bounds.bottom > (area?.top ?? 0) && bounds.top < (area?.bottom ?? window.innerHeight);
    const visibleBefore = new Set<Element | null>([...state].filter(([, bounds]) => inViewport(bounds)).map(([element]) => element.closest('article')));
    const visibleAfter = new Set(visibleSiteElements(list));
    const roots = Array.from(list.children).filter(element => visibleAfter.has(element) || visibleBefore.has(element));
    // Only the icon and name move between layouts. Resizing a text-bearing
    // ancestor either stretches glyphs or forces layout on every animation frame.
    const targets = roots.flatMap(element => [...element.querySelectorAll(FLIP_TARGETS)]);
    if (targets.length === 0) return;
    list.setAttribute('data-view-animating', '');
    roots.forEach(element => element.setAttribute('data-view-transition', ''));
    const clearTransition = () => {
      list.removeAttribute('data-view-animating');
      roots.forEach(element => element.removeAttribute('data-view-transition'));
    };
    // Batch all destination reads before writing transforms. Flip's size fitting
    // inserts matrix probes even with zero-duration scale tweens, forcing repeated
    // layout. These shared elements only need translation, never size fitting.
    const offsets = new Map(targets.map(element => {
      const before = state.get(element);
      const after = element.getBoundingClientRect();
      return [element, { x: before ? before.left - after.left : 0, y: before ? before.top - after.top : 0 }];
    }));
    // Native transform animations keep running on the compositor while the
    // shared corner observer updates paint on the main thread.
    const animations = targets.map(element => {
      const offset = offsets.get(element)!;
      return state.has(element)
        ? element.animate([
          { transform: `translate(${offset.x}px, ${offset.y}px)` },
          { transform: 'translate(0, 0)' },
        ], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
        : element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    });
    const details = roots.flatMap(element => [...element.querySelectorAll('.site-row-host, .site-row-author, .site-row-desc')]);
    animations.push(...details.map(element => element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 })));
    flipAnimation.current = animations;
    let disposed = false;
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (!disposed) clearTransition();
    });
    const finish = () => {
      disposed = true;
      animations.forEach(animation => animation.cancel());
      clearTransition();
    };
    window.addEventListener('resize', finish);
    reducedMotion.addEventListener('change', finish);
    return () => {
      finish();
      flipAnimation.current = [];
      window.removeEventListener('resize', finish);
      reducedMotion.removeEventListener('change', finish);
    };
  }, [viewMode, filtered, admin, page]);


  function applySaved(saved: Site) {
    setSites((prev) => {
      if (!prev) return [saved];
      const i = prev.findIndex((s) => s.id === saved.id);
      if (i >= 0) {
        const copy = prev.slice();
        copy[i] = saved;
        return copy;
      }
      return [...prev, saved];
    });
    setEditing(null);
    setCreating(false);
  }

  const handleDelete = useCallback(async (s: Site) => {
    if (!window.confirm(TEXTS.confirmDel[lang])) return;
    try {
      await deleteSite(s.id);
      setSites((prev) => prev?.filter((x) => x.id !== s.id) ?? null);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : String(e));
    }
  }, [lang]);

  const handleMove = useCallback(async (s: Site, dir: -1 | 1) => {
    if (!sites) return;
    const groupRows = sites.filter((x) => x.group === s.group);
    const idx = groupRows.findIndex((x) => x.id === s.id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= groupRows.length) return;
    const newOrder = groupRows.slice();
    [newOrder[idx], newOrder[j]] = [newOrder[j], newOrder[idx]];
    const ids = newOrder.map((x) => x.id);
    setSites((prev) => {
      if (!prev) return prev;
      const others = prev.filter((x) => x.group !== s.group);
      return [...others, ...newOrder];
    });
    try {
      await reorderGroup(s.group, ids);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : String(e));
      listSites().then(setSites).catch(() => {});
    }
  }, [sites]);

  return (
    <div className="sites-page">
      <main className="sites-main">
        <header className="sites-page-header">
          <div className="sites-heading">
            <BackHome className="sites-back" />
            <div className="sites-title-row">
              <h1 className="sites-title">
                {TEXTS.title[lang]}
                {sites && <span className="sites-title-count">{filtered.length} {TEXTS.sites[lang]}</span>}
              </h1>
              {admin && (
                <button
                  type="button"
                  className="sites-heading-action"
                  onClick={() => setCreating(true)}
                  aria-label={TEXTS.add[lang]}
                  title={TEXTS.add[lang]}
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
          </div>
          <div className="sites-page-actions">
            <div className="sites-search">
              <Search size={14} className="sites-search-icon" />
              <input
                autoComplete="off"
                className="sites-search-input"
                placeholder={TEXTS.searchPh[lang]}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={(e) => {
                  setComposing(false);
                  setInputValue((e.target as HTMLInputElement).value);
                }}
              />
              {inputValue && (
                <ClearButton
                  onClick={() => {
                    setInputValue('');
                    void setQuery({ q: null, page: null });
                  }}
                  preserveFocus
                />
              )}
            </div>
          </div>
        </header>

        {sites && (
          <div className="sites-filter-row" data-site-surface="panel">
            <div className="sites-filter-control" aria-label={TEXTS.projects[lang]}>
              <PuzzlePicker
                isZh={lang === 'zh'}
                groups={eventPickerGroups}
                selectedEvents={selectedEvents}
                onToggle={toggleEvent}
              />
              {selectedEventIds.length > 0 && (
                <ClearButton
                  variant="standalone"
                  ariaLabel={TEXTS.clearProjects[lang]}
                  onClick={() => void setQuery({ events: [], page: null })}
                />
              )}
            </div>
            {algSetOptions.length > 0 && (
              <div className="sites-filter-control" aria-label={TEXTS.algSets[lang]}>
                <PuzzlePicker
                  isZh={lang === 'zh'}
                  groups={algSetPickerGroups}
                  placeholderLabel={TEXTS.algSets[lang]}
                  showTriggerIcon={false}
                  showItemIcons={false}
                  selectedEvents={selectedAlgSets}
                  onToggle={toggleAlgSet}
                />
                {selectedAlgSetIds.length > 0 && (
                  <ClearButton
                    variant="standalone"
                    ariaLabel={TEXTS.clearAlgSets[lang]}
                    onClick={() => void setQuery({
                      page: null,
                      sets: null,
                      methods: selectedMethodIds.length > 0 ? selectedMethodIds : null,
                      countries: selectedCountryIds.length > 0 ? selectedCountryIds : null,
                      topic: selectedTopics.length > 0 ? selectedTopics : null,
                    })}
                  />
                )}
              </div>
            )}
            {methodOptions.length > 0 && (
              <div className="sites-filter-control" aria-label={TEXTS.methods[lang]}>
                <PuzzlePicker
                  isZh={lang === 'zh'}
                  groups={methodPickerGroups}
                  placeholderLabel={TEXTS.methods[lang]}
                  showTriggerIcon={false}
                  showItemIcons={false}
                  selectedEvents={selectedMethods}
                  onToggle={toggleMethod}
                />
                {selectedMethodIds.length > 0 && (
                  <ClearButton
                    variant="standalone"
                    ariaLabel={TEXTS.clearMethods[lang]}
                    onClick={() => void setQuery({
                      page: null,
                      methods: null,
                      sets: selectedAlgSetIds.length > 0 ? selectedAlgSetIds : null,
                      countries: selectedCountryIds.length > 0 ? selectedCountryIds : null,
                      topic: selectedTopics.length > 0 ? selectedTopics : null,
                    })}
                  />
                )}
              </div>
            )}
            {countryOptions.length > 0 && (
              <div className="sites-filter-control" aria-label={TEXTS.countries[lang]}>
                <PuzzlePicker
                  isZh={lang === 'zh'}
                  groups={countryPickerGroups}
                  itemAction={item => <CountryPinButton name={item.label} pinned={countryPins.includes(item.id)} onToggle={() => toggleCountryPin(item.id)} />}
                  placeholderLabel={TEXTS.countries[lang]}
                  showTriggerIcon={false}
                  showItemIcons={false}
                  selectedEvents={selectedCountries}
                  onToggle={toggleCountry}
                />
                {selectedCountryIds.length > 0 && (
                  <ClearButton
                    variant="standalone"
                    ariaLabel={TEXTS.clearCountries[lang]}
                    onClick={() => void setQuery({
                      page: null,
                      countries: null,
                      sets: selectedAlgSetIds.length > 0 ? selectedAlgSetIds : null,
                      methods: selectedMethodIds.length > 0 ? selectedMethodIds : null,
                      topic: selectedTopics.length > 0 ? selectedTopics : null,
                    })}
                  />
                )}
              </div>
            )}
            <div className="sites-view-toggle" role="group" aria-label={t('视图', 'View')}>
              <button type="button" className={`sites-view-btn${viewMode === 'list' ? ' is-active' : ''}`} onPointerEnter={() => prepareView('list')} onPointerDown={() => prepareView('list')} onFocus={() => prepareView('list')} onClick={(event) => changeViewMode('list', event.detail > 0)} aria-label={t('列表视图', 'List view')} aria-pressed={viewMode === 'list'} title={t('列表视图', 'List view')}>
                <List size={16} />
              </button>
              <button type="button" className={`sites-view-btn${viewMode === 'grid' ? ' is-active' : ''}`} onPointerEnter={() => prepareView('grid')} onPointerDown={() => prepareView('grid')} onFocus={() => prepareView('grid')} onClick={(event) => changeViewMode('grid', event.detail > 0)} aria-label={t('卡片视图', 'Card view')} aria-pressed={viewMode === 'grid'} title={t('卡片视图', 'Card view')}>
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>
        )}

        {sites && (topics.length > 0 || admin) && (
          <section className="sites-topics" aria-labelledby="sites-topics-title">
            <div className="sites-topics-heading">
              <h2 id="sites-topics-title">{TEXTS.topics[lang]}</h2>
              {admin && (
                <MoreToggle
                  type="button"
                  className="sites-heading-action"
                  expanded={manageTopics}
                  aria-label={t('管理话题', 'Manage topics')}
                  title={t('管理话题', 'Manage topics')}
                  onClick={() => setManageTopics((value) => !value)}
                >
                  <Pencil size={14} />
                </MoreToggle>
              )}
            </div>
            {admin && manageTopics && <div className="sites-topic-manager">
              <form className="sites-topic-form" onSubmit={(event) => {
                event.preventDefault();
                void mutateTopic(editingTopic === null ? 'POST' : 'PUT', editingTopic ?? topicName.trim(), topicName.trim());
              }}>
                <label className="site-editor-row">{t('话题名称（英文 中文）', 'Topic name (English Chinese)')}
                  <span className="sites-topic-input-wrap">
                    <input autoComplete="off" className="site-editor-input" required maxLength={160} value={topicName} disabled={topicBusy}
                      onChange={(event) => setTopicName(event.target.value)} />
                    {topicName && !topicBusy && <ClearButton onClick={() => setTopicName('')} />}
                  </span>
                </label>
                <button className="site-editor-save" disabled={topicBusy || !topicName.trim()}>
                  {editingTopic === null ? t('新增话题', 'Add topic') : t('保存', 'Save')}
                </button>
                {editingTopic !== null && <button type="button" className="site-editor-cancel" disabled={topicBusy}
                  onClick={() => { setEditingTopic(null); setTopicName(''); }}>{t('取消', 'Cancel')}</button>}
              </form>
              {topicError && <p role="alert">{topicError}</p>}
              <div className="sites-topic-list">
                {editableTopics.map((tag) => <span className="sites-topic-actions" key={tag}>
                  <span>{splitLangTag(tag)[lang]}</span>
                  <button type="button" className="sites-add-btn" disabled={topicBusy}
                    aria-label={`${t('编辑话题', 'Edit topic')} ${splitLangTag(tag)[lang]}`}
                    onClick={() => { setEditingTopic(tag); setTopicName(tag); }}><Pencil size={14} /></button>
                  <button type="button" className="sites-add-btn" disabled={topicBusy}
                    aria-label={`${t('删除话题', 'Delete topic')} ${splitLangTag(tag)[lang]}`}
                    onClick={() => { void mutateTopic('DELETE', tag); }}><Trash2 size={14} /></button>
                </span>)}
              </div>
            </div>}
            <div className="sites-topic-list">
              {topics.map((topic) => {
                const active = selectedTopicKeys.has(topicKey(topic.label, lang));
                return (
                  <button
                    key={topic.label}
                    type="button"
                    className={`sites-topic${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleTopic(topic.label)}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}


        <div className="sites-results" ref={resultsRef}>
          {loadErr ? (
            <div className="sites-empty">{TEXTS.err[lang]}: {loadErr}</div>
          ) : !sites ? (
            <div className="sites-empty"><LoadingIndicator>{TEXTS.loading[lang]}</LoadingIndicator></div>
          ) : filtered.length === 0 ? (
            <div className="sites-empty">{TEXTS.noResults[lang]}</div>
          ) : (
            <div ref={listRef} className={`sites-list${viewMode === 'grid' ? ' is-grid' : ''}`}>
              <div className="sites-list-head" aria-hidden>
                <span />
                <span>{TEXTS.colName[lang]}</span>
                <span>{TEXTS.colAuthor[lang]}</span>
                <span>{TEXTS.colDesc[lang]}</span>
              </div>
              {filtered.slice(pageStart, pageStart + pageSize).map((s, index) => {
                const i = pageStart + index;
                const rowProps = {
                  site: s,
                  lang,
                  admin,
                  reorderable: !query.trim() && selectedTopics.length === 0 && selectedEventIds.length === 0 && selectedAlgSetIds.length === 0 && selectedMethodIds.length === 0 && selectedCountryIds.length === 0,
                  canMoveUp: i > 0 && filtered[i - 1].group === s.group,
                  canMoveDown: i < filtered.length - 1 && filtered[i + 1].group === s.group,
                  onEdit: setEditing,
                  onDelete: handleDelete,
                  onMove: handleMove,
                } satisfies RowProps;
                return <SiteEntry key={s.id} {...rowProps} />;
              })}
            </div>
          )}
        </div>
        {filtered.length > 0 && (
          <div className="sites-pagination-slot">
            {totalPages > 1 && (
              <Paginator
                page={page}
                totalPages={totalPages}
                className="sites-pagination"
                onPageChange={(next) => void setQuery({ page: next })}
              />
            )}
          </div>
        )}
      </main>

      {(editing || creating) && (
        <SiteEditor
          initial={editing}
          defaultGroup={DEFAULT_GROUP}
          lang={lang}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={applySaved}
        />
      )}
    </div>
  );
}

export default function SitesPage() {
  return (
    <Suspense fallback={<div className="sites-page"><div className="sites-empty"><LoadingIndicator /></div></div>}>
      <SitesPageInner />
    </Suspense>
  );
}
