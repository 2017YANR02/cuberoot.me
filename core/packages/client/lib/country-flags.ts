// Ported from packages/client-vite/src/utils/country_flags.ts.
// WCA country_id / country.name → ISO 3166-1 alpha-2 + async-loaded person/comp country maps.

import { apiUrl } from './api-base';
import { statsUrl } from './stats-base';
import { createCompNameEnResolver } from '@cuberoot/shared/comp-localize';
import {
  countryToIso2,
  iso2ToCountryName,
} from '@cuberoot/shared/country-flag';

export { countryToIso2, iso2ToCountryName };

export { searchCountries } from '@cuberoot/shared/country-search';

// ── Async-loaded per-person + per-comp country maps ──

let _personCountries: Record<string, string> | null = null;
let _compCountries: Record<string, string> | null = null;
let _compNamesZh: Record<string, string> | null = null;
let personsPromise: Promise<void> | undefined;
let names: ReturnType<typeof requestCompNames> | undefined;
let countriesPromise: Promise<void> | undefined;
let _flagDataVersion = 0;
let _compNamesVersion = 0;

async function fetchMap(path: string): Promise<Record<string, string>> {
  try {
    const response = await fetch(statsUrl(path));
    if (!response.ok) return {};
    const map = await response.json();
    return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  } catch {
    return {};
  }
}

/** The detail page can request local venue data before the translated name catalogue arrives. */
export function loadCompCountries(): Promise<void> {
  return countriesPromise ??= fetchMap('/stats/comp_countries.json')
    .then(countries => { _compCountries = countries; _flagDataVersion++; });
}

function loadPersons(): Promise<void> {
  return personsPromise ??= fetchMap('/stats/person_countries.json')
    .then(persons => { _personCountries = persons; _flagDataVersion++; });
}

function requestCompNames() {
  const published = fetchMap('/stats/comp_names_zh.json').then(map => {
    _compNamesZh = map;
    _compNamesVersion++;
    _flagDataVersion++;
    return map;
  });
  // A slow supplement must not hide the published names. Even if the API
  // returns first, only add missing translations and keep official names.
  const complete = Promise.all([published, fetchCnCompNamesFallback()]).then(([map, fallback]) => {
    let changed = false;
    for (const [key, value] of Object.entries(fallback)) {
      if (map[key] || !value) continue;
      map[key] = value;
      changed = true;
    }
    if (changed) {
      _compNamesVersion++;
      _flagDataVersion++;
    }
  });
  return { published, complete };
}

export async function loadCompNames(stage: 'published' | 'complete' = 'complete'): Promise<number> {
  names ??= requestCompNames();
  await names[stage];
  return _flagDataVersion;
}

/** Load competition names and host countries. Only personFlagIso2 needs the large person map. */
export async function loadFlagData(opts?: { persons?: boolean }): Promise<number> {
  await Promise.all([loadCompCountries(), loadCompNames(), opts?.persons !== false && loadPersons()]);
  return _flagDataVersion;
}

async function fetchCnCompNamesFallback(): Promise<Record<string, string>> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5_000);
  try {
    const r = await fetch(apiUrl('/v1/cn-comp-names'), { signal: ctrl.signal });
    if (!r.ok) return {};
    const j = (await r.json()) as { names?: Record<string, string> };
    return j.names ?? {};
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
  }
}

export function flagDataVersion(): number { return _flagDataVersion; }
/** Loading person flags does not invalidate the competition search index. */
export function compNamesVersion(): number { return _compNamesVersion; }

export function extractWcaId(url: string): string | null {
  const m = url.match(/\/persons\/([A-Z0-9]+)/);
  return m ? m[1] : null;
}

export function extractCompId(url: string): string | null {
  const m = url.match(/\/competitions\/([^/#?]+)/);
  return m ? m[1] : null;
}

export function personFlagIso2(wcaId: string): string {
  return _personCountries?.[wcaId] ?? '';
}

export function compFlagIso2(compId: string): string {
  const countryId = _compCountries?.[compId] ?? '';
  if (!countryId) return '';
  return countryToIso2(countryId);
}

// 原始 WCA country_id(= comp_countries.json 的值 = wca_competitions.country_id),
// 未经 iso2 归一 —— 按国精确筛选(服务端 c.country_id=? / 客户端相等比较)用它,别用 iso2(多名同 iso2)。
export function compCountryId(compId: string): string {
  return _compCountries?.[compId] ?? '';
}

const MANUAL_COMP_NAMES_ZH: Record<string, string> = {
  'China Championship 2020': '中国锦标赛2020',
};

export function compNameZh(cellName: string): string {
  return MANUAL_COMP_NAMES_ZH[cellName] ?? _compNamesZh?.[cellName] ?? '';
}

// Reverse of comp_names_zh (Chinese official name → WCA canonical English name).
// Recon rows sometimes store a Chinese comp's *Chinese* name in `comp`; on the
// English site we recover the English name from it so it doesn't render Chinese.
// Memoized against _compNamesVersion (the map can grow via the cn-comp-names
// fallback). Accepts official and shortened display names; unknown names stay unchanged.
let _compNamesEnByZh: ((name: string) => string) | null = null;
let _compNamesEnByZhVer = -1;

export function compNameEnFromZh(zhName: string): string {
  if (!zhName || !_compNamesZh) return '';
  if (_compNamesEnByZh === null || _compNamesEnByZhVer !== _compNamesVersion) {
    _compNamesEnByZh = createCompNameEnResolver({ ..._compNamesZh, ...MANUAL_COMP_NAMES_ZH });
    _compNamesEnByZhVer = _compNamesVersion;
  }
  return _compNamesEnByZh(zhName);
}

// All WCA canonical English names whose localized Chinese name CONTAINS `sub`
// (substring, case-insensitive). Powers Chinese-name search over data that only
// stores Latin comp names — caller sends the returned names to the backend.
// Returns [] until flag data has loaded (comp_names_zh empty).
export function compNamesByZhSubstring(sub: string): string[] {
  const s = sub.trim().toLowerCase();
  if (!s) return [];
  const out: string[] = [];
  const scan = (map: Record<string, string> | null) => {
    if (!map) return;
    for (const [en, zh] of Object.entries(map)) {
      if (zh && zh.toLowerCase().includes(s)) out.push(en);
    }
  };
  scan(MANUAL_COMP_NAMES_ZH);
  scan(_compNamesZh);
  return Array.from(new Set(out));
}
