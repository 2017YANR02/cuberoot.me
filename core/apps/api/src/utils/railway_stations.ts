import initial from '../generated/railway-stations.json' with { type: 'json' };
import { limitedText } from './site_assistant_execution.js';

const stationList = 'https://kyfw.12306.cn/otn/resources/js/framework/station_name.js';
const hour = 3_600_000;
let codes: Readonly<Record<string, string>> = initial;
let nextCheck = 0;

export function stationCode(name: string): string | undefined {
  return Object.hasOwn(codes, name) ? codes[name] : undefined;
}

// Parse only names and telecodes. Never execute scripts from the source.
export function parseStations(source: string) {
  const stations = new Map<string, string>();
  for (const row of source.split('@').slice(1)) {
    const [, name, code] = row.split('|');
    if (!name || !/^\p{Script=Han}+$/u.test(name) || !/^[A-Z]{3}$/.test(code) || stations.has(name)) {
      throw new Error('Unexpected 12306 station record');
    }
    stations.set(name, code);
  }
  if (stations.size < 3000 || stations.get('上海虹桥') !== 'AOH' || stations.get('北京') !== 'BJP') {
    throw new Error('Incomplete 12306 station table');
  }
  return Object.fromEntries([...stations].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

// A process checks the same public static file at most daily on demand.
// Set the retry window before yielding so concurrent trips share one update.
export async function refreshStations(fetcher: typeof fetch) {
  if (Date.now() < nextCheck) return;
  nextCheck = Date.now() + hour;
  try {
    const response = await fetcher(stationList, {
      signal: AbortSignal.timeout(4000), credentials: 'omit', redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      return;
    }
    const updated = parseStations(await limitedText(response, 512_000));
    if (Object.keys(updated).length < Object.keys(codes).length * 0.98) return;
    codes = updated;
    nextCheck = Date.now() + 24 * hour;
  } catch {
    // Keep the last validated copy and retry on a later request.
  }
}
