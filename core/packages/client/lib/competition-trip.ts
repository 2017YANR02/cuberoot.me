import { CompetitionTripCache, type TripResult, type TripTimes } from '@cuberoot/shared/site-assistant';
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
