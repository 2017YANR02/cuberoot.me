export interface WcaPersonLite {
  id: string;
  name: string;
  country_iso2: string;
}

export const WCA_ID_REGEX = /^\d{4}[A-Z]{4}\d{2}$/;

interface PersonsApiItem {
  person?: {
    wca_id?: string | null;
    id?: string;
    name?: string;
    country_iso2?: string;
    country?: { iso2?: string } | null;
  };
}

const WCA_API_BASE = 'https://www.worldcubeassociation.org/api/v0';
const searchCache = new Map<string, Promise<WcaPersonLite[]>>();
const personCache = new Map<string, Promise<WcaPersonLite | null>>();

function normalizeWcaPerson(person: PersonsApiItem['person']): WcaPersonLite | null {
  if (!person) return null;
  const id = person.wca_id || person.id;
  if (!id || !WCA_ID_REGEX.test(id)) return null;
  return {
    id,
    name: person.name || id,
    country_iso2: person.country_iso2 || person.country?.iso2 || '',
  };
}

export function searchWcaPersons(
  query: string,
  limit = 8,
  fetcher: typeof fetch = fetch,
): Promise<WcaPersonLite[]> {
  const key = query.trim().toLowerCase();
  if (!key) return Promise.resolve([]);
  const cacheable = fetcher === globalThis.fetch;
  const hit = cacheable ? searchCache.get(key) : undefined;
  if (hit) return hit.then((people) => people.slice(0, limit));
  const request = fetcher(`${WCA_API_BASE}/persons?q=${encodeURIComponent(key)}`)
    .then((response) => response.ok ? response.json() : [])
    .then((value: unknown) => {
      if (!Array.isArray(value)) return [];
      return value.flatMap((item: PersonsApiItem) => {
        const person = normalizeWcaPerson(item?.person);
        return person ? [person] : [];
      });
    })
    .catch(() => [] as WcaPersonLite[]);
  if (cacheable) searchCache.set(key, request);
  return request.then((people) => people.slice(0, limit));
}

export function getWcaPerson(
  wcaId: string,
  fetcher: typeof fetch = fetch,
): Promise<WcaPersonLite | null> {
  const id = wcaId.trim().toUpperCase();
  if (!WCA_ID_REGEX.test(id)) return Promise.resolve(null);
  const cacheable = fetcher === globalThis.fetch;
  const hit = cacheable ? personCache.get(id) : undefined;
  if (hit) return hit;
  const request = fetcher(`${WCA_API_BASE}/persons/${encodeURIComponent(id)}`)
    .then((response) => response.ok ? response.json() : null)
    .then((value: unknown) => normalizeWcaPerson((value as { person?: PersonsApiItem['person'] } | null)?.person))
    .catch(() => null);
  if (cacheable) personCache.set(id, request);
  return request;
}

interface UserUpcomingApi {
  upcoming_competitions?: { id: string }[];
}

const upcomingCache = new Map<string, Promise<string[]>>();
const upcomingCachedAt = new Map<string, number>();

export function fetchUserUpcoming(wcaId: string, options: { strict?: boolean; signal?: AbortSignal } = {}): Promise<string[]> {
  const id = wcaId.trim().toUpperCase();
  if (!WCA_ID_REGEX.test(id)) return Promise.resolve([]);
  const hit = !options.signal && Date.now() - (upcomingCachedAt.get(id) ?? 0) < 5 * 60_000 ? upcomingCache.get(id) : undefined;
  if (hit) return options.strict ? hit : hit.catch(() => []);
  const url = `${WCA_API_BASE}/users/${encodeURIComponent(id)}?upcoming_competitions=true`;
  const p = fetch(url, { signal: options.signal })
    .then(r => { if (!r.ok) throw new Error('WCA upcoming unavailable'); return r.json(); })
    .then((j: unknown) => {
      const arr = (j as UserUpcomingApi)?.upcoming_competitions;
      if (!Array.isArray(arr)) throw new Error('WCA upcoming unavailable');
      return arr.map(c => c.id).filter(Boolean);
    })
    .catch((error: unknown) => {
      if (upcomingCache.get(id) === p) { upcomingCache.delete(id); upcomingCachedAt.delete(id); }
      throw error;
    });
  if (!options.signal) {
    upcomingCache.set(id, p);
    upcomingCachedAt.set(id, Date.now());
  }
  return options.strict ? p : p.catch(() => []);
}

interface TopUpcomingData {
  competitions?: Array<{
    id?: string;
    top_cubers?: Array<{ id?: string }>;
  }>;
}

type CnUpcomingRegistrations = Record<string, string[]>;

async function loadStatsJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    // These indexes are regenerated daily. Always revalidate instead of keeping
    // one stale Promise for the lifetime of a long-open browser tab.
    const init = { cache: 'no-cache', ...(signal && { signal }) } as const;
    const response = await fetch(path, init);
    if (!response.ok) throw new Error('registration index unavailable');
    return await response.json() as T;
}

/** Static indexes can resolve the installed competition tab without a WCA round trip. */
export async function loadIndexedPersonRegistrations(
  wcaId: string, statsUrl: (path: string) => string, signal?: AbortSignal,
): Promise<{ ids: string[]; incomplete: boolean }> {
  const id = wcaId.trim().toUpperCase();
  if (!WCA_ID_REGEX.test(id)) return { ids: [], incomplete: false };

  const [top, cn] = await Promise.allSettled([
    loadStatsJson<TopUpcomingData>(statsUrl('/stats/upcoming_comps.json'), signal),
    loadStatsJson<CnUpcomingRegistrations>(statsUrl('/stats/cn_upcoming_registrations.json'), signal),
  ]);
  const topData = top.status === 'fulfilled' ? top.value : {};
  const cnRegistrations = cn.status === 'fulfilled' ? cn.value : {};
  const competitionIds = new Set<string>();

  for (const competition of topData.competitions ?? []) {
    if (competition.id && competition.top_cubers?.some((person) => person.id === id)) {
      competitionIds.add(competition.id);
    }
  }
  for (const [competitionId, personIds] of Object.entries(cnRegistrations)) {
    if (personIds.includes(id)) competitionIds.add(competitionId);
  }

  return { ids: [...competitionIds], incomplete: [top, cn].some((r) => r.status === 'rejected') };
}

/** 保留可用来源，同时把来源失败与“确实没有报名”区分开。 */
export async function loadPersonRegistrations(
  wcaId: string, statsUrl: (path: string) => string, signal?: AbortSignal,
): Promise<{ ids: string[]; incomplete: boolean }> {
  const [index, api] = await Promise.all([
    loadIndexedPersonRegistrations(wcaId, statsUrl, signal),
    fetchUserUpcoming(wcaId, { strict: true, signal }).catch(() => null),
  ]);
  return { ids: [...new Set([...(api ?? []), ...index.ids])], incomplete: index.incomplete || !api };
}
