import { isKnownCompetitionCity } from '@cuberoot/shared/city-localize';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { TRIP_CACHE_MS } from '@cuberoot/shared/site-assistant';
import { parseHTML } from 'linkedom';
import { pinyin } from 'pinyin-pro';
import { assistantDeadline, assistantStage } from './site_assistant_diagnostics.js';
import { limitedText, withAssistantSourceSlot } from './site_assistant_execution.js';
import { publicReadCache } from './site_assistant_public_queries.js';

export interface Train {
  code: string;
  from: string;
  to: string;
  departure: number;
  arrival: number;
  sleeper: boolean;
  fare?: string;
}

const host = 'https://train.qunar.com';
type Snapshot = { trains: Train[]; checkedAt: number };
const pages = new Map<string, ReturnType<typeof publicReadCache<Snapshot>>>();
const stamp = /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::00)?\+08:00$/;
const slug = (s: string) => pinyin(s, { toneType: 'none', separator: '' }).replaceAll('ü', 'v');

// A city-pair page can include other stations, nearby dates and connecting
// itineraries. Only use dated direct rows for the requested competition hub.
function parseTrains(html: string, url: string, date: string, city: string, hub: string, returning: boolean) {
  const { document } = parseHTML(html);
  const trains: Train[] = [];
  if (document.querySelector('link[rel="canonical"]')?.getAttribute('href') !== url) return trains;
  for (const row of document.querySelectorAll('.rail-direct-top')) {
    const code = row.querySelector('.rail-direct-train-code')?.textContent?.trim();
    const [from, to] = [...row.querySelectorAll('.rail-direct-station')].map(n => n.textContent?.trim() ?? '');
    const dep = row.querySelector('time.train-depart-time')?.getAttribute('datetime');
    const arr = row.querySelector('time.train-arrive-time')?.getAttribute('datetime');
    if (!code || !/^[A-Z]?\d{1,5}$/.test(code) || !from || !to || !/^[\p{Script=Han}]{2,16}$/u.test(returning ? to : from)
      || (returning ? from : to) !== hub || !(returning ? to : from).startsWith(city)
      || !dep || !arr || !stamp.test(dep) || !stamp.test(arr) || dep.slice(0,10) !== date) continue;
    const departure = Date.parse(dep), arrival = Date.parse(arr);
    if (!(arrival > departure && arrival - departure < 48 * 3600000)) continue;
    const fare = row.querySelector('.rail-direct-price-side strong')?.textContent?.trim();
    const sleeper = /动卧|硬卧|软卧/.test(row.closest('.rail-direct-inner')?.textContent ?? '');
    trains.push({ code, from, to, departure, arrival, sleeper, fare: fare && /^¥\d{1,4}(\.\d{1,2})?$/.test(fare) ? fare : undefined });
  }
  return trains;
}

// Only public place names and dates go to a fixed host. No question, ID,
// precise user location, search engine or authenticated booking endpoint.
export async function railSnapshot(city: string, hub: string, date: string, returning: boolean, fetcher: typeof fetch, signal: AbortSignal, refresh = false) {
  if (!isKnownCompetitionCity(city) || ![city, hub].every(v => /^[\p{Script=Han}]{2,14}$/u.test(v)) || !isValidIsoDate(date)) return;
  const [a, b] = returning ? [hub, city] : [city, hub];
  const route = slug(a) + '-to-' + slug(b);
  if (!/^[a-z]+-to-[a-z]+$/.test(route)) return;
  const href = host + '/train/tickets/' + route + '/' + date;
  const key = [href, city, hub, returning].join('|');
  let cached = pages.get(key);
  if (!cached || refresh || fetcher !== fetch) {
    cached = publicReadCache<Snapshot>(TRIP_CACHE_MS);
    if (fetcher === fetch) {
      if (pages.size >= 128) pages.delete(pages.keys().next().value!);
      pages.set(key, cached);
    }
  }
  const load = () => withAssistantSourceSlot(host, AbortSignal.timeout(4500), async deadline => {
    const request = () => fetcher(href, { signal: deadline, credentials: 'omit', redirect: 'error', headers: { Accept: 'text/html' } });
    // A dropped socket gets one retry within the original deadline. Never retry an HTTP refusal.
    const res = await request().catch(error => {
      deadline.throwIfAborted();
      if (!(error instanceof TypeError) || (error.cause as NodeJS.ErrnoException)?.code !== 'ECONNRESET') throw error;
      return request();
    });
    if (!res.ok || !res.headers.get('content-type')?.includes('text/html')) {
      await res.body?.cancel();
      // Do not cache transport failures as a successful empty timetable.
      throw new Error('Timetable unavailable');
    }
    const trains = parseTrains(await limitedText(res, 1_500_000), href, date, city, hub, returning);
    return { trains, checkedAt: Date.now() };
  });
  try {
    const snapshot = await assistantStage('data', () => assistantDeadline(() => cached(load), signal));
    return { href, ...snapshot };
  } catch {
    signal.throwIfAborted();
    return;
  }
}
