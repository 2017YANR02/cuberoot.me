import type { CalendarManifest, CalendarMonth } from '@cuberoot/shared/competition-calendar';
import { statsUrl } from './stats-base';

export const COMPETITION_VIEWS = ['calendar', 'card', 'list', 'globe'] as const;
export type CompetitionView = (typeof COMPETITION_VIEWS)[number];

export function competitionCalendarHref({
  month, countries = [], view = 'calendar', query, cuber,
}: {
  month: Date;
  countries?: string[];
  view?: CompetitionView;
  query?: string;
  cuber?: string;
}): string {
  const params = new URLSearchParams({
    year: String(month.getFullYear()),
    month: String(month.getMonth() + 1),
  });
  if (countries.length) params.set('country', countries.join(','));
  if (query) params.set('q', query);
  if (cuber) params.set('cuber', cuber);
  if (view !== 'calendar') params.set('view', view);
  return '/wca/comp?' + params.toString();
}

let manifestPromise: Promise<CalendarManifest> | null = null;
const monthCache = new Map<string, Promise<CalendarMonth>>();
export function loadCalendarManifest(): Promise<CalendarManifest> {
  manifestPromise ??= fetch(statsUrl('/stats/comp_calendar/index.json?v=1'), { cache: 'no-cache' }).then(async response => {
    if (!response.ok) throw new Error('Calendar index unavailable');
    const data = await response.json() as CalendarManifest;
    if (data.version !== 1 || !data.months || !data.countryOptions || !data.yearMonths || !data.firstCountry || !data.firstEvent || !data.maxRounds) throw new Error('Invalid calendar index');
    return data;
  }).finally(() => { manifestPromise = null; });
  return manifestPromise;
}
/** Reuse one validated index across month changes, but revalidate on a new visit. */
export function createCalendarIndexReader() {
  let index: CalendarManifest | undefined;
  return async () => index ??= await loadCalendarManifest();
}

export function loadCalendarMonth(manifest: CalendarManifest, month: string): Promise<CalendarMonth> {
  const hash = manifest.months[month];
  if (!hash) return Promise.resolve({ past: [], upcoming: [], contentHash: '' });
  const key = `${month}:${hash}`;
  let pending = monthCache.get(key);
  if (!pending) {
    pending = fetch(statsUrl(`/stats/comp_calendar/${month}.json?v=${hash}`)).then(async response => {
      if (!response.ok) throw new Error('Calendar month unavailable');
      const data = await response.json() as CalendarMonth;
      if (data.contentHash !== hash || !Array.isArray(data.past) || !Array.isArray(data.upcoming)) throw new Error('Calendar version mismatch');
      return data;
    }).catch(error => { monthCache.delete(key); throw error; });
    monthCache.set(key, pending);
    if (monthCache.size > 12) monthCache.delete(monthCache.keys().next().value!);
  }
  return pending;
}
