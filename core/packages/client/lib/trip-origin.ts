import { fetchAccountRegions, type AccountLocation } from '@/lib/account-locations';
import { apiUrl } from '@/lib/api-base';
import { localizeCity } from '@/lib/city-localize';

// The second level in these regions is a district, not the intercity departure point.
const cityRegions = new Map([
  ['BJ', 'Beijing'], ['SH', 'Shanghai'], ['TJ', 'Tianjin'], ['CQ', 'Chongqing'],
  ['HK', 'Hong Kong'], ['MO', 'Macau'],
]);

function cityName(value: unknown): string {
  if (typeof value !== 'string') return '';
  const name = value.trim().replace(/市$/, '');
  return /^[\p{L}][\p{L}\p{M} .’'·-]{0,63}$/u.test(name) ? name : '';
}

async function savedCity(location: AccountLocation, isZh: boolean, signal: AbortSignal): Promise<string> {
  const country = location.countryIso2?.toUpperCase();
  const region = location.regionCode?.toUpperCase().replace(/^CN-/, '');
  const municipality = country === 'CN' ? cityRegions.get(region ?? '') : undefined;
  if (municipality) return localizeCity(municipality, isZh, country);
  const city = cityName(location.cityName);
  if (!city) return '';
  if (country === 'CN' && region && isZh && !/\p{Script=Han}/u.test(city)) {
    // The same pinyin can name different cities (e.g. Suzhou in Anhui and Jiangsu).
    const regions = await fetchAccountRegions('CN', signal).catch(() => []);
    const area = regions.find(item => item.code === region);
    const label = cityName(area?.cityNamesZh?.[city] ?? area?.legacyCityNamesZh?.[city]);
    if (label) return label;
  }
  return localizeCity(city, isZh, country);
}

export async function tripOrigin(location: AccountLocation | null, isZh: boolean, signal: AbortSignal): Promise<string> {
  try {
    const saved = location && await savedCity(location, isZh, signal);
    if (saved) return saved;
    if (signal.aborted) return '';
    const response = await fetch(apiUrl('/v1/geo/city'), { cache: 'no-store', signal });
    if (!response.ok) return '';
    const { city } = await response.json();
    const en = cityName(city?.en);
    const zh = cityName(city?.zh);
    return isZh ? localizeCity(zh || en, true) : en || zh;
  } catch {
    return '';
  }
}
