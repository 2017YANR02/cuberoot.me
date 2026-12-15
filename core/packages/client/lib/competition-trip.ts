import { CompetitionTripCache, type CompetitionTrip, type FlightLeg, type FlightTimetable, type TripResult, type TripTimes } from '@cuberoot/shared/site-assistant';
import { apiUrl } from '@/lib/api-base';

const trips = new CompetitionTripCache(12);
type TripReply = TripResult | { error: string; message?: string };
const pending = new Map<string, Promise<TripReply>>();

export function tripUrl(id: string, origin: string, lang: string, times?: TripTimes) {
  const query = new URLSearchParams({ origin, lang, ...times, v: '3' });
  if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_CUBEROOT_LOCAL_DB !== '1') {
    query.set('id', id);
    return '/api/local/competition-trip?' + query;
  }
  return apiUrl('/v1/wca/comp/' + encodeURIComponent(id) + '/trip?' + query);
}

export function cachedTrip(url: string) {
  return trips.get(url);
}

export function loadTrip(url: string, id: string, signal: AbortSignal, refresh = false): Promise<TripReply> {
  if (refresh) trips.delete(url);
  const task = pending.get(url);
  if (task) return task;
  const local = url.startsWith('/api/local/competition-trip?');
  return fetch(url + (refresh ? '&refresh=1' : ''), {
    signal, cache: 'no-store',
    ...(local && { credentials: 'omit', headers: { 'X-Trip-Preview': '1' } }),
  }).then(async response => {
    const data = await response.json();
    if (!response.ok || data.trip?.id !== id || !Array.isArray(data.sources)) {
      return { error: data.error ?? 'unavailable', message: data.message };
    }
    const result: TripResult = { trip: data.trip, sources: data.sources };
    if (!signal.aborted) trips.set(url, result);
    return result;
  });
}

// A pointer over Routes can overlap the read with opening the sheet. Never
// send an origin for a page view, or on focus (the menu auto-focuses Routes).
export function warmTrip(id: string, origin: string, lang: string) {
  const url = tripUrl(id, origin, lang);
  if (!origin || pending.size >= 2 || trips.get(url) || pending.has(url)) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16_000);
  const request = loadTrip(url, id, controller.signal);
  pending.set(url, request);
  const done = () => { clearTimeout(timeout); pending.delete(url); };
  void request.then(done, done);
}

type FlightReply = FlightTimetable | { error: string };
const flightRequests = new Map<string, Promise<FlightReply>>();

// Share the default lookup and subsequent selections across remounts
// and timing edits, which do not change the departure date.
export function loadFlights(trip: Pick<CompetitionTrip, 'id' | 'origin'>, lang: string, leg: FlightLeg): Promise<FlightReply> {
  const url = tripUrl(trip.id, trip.origin, lang) + '&flight=' + leg;
  const existing = flightRequests.get(url);
  if (existing) return existing;
  const local = url.startsWith('/api/local/competition-trip?');
  const request = fetch(url, {
    signal: AbortSignal.timeout(43000), cache: 'no-store',
    ...(local && { credentials: 'omit', headers: { 'X-Trip-Preview': '1' } }),
  }).then(async response => {
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.flights)) return { error: data.error ?? 'unavailable' };
    return data as FlightTimetable;
  }).catch(() => ({ error: 'unavailable' }));
  flightRequests.set(url, request);
  void request.finally(() => flightRequests.delete(url));
  return request;
}

const chinaTime = (stamp: string) => Date.parse(stamp.replace(' ', 'T') + ':00+08:00');
export function planFlights(table: FlightTimetable, trip: CompetitionTrip, back: boolean, now: number) {
  const { schedule } = trip;
  const mins = table.transferMinutes;
  const deadline = schedule && mins ? (back
    ? chinaTime(schedule.leaveAt) + (mins + 120) * 60000
    : chinaTime(schedule.arriveBy) - (mins + 30) * 60000) : undefined;
  // Aim for a previous-evening arrival by 21:00, ahead of overnight arrivals.
  const evening = !back && table.date < trip.startDate ? chinaTime(table.date + ' 21:00') : undefined;
  return table.flights.filter(f => chinaTime(f.departure) > now).map(f => {
    const margin = deadline == null ? undefined : (back
      ? chinaTime(f.departure) - deadline : deadline - chinaTime(f.arrival)) / 60000;
    return { ...f, margin };
  }).sort((a,b) => {
    if (evening && (a.margin == null || a.margin >= 30) && (b.margin == null || b.margin >= 30)) {
      const distance = (stamp: string) => {
        const delta = chinaTime(stamp) - evening;
        return delta > 0 ? delta * 3 : -delta;
      };
      return distance(a.arrival) - distance(b.arrival);
    }
    if (a.margin == null || b.margin == null) return a.departure.localeCompare(b.departure);
    // Prefer the nearest feasible flight with a little slack. Keep tight
    // connections and missed deadlines visible, separately marked.
    const rank = (m: number) => m >= 30 ? 0 : m >= 0 ? 1 : 2;
    return rank(a.margin) - rank(b.margin) || Math.abs(a.margin) - Math.abs(b.margin);
  });
}
