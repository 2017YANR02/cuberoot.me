import { localizeCompName } from '../comp_localize';
import { mergeCompetitionIndexes } from '../competition_index';
import { countryToIso2 } from '../country_flag';
import { toWcaEventId } from '../wca_events';
import type { TimerWcaCompetition } from './wca-source-config';
import type { TimerHttpFetch } from './http';

/** Existing competition catalog with host-supplied transport and asset URLs. */
export function createTimerWcaCompetitionCatalog({ statsUrl, fetcher }: { statsUrl(path: string): string; fetcher: TimerHttpFetch }) {
  interface RawCompetition {
    id: string;
    name: string;
    city?: unknown;
    country: string;
    start_date: string;
    end_date?: unknown;
    events?: unknown;
  }


  function isRawCompetition(value: unknown): value is RawCompetition {
    if (!value || typeof value !== 'object') return false;
    const row = value as RawCompetition;
    return typeof row.id === 'string' && row.id.length > 0
      && typeof row.name === 'string' && row.name.length > 0
      && typeof row.country === 'string'
      && typeof row.start_date === 'string';
  }

  let rawCompetitionsPromise: Promise<Map<string, RawCompetition>> | null = null;
  const names = stringMap('/stats/comp_names_zh.json');
  const countries = stringMap('/stats/comp_countries.json');

  // Each optional map is independent. Share in-flight requests across players
  // and retry a failed asset on the next source instead of caching the failure.
  function stringMap(path: string) {
    let data: Record<string, unknown> = {};
    let pending: Promise<void> | undefined;
    return {
      get(key: string) {
        const value = data[key];
        return typeof value === 'string' ? value : undefined;
      },
      load() {
        return pending ??= fetcher(statsUrl(path)).then(async response => {
          if (!response.ok) throw new Error('Competition data unavailable');
          const payload: unknown = await response.json();
          if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            throw new Error('Invalid competition data');
          }
          data = payload as Record<string, unknown>;
        }).catch(() => { pending = undefined; });
      },
    };
  }

  function displayName(
    competitionId: string,
    canonicalName: string,
    language: 'en' | 'zh',
  ): string {
    return localizeCompName(competitionId, canonicalName, language === 'zh', {
      explicitNameZh: names.get(canonicalName),
    });
  }

  function parseCompetition(
    value: RawCompetition,
    language: 'en' | 'zh',
    localizeCity: (city: string, isZh: boolean, iso2?: string | null) => string,
  ): TimerWcaCompetition | null {
    if (typeof value.id !== 'string' || !value.id
      || typeof value.name !== 'string' || !value.name
      || typeof value.country !== 'string'
      || typeof value.start_date !== 'string') return null;
    const nameZh = names.get(value.name);
    const country = countryToIso2(value.country).toUpperCase();
    const city = typeof value.city === 'string' ? value.city : undefined;
    const isZh = language === 'zh';
    return {
      id: value.id,
      name: value.name,
      displayName: localizeCompName(value.id, value.name, isZh, {
        date: value.start_date,
        explicitNameZh: nameZh,
      }),
      selectedDisplayName: localizeCompName(value.id, value.name, isZh, {
        explicitNameZh: nameZh,
      }),
      city,
      displayCity: city ? localizeCity(city, isZh, country) : undefined,
      country,
      startDate: value.start_date,
      endDate: typeof value.end_date === 'string' ? value.end_date : value.start_date,
      ...(Array.isArray(value.events) ? { eventIds: value.events
        .filter((value): value is string => typeof value === 'string').map(toWcaEventId) } : {}),
      searchAliases: nameZh ? [nameZh] : undefined,
    };
  }

  async function loadRawCompetitions(): Promise<Map<string, RawCompetition>> {
    if (!rawCompetitionsPromise) {
      const loadCompetitionList = async (url: string): Promise<{
        ok: boolean;
        rows: RawCompetition[];
      }> => {
        try {
          const response = await fetcher(url);
          if (!response.ok) return { ok: false, rows: [] };
          const payload: unknown = await response.json();
          if (!Array.isArray(payload) || !payload.every(isRawCompetition)) {
            return { ok: false, rows: [] };
          }
          return { ok: true, rows: payload };
        } catch {
          return { ok: false, rows: [] };
        }
      };
      rawCompetitionsPromise = Promise.all([
        loadCompetitionList(statsUrl('/stats/all_past_comps.json')),
        loadCompetitionList(statsUrl('/stats/all_upcoming_comps.json')),
      ]).then(([past, upcoming]) => {
        if (!past.ok || !upcoming.ok) throw new Error('competition indexes unavailable');
        const merged = mergeCompetitionIndexes(past.rows, upcoming.rows, {
          past: 'all_past_comps.json',
          upcoming: 'all_upcoming_comps.json',
        });
        return new Map(merged.map(row => [row.id, row]));
      }).catch((error) => {
        rawCompetitionsPromise = null;
        throw error;
      });
    }
    return rawCompetitionsPromise;
  }

  /** One displayed scramble already has its official name. Only the picker
   * needs to format dates, cities, event filters and aliases for every row. */
  async function loadSource(id: string, canonicalName: string, language: 'en' | 'zh') {
    const translations = language === 'zh' ? names.load() : undefined;
    // Older saved rows can have only the id. Preserve the full-name fallback
    // for those rows, and reuse a catalog already loaded by the picker.
    const catalog = rawCompetitionsPromise ?? (!canonicalName || canonicalName === id ? loadRawCompetitions() : null);
    const row = await catalog?.then(index => index.get(id)).catch(() => undefined);
    if (!row) await countries.load();
    await translations;
    const country = row?.country ?? countries.get(id);
    return {
      id,
      country: country ? countryToIso2(country).toUpperCase() : undefined,
      selectedDisplayName: displayName(id, row?.name ?? canonicalName, language),
    };
  }

  async function load(language: 'en' | 'zh'): Promise<readonly TimerWcaCompetition[]> {
    const [competitions, , { localizeCity }] = await Promise.all([
      loadRawCompetitions(),
      names.load(),
      import('../city_localize'),
    ]);
    const localized: TimerWcaCompetition[] = [];
    for (const raw of competitions.values()) {
      const competition = parseCompetition(raw, language, localizeCity);
      if (competition) localized.push(competition);
    }
    return localized;
  }

  return { load, displayName, loadSource, loadNames: names.load };
}
