import { countryToIso2 } from '@cuberoot/shared/country-flag';
import { countryName } from '@/lib/country-name';
import type { WbRecord } from './types';

export function webLink(value: string | null): string | undefined {
  if (!value || !/^https?:\/\//i.test(value)) return;
  try {
    const url = new URL(value);
    if (!url.username && !url.password) return url.href;
  } catch { /* Ignore malformed links in scraped records. */ }
}

export function matchesText(s: string, q: string): boolean {
  return s.toLowerCase().includes(q);
}

export function recordMatches(r: WbRecord, q: string): boolean {
  if (matchesText(r.cuber, q) || matchesText(r.country, q) || matchesText(r.format, q)) return true;
  // Team records can list several countries without a single ISO code.
  const countries = r.iso2 ? [r.iso2] : r.country.split(/[,()&]|\band\b|\bPreviously\b/);
  return countries.some(country => {
    const iso = countryToIso2(country);
    return iso && (matchesText(countryName(iso, true), q) || matchesText(countryName(iso, false), q));
  });
}
