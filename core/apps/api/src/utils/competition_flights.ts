import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import type { CompetitionTrip, FlightLeg, FlightTimetable, TripFlight } from '@cuberoot/shared/site-assistant';
import { z } from 'zod';
import { limitedText } from './site_assistant_execution.js';

// City search codes for Ctrip can differ from airport IATA codes.
// Keep the airport explicit when the organizer supplies a transfer time.
const airports: Record<string, string> = {
  上海: 'SHA,PVG', 北京: 'PEK,PKX', 成都: 'CTU,TFU', 广州: 'CAN', 深圳: 'SZX', 杭州: 'HGH',
  南京: 'NKG', 武汉: 'WUH', 重庆: 'CKG', 天津: 'TSN', 西安: 'XIY', 长沙: 'CSX', 郑州: 'CGO',
  青岛: 'TAO', 厦门: 'XMN', 福州: 'FOC', 济南: 'TNA', 合肥: 'HFE', 昆明: 'KMG', 大连: 'DLC',
  沈阳: 'SHE', 哈尔滨: 'HRB', 长春: 'CGQ', 宁波: 'NGB', 温州: 'WNZ', 无锡: 'WUX', 常州: 'CZX',
  南昌: 'KHN', 南宁: 'NNG', 贵阳: 'KWE', 太原: 'TYN', 兰州: 'LHW', 银川: 'INC', 西宁: 'XNN',
  海口: 'HAK', 三亚: 'SYX', 珠海: 'ZUH', 揭阳: 'SWA', 汕头: 'SWA', 潮州: 'SWA', 泉州: 'JJN',
  烟台: 'YNT', 威海: 'WEH', 徐州: 'XUZ', 南通: 'NTG', 义乌: 'YIW', 芜湖: 'WHA', 石家庄: 'SJW',
  呼和浩特: 'HET', 乌鲁木齐: 'URC', 拉萨: 'LXA', 桂林: 'KWL', 绵阳: 'MIG', 湛江: 'ZHA',
  洛阳: 'LYA', 扬州: 'YTY', 泰州: 'YTY', 赣州: 'KOW', 宜昌: 'YIH', 襄阳: 'XFN', 台州: 'HYN',
};
const terminals: Record<string, string> = {
  虹桥: 'SHA', 浦东: 'PVG', 首都: 'PEK', 大兴: 'PKX', 天府: 'TFU', 双流: 'CTU',
  宝安: 'SZX', 白云: 'CAN', 萧山: 'HGH', 咸阳: 'XIY', 硕放: 'WUX', 潮汕: 'SWA',
  晋江: 'JJN', 禄口: 'NKG', 天河: 'WUH', 新郑: 'CGO', 长乐: 'FOC', 江北: 'CKG',
};
function guideCode(name: string) {
  const base = name.replace(/(?:国际)?机场$/, '');
  const terminal = Object.keys(terminals).find(s => base.endsWith(s));
  if (terminal) return terminals[terminal];
  const city = Object.keys(airports).find(s => base.startsWith(s));
  if (city && !airports[city].includes(',')) return airports[city];
}

const point = z.object({ name: z.string().max(80).optional(), id: z.string(), time: z.string().regex(/^\d{4}-\d\d-\d\d (?:[01]\d|2[0-3]):[0-5]\d$/) });
const segment = z.object({
  departure_airport: point, arrival_airport: point, flight_number: z.string(), airline: z.string().min(1).max(80),
  extensions: z.array(z.string()).optional(),
});
const responseSchema = z.object({
  search_metadata: z.object({ status: z.literal('Success') }),
  best_flights: z.array(z.unknown()).optional(), other_flights: z.array(z.unknown()).optional(),
  error: z.string().optional(),
});
const routeSchema = z.object({ flights: z.tuple([segment]), layovers: z.array(z.unknown()).max(0).optional() });
const millis = (stamp: string) => Date.parse(stamp.replace(' ', 'T') + ':00+08:00');

export function parseFlights(raw: unknown, from: string, to: string, date: string): TripFlight[] {
  const data = responseSchema.parse(raw);
  if (data.error || (!data.best_flights && !data.other_flights)) throw new Error('No timetable');
  const rows = [...data.best_flights ?? [], ...data.other_flights ?? []];
  const airportLabel = ({ id, name }: z.infer<typeof point>) => name ? name + ' ' + id : id;
  const result = new Map<string, TripFlight>();
  for (const row of rows) {
    const parsed = routeSchema.safeParse(row);
    if (!parsed.success) continue;
    const [f] = parsed.data.flights;
    const { id: a, time: departure } = f.departure_airport;
    const { id: b, time: arrival } = f.arrival_airport;
    const code = f.flight_number.replace(/\s/g, '');
    const durationMinutes = (millis(arrival) - millis(departure)) / 60000;
    if (!from.split(',').includes(a) || !to.split(',').includes(b) || departure.slice(0,10) !== date ||
        !isValidIsoDate(arrival.slice(0,10)) || !(durationMinutes > 0 && durationMinutes < 1440) ||
        !/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(code) || f.extensions?.some(e => /经停|中转|\b[1-9] stops?\b/i.test(e))) continue;
    // Multiple marketing codes may identify the same departure. Only project timetable fields.
    const key = [a, b, departure, arrival].join('|');
    if (!result.has(key)) result.set(key, { code, airline: f.airline, from: airportLabel(f.departure_airport), to: airportLabel(f.arrival_airport), departure, arrival, durationMinutes });
  }
  if (rows.length && !result.size) throw new Error('Unverified timetable');
  return [...result.values()].sort((a,b) => a.departure.localeCompare(b.departure));
}

const cache = new Map<string, Promise<Pick<FlightTimetable, 'checkedAt' | 'flights'>>>();
const hour = 3600000;
let starts: number[] = [];
async function load(from: string, to: string, date: string, apiKey: string) {
  const checkedAt = Date.now();
  starts = starts.filter(t => checkedAt - t < 24 * hour);
  if (starts.length >= 8) throw new Error('Daily limit');
  starts.push(checkedAt);
  const params = new URLSearchParams({ engine: 'google_flights', departure_id: from, arrival_id: to,
    outbound_date: date, gl: 'cn', hl: 'zh-cn', type: '2', stops: '1', deep_search: 'true', api_key: apiKey });
  const response = await fetch('https://serpapi.com/search.json?' + params, {
    redirect: 'error', signal: AbortSignal.timeout(25000), credentials: 'omit',
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error('Flight source unavailable');
  }
  return { checkedAt, flights: parseFlights(JSON.parse(await limitedText(response, 2_000_000)), from, to, date) };
}

export async function competitionFlights(trip: CompetitionTrip, leg: FlightLeg): Promise<FlightTimetable | { error: string }> {
  const origin = airports[trip.origin];
  const verified = trip.airport && guideCode(trip.airport.name);
  const destination = verified || airports[trip.destination];
  if (!origin || !destination || origin.split(',').some(a => destination.split(',').includes(a))) return { error: 'unsupported_airport' };
  const back = leg === 'return';
  const date = back ? trip.endDate : leg === 'same' ? trip.startDate
    : new Date(Date.parse(trip.startDate) - 86400000).toISOString().slice(0,10);
  if (date < new Date(Date.now() + 8 * hour).toISOString().slice(0,10)) return { error: 'past_date' };
  const [from, to] = back ? [destination, origin] : [origin, destination];
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) return { error: 'flights_unavailable' };
  const key = [from,to,date].join('|');
  let request = cache.get(key);
  if (!request) {
    request = load(from, to, date, apiKey);
    cache.set(key, request);
    const expire = () => { if (cache.get(key) === request) cache.delete(key); };
    setTimeout(expire, 6 * hour).unref();
    void request.catch(expire);
  }
  const city = (codes: string) => {
    const code = codes.slice(0,3);
    return ({ PEK: 'bjs', PKX: 'bjs', PVG: 'sha', TFU: 'ctu' } as Record<string,string>)[code] ?? code.toLowerCase();
  };
  const bookingUrl = 'https://flights.ctrip.com/online/list/oneway-' + city(from) + '-' + city(to) + '?depdate=' + date;
  return { ...await request, date, bookingUrl, transferMinutes: verified ? trip.airport?.mins : undefined };
}
