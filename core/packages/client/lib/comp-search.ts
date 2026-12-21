// Ported from packages/client-vite/src/utils/comp_search.ts.
import type { UpcomingCompRecord } from '@cuberoot/shared/wca-competition-data';
import {
  CompetitionIndexContractError,
  mergeCompetitionIndexes,
  pendingCompetitionDetails,
  type PendingCompetitionDetails,
} from '@cuberoot/shared/competition-index';
import { WCA_COUNTRY_TO_ISO2 } from '@cuberoot/shared/country-flag';
import { countryName } from './country-name';
import { compNamesVersion, countryToIso2, loadCompNames } from './country-flags';
import { resolveCompName } from './comp-localize';
import { localizeCity, resolveCnProvince } from './city-localize';
import { statsUrl } from './stats-base';
import { compLocalDate } from './wca-date';

export interface Comp extends PendingCompetitionDetails, Pick<UpcomingCompRecord,
  'event_change_deadline' | 'round_meta' | 'event_regs' | 'dual_events' | 'h2h_events'
> {
  competitors?: number;
  id: string;
  name: string;
  /** Source-provided Chinese name, including non-WCA competitions. */
  name_zh?: string;
  city?: string;
  country: string;
  start_date: string;
  end_date: string;
  events?: string[];
  /** 比赛场地经度 — 用来估算比赛当地时区,按比赛本地日期分桶(当前/未来/往期)。 */
  longitude_degrees?: number;
  /** 比赛场地纬度 — 多地代码(XW/XA/…)为 null/缺省。地理之最统计用。 */
  latitude_degrees?: number | null;
  /** 场馆海拔(整数米,管道由经纬度反查 DEM,可为负);无坐标 / 尚未回填时缺省。 */
  elevation?: number;
  /** 报名开放/截止时刻（ISO 8601 UTC）— 仅 upcoming JSON 有；首页「报名」标签用。 */
  registration_open?: string | null;
  registration_close?: string | null;
  /** 人数上限（0/缺省=无上限）— upcoming JSON 有。 */
  competitor_limit?: number;
  /** event 短码 → 该项目轮次数（all_past_comps / all_upcoming_comps 静态字段，~90% 覆盖）。卡片项目图标下显示。 */
  rounds?: Record<string, number>;
}

export const CANCELLED_BUFFER_DAYS = 60;

export function defaultCancelledCutoffIso(now = Date.now()): string {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() - CANCELLED_BUFFER_DAYS);
  return d.toISOString().slice(0, 10);
}

/** Historical heuristic only. A missing event list is unknown, not evidence of cancellation. */
export function isCancelledComp(
  c: { end_date?: string; start_date: string; events?: string[] },
  cutoffIso: string = defaultCancelledCutoffIso(),
): boolean {
  const endIso = c.end_date || c.start_date;
  return !!endIso && endIso < cutoffIso && c.events?.length === 0;
}

let cache: Comp[] | null = null;
let inflight: Promise<Comp[]> | null = null;
let landingCache: Comp[] | null = null;
let landingInflight: Promise<Comp[]> | null = null;

function normalizeCountry(raw: string): string {
  if (!raw) return '';
  if (raw.length === 2) return raw.toLowerCase();
  return countryToIso2(raw);
}

function mergeOverlap(past: Comp, upcoming: Comp): Comp {
  if (past.end_date !== upcoming.end_date) return upcoming;
  if (past.competitors != null) return past;
  const { rounds: _rounds, event_regs: _registrations, ...catalog } = upcoming;
  return { ...past, ...catalog, ...pendingCompetitionDetails(past, upcoming) };
}

// The calendar and search can display a row from its own data. Translation
// updates arrive separately through useFlagData. Other callers await both.
async function loadCompetitionRows(): Promise<Comp[]> {
  if (cache) return cache;
  if (!inflight) {
    inflight = (async () => {
      const loadList = async (path: string): Promise<{ ok: boolean; rows: Comp[] }> => {
        try {
          const response = await fetch(statsUrl(path));
          if (!response.ok) return { ok: false, rows: [] };
          const payload: unknown = await response.json();
          return Array.isArray(payload)
            ? { ok: true, rows: payload as Comp[] }
            : { ok: false, rows: [] };
        } catch {
          return { ok: false, rows: [] };
        }
      };
      const [past, upcoming] = await Promise.all([
        loadList('/stats/all_past_comps.json'),
        loadList('/stats/all_upcoming_comps.json'),
      ]);
      if (!past.ok || !upcoming.ok) throw new Error('competition indexes unavailable');
      const norm = (c: Comp): Comp => ({ ...c, country: normalizeCountry(c.country) });
      cache = mergeCompetitionIndexes(past.rows, upcoming.rows, {
        past: 'all_past_comps.json',
        upcoming: 'all_upcoming_comps.json',
        overlap: mergeOverlap,
      }).map(norm);
      return cache;
    })().catch((error) => {
      inflight = null;
      throw error;
    });
  }
  return inflight;
}

export async function loadComps(): Promise<Comp[]> {
  const [rows] = await Promise.all([loadCompetitionRows(), loadCompNames()]);
  return rows;
}

/** Homepage competition window: every upcoming competition plus enough recent
 * history for the existing previous-30-days tab. Full history remains available
 * through loadComps(), but is only needed after the user starts a comp search. */
export async function loadLandingComps(): Promise<Comp[]> {
  if (landingCache) return landingCache;
  if (!landingInflight) {
    landingInflight = Promise.all([
      fetch(statsUrl('/stats/recent_past_comps.json')).then(async (response) => {
        if (!response.ok) throw new Error('recent past competitions unavailable');
        const rows: unknown = await response.json();
        if (!Array.isArray(rows)) throw new Error('invalid recent past competitions');
        return rows as Comp[];
      }),
      fetch(statsUrl('/stats/all_upcoming_comps.json')).then(async (response) => {
        if (!response.ok) throw new Error('upcoming competitions unavailable');
        const rows: unknown = await response.json();
        if (!Array.isArray(rows)) throw new Error('invalid upcoming competitions');
        return rows as Comp[];
      }),
    ]).then(([past, upcoming]) => {
      landingCache = mergeCompetitionIndexes(past, upcoming, {
        past: 'recent_past_comps.json',
        upcoming: 'all_upcoming_comps.json',
        overlap: mergeOverlap,
      }).map((c) => ({ ...c, country: normalizeCountry(c.country) }));
      return landingCache;
    }).catch((error: unknown) => {
      if (error instanceof CompetitionIndexContractError) throw error;
      return loadCompetitionRows();
    });
  }
  return landingInflight;
}

const countryBySearchName = new Map<string, string>();
for (const [alias, iso2] of Object.entries(WCA_COUNTRY_TO_ISO2)) {
  if (iso2) countryBySearchName.set(alias.toLowerCase(), iso2);
}
for (const iso2 of new Set(countryBySearchName.values())) {
  countryBySearchName.set(countryName(iso2, true), iso2);
  countryBySearchName.set(countryName(iso2, false).toLowerCase(), iso2);
}

interface SynEntry { tokens: string[]; phrase?: boolean }
const NAME_SYNONYMS: Record<string, SynEntry> = {
  '锦标赛': { tokens: ['championship'] },
  '世锦赛': { tokens: ['world', 'championship'] },
  '中锦赛': { tokens: ['china', 'championship'], phrase: true },
  '公开赛': { tokens: ['open'] },
  'wc': { tokens: ['world', 'championship'] },
  // 六大洲锦标赛(WCA championship_type _Africa/_Asia/_Europe/_North America/_Oceania/_South America)常用简称。
  '亚锦赛': { tokens: ['asian', 'championship'] },
  '亚洲锦标赛': { tokens: ['asian', 'championship'] },
  '非锦赛': { tokens: ['african', 'championship'] },
  '非洲锦标赛': { tokens: ['african', 'championship'] },
  '欧锦赛': { tokens: ['european', 'championship'] },
  '欧洲锦标赛': { tokens: ['european', 'championship'] },
  '北美锦标赛': { tokens: ['north', 'american', 'championship'] },
  '南美锦赛': { tokens: ['south', 'american', 'championship'] },
  '南美锦标赛': { tokens: ['south', 'american', 'championship'] },
  '大洋锦赛': { tokens: ['oceanic', 'championship'] },
  '大洋洲锦标赛': { tokens: ['oceanic', 'championship'] },
};

function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
// Parse once per query. Synonym order matters for partial matches such as "锦".
function nameMatcher(query: string) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const synonyms = Object.entries(NAME_SYNONYMS);
  const expanded = tokens.map(token => synonyms.find(([key]) => key.includes(token))?.[1]);
  const alternatives = expanded.some(Boolean) ? expanded.map((syn, i) => {
    if (!syn) return (text: string) => text.includes(tokens[i]);
    if (syn.phrase) {
      const phrase = new RegExp(syn.tokens.map(escapeRe).join('\\s+'));
      return (text: string) => phrase.test(text);
    }
    return (text: string) => syn.tokens.every(t => text.includes(t));
  }) : null;
  if (tokens.length === 1 && !alternatives) return (text: string) => text.includes(tokens[0]);
  return (text: string) => tokens.every(t => text.includes(t))
    || (alternatives !== null && alternatives.every(matches => matches(text)));
}

type SearchableComp = Pick<Comp, 'id' | 'name' | 'name_zh' | 'city' | 'country'> & { city_zh?: string };

function searchFields(c: SearchableComp) {
  const id = c.id.toLowerCase();
  const name = c.name.toLowerCase();
  const nameZh = resolveCompName(c.id, c.name, true, { explicitNameZh: c.name_zh });
  const city = (c.city || '').toLowerCase();
  const cityZh = c.city ? localizeCity(c.city, true, c.country) : '';
  const province = c.country.toUpperCase() === 'CN' && c.city ? resolveCnProvince(c.city) : null;
  return { id, name, nameZh, city, cityZh, province };
}

// Rows belong to immutable calendar snapshots. Let replaced snapshots be collected,
// and refresh localized fields when the asynchronous Chinese name map changes.
let fieldCache = new WeakMap<SearchableComp, ReturnType<typeof searchFields>>();
let calendarText = new WeakMap<SearchableComp, string>();
let fieldVersion = -1;
function cachedFields() {
  const version = compNamesVersion();
  if (fieldVersion !== version) {
    fieldVersion = version;
    fieldCache = new WeakMap();
    calendarText = new WeakMap();
  }
  return (comp: SearchableComp) => {
    let fields = fieldCache.get(comp);
    if (!fields) {
      fields = searchFields(comp);
      fieldCache.set(comp, fields);
    }
    return fields;
  };
}

// Only search consumers prepare the full catalog. Yield between slices so a
// first search cannot monopolize the main thread while the user keeps typing.
let searchCatalog: Promise<Comp[]> | undefined;
export function loadCompetitionSearch(): Promise<Comp[]> {
  return searchCatalog ??= loadCompetitionRows().then(async comps => {
    const fields = cachedFields();
    let start = performance.now();
    for (const comp of comps) {
      fields(comp);
      if (performance.now() - start >= 6) {
        await new Promise(resolve => setTimeout(resolve, 0));
        start = performance.now();
      }
    }
    return comps;
  }).catch(error => {
    searchCatalog = undefined;
    throw error;
  });
}

export function competitionMatcher(query: string): (comp: SearchableComp) => boolean {
  const raw = query.trim();
  if (!raw) return () => true;
  const country = countryBySearchName.get(raw.toLowerCase());
  if (country) return comp => normalizeCountry(comp.country) === country;
  const matches = nameMatcher(raw);
  const fields = cachedFields();
  return comp => {
    let text = calendarText.get(comp);
    if (text === undefined) {
      const { nameZh, cityZh } = fields(comp);
      text = [comp.id, comp.name, comp.name_zh, nameZh, comp.city, comp.city_zh, cityZh].join(' ').toLowerCase();
      calendarText.set(comp, text);
    }
    return matches(text);
  };
}

export function competitionCountryOptions(comps: readonly Pick<Comp, 'country'>[]): string[] {
  const counts = new Map<string, number>();
  for (const { country } of comps) {
    if (country) counts.set(country, (counts.get(country) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([iso2]) => iso2);
}

export function searchComps(query: string, comps: Comp[], limit = 20): Comp[] {
  const raw = query.trim();
  const q = raw.toLowerCase();
  if (!q) return [];
  const country = countryBySearchName.get(q);
  if (country) {
    return comps.filter(comp => normalizeCountry(comp.country) === country)
      .sort((a, b) => b.start_date.localeCompare(a.start_date))
      .slice(0, limit);
  }
  const scored: { c: Comp; s: number }[] = [];
  const matches = nameMatcher(raw);
  const fields = cachedFields();
  for (const c of comps) {
    const { id, name, nameZh, city, cityZh, province } = fields(c);
    let s = 0;
    if (id === q) s = 1000;
    else if (id.startsWith(q)) s = Math.max(s, 900);
    else if (name.startsWith(q)) s = Math.max(s, 800);
    else if (id.includes(q)) s = Math.max(s, 700);
    else if (
      matches(name) || nameZh.includes(raw) ||
      city.includes(q) || (cityZh && cityZh.includes(raw)) ||
      province?.en.toLowerCase().includes(q) || province?.zh.includes(raw)
    ) {
      s = 500;
    }
    if (s === 0) continue;
    const dateBoost = c.start_date ? Number(c.start_date.replaceAll('-', '')) / 1e10 : 0;
    scored.push({ c, s: s + dateBoost });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map(x => x.c);
}

export interface CompetitionSuggestionFilters {
  /** Only include competitions that have started on the venue's calendar. */
  hideFuture?: boolean;
  /** An end date of today is allowed. The caller still verifies publication of results. */
  hideNotEnded?: boolean;
  hideCancelled?: boolean;
}

/** Rank first, then take the first 20 eligible matches. On focus keep the supplied shortlist order. */
export function competitionSuggestions(query: string, comps: Comp[], filters: CompetitionSuggestionFilters, now = Date.now()): Comp[] {
  const ranked = query.trim() ? searchComps(query, comps, comps.length) : comps;
  const cutoff = defaultCancelledCutoffIso(now);
  const result: Comp[] = [];
  for (const comp of ranked) {
    if (filters.hideCancelled && isCancelledComp(comp, cutoff)) continue;
    if (filters.hideFuture || filters.hideNotEnded) {
      const today = compLocalDate(now, comp.longitude_degrees, comp.country);
      if (filters.hideFuture && comp.start_date > today) continue;
      if (filters.hideNotEnded && comp.end_date > today) continue;
    }
    result.push(comp);
    if (result.length === 20) break;
  }
  return result;
}
