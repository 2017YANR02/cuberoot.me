import { execFile } from 'node:child_process';
import { isIP } from 'node:net';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const DEFAULT_DB_PATH = '/var/lib/cuberoot-geoip/dbip-city-lite.mmdb';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 10_000;
const MAX_CONCURRENT_COMMANDS = 2;

export interface IpLocation {
  en: string;
  zh: string;
  precision: 'city' | 'country';
}

interface CacheEntry<T> {
  expiresAt: number;
  value: T | null;
}

const commandWaiters: Array<() => void> = [];
let activeCommands = 0;

async function withCommandSlot<T>(task: () => Promise<T>): Promise<T> {
  if (activeCommands >= MAX_CONCURRENT_COMMANDS) {
    await new Promise<void>(resolve => commandWaiters.push(resolve));
  }
  activeCommands += 1;
  try {
    return await task();
  } finally {
    activeCommands -= 1;
    commandWaiters.shift()?.();
  }
}

function parseMmdbString(stdout: string): string | null {
  const match = stdout.match(/"((?:\\.|[^"\\])*)"\s+<utf8_string>/);
  if (!match) return null;
  try {
    const value = JSON.parse(`"${match[1]}"`);
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, 100) : null;
  } catch {
    return null;
  }
}

async function lookupString(ip: string, path: string[]): Promise<string | null> {
  const executable = process.env.GEOIP_LOOKUP_BIN || 'mmdblookup';
  const database = process.env.GEOIP_CITY_DB_PATH || DEFAULT_DB_PATH;
  try {
    const { stdout } = await withCommandSlot(() => execFileAsync(
      executable,
      ['--file', database, '--ip', ip, ...path],
      { timeout: 2_000, maxBuffer: 4_096, windowsHide: true },
    ));
    return parseMmdbString(stdout);
  } catch {
    return null;
  }
}

function joinPlace(country: string | null, city: string | null): string | null {
  const parts = [country, city].filter((value): value is string => Boolean(value));
  return parts.filter((value, index) => parts.indexOf(value) === index).join(' ') || null;
}

// Keep the city separate so a country-only result can never become a departure city.
export const resolveIpCity = cachedIpLookup(async (ip: string) => {
  const [en, zh] = await Promise.all([
    lookupString(ip, ['city', 'names', 'en']),
    lookupString(ip, ['city', 'names', 'zh-CN']),
  ]);
  return en || zh ? { en, zh } : null;
});

async function lookupIpLocation(ip: string): Promise<IpLocation | null> {
  const [city, countryEn, countryZh] = await Promise.all([
    resolveIpCity(ip),
    lookupString(ip, ['country', 'names', 'en']),
    lookupString(ip, ['country', 'names', 'zh-CN']),
  ]);
  const en = joinPlace(countryEn ?? countryZh, city?.en ?? city?.zh ?? null);
  const zh = joinPlace(countryZh ?? countryEn, city?.zh ?? city?.en ?? null);
  if (!en || !zh) return null;
  return { en, zh, precision: city ? 'city' : 'country' };
}

/** Local MMDB lookup only: visitor IPs are never sent to a third-party API. */
function cachedIpLookup<T>(lookupValue: (ip: string) => Promise<T | null>) {
  const cache = new Map<string, CacheEntry<T>>();
  const pending = new Map<string, Promise<T | null>>();
  return async (ip: string): Promise<T | null> => {
    if (!isIP(ip) || ip === '0.0.0.0' || ip === '::') return null;
    const now = Date.now();
    const cached = cache.get(ip);
    if (cached && cached.expiresAt > now) return cached.value;
    if (cached) cache.delete(ip);

    const existing = pending.get(ip);
    if (existing) return existing;

    const lookup = lookupValue(ip).then(value => {
      if (cache.size >= CACHE_MAX_ENTRIES) {
        const oldest = cache.keys().next().value as string | undefined;
        if (oldest) cache.delete(oldest);
      }
      cache.set(ip, { value, expiresAt: Date.now() + CACHE_TTL_MS });
      return value;
    }).finally(() => {
      pending.delete(ip);
    });
    pending.set(ip, lookup);
    return lookup;
  };
}

export const resolveIpLocation = cachedIpLookup(lookupIpLocation);

export const resolveIpCountry = cachedIpLookup(async (ip: string) => {
  const country = await lookupString(ip, ['country', 'iso_code']);
  return country && /^[A-Z]{2}$/i.test(country) ? country.toLowerCase() : null;
});
