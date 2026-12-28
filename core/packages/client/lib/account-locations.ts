import { localizeCity } from './city-localize';
import type { AccountBasicProfile } from '@cuberoot/shared/account';

export type AccountLocation = Pick<AccountBasicProfile, 'countryIso2' | 'regionCode' | 'cityName'>;
export type AccountRegion = {
  code: string;
  name: string;
  nameZh?: string;
  cities: string[];
  cityNamesZh?: Record<string, string>;
  legacyCityNamesZh?: Record<string, string>;
};

export const ACCOUNT_LOCATION_CHANGED = 'cuberoot:account-location-changed';

export async function fetchAccountRegions(countryIso2: string, signal?: AbortSignal): Promise<AccountRegion[]> {
  const response = await fetch(`/account-locations/${countryIso2}.json?v=6`, { cache: 'force-cache', signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  // A missing static file can return a successful JSON fallback. Keep a bad
  // catalog in the location field's error state, away from the account editor.
  const regions: unknown = await response.json();
  if (!Array.isArray(regions) || !regions.every(isAccountRegion)) throw new Error('Invalid account regions');
  return regions;
}

function isAccountRegion(value: unknown): value is AccountRegion {
  if (!value || typeof value !== 'object') return false;
  const region = value as Partial<AccountRegion>;
  return typeof region.code === 'string' && typeof region.name === 'string'
    && (region.nameZh === undefined || typeof region.nameZh === 'string')
    && Array.isArray(region.cities) && region.cities.every(city => typeof city === 'string')
    && [region.cityNamesZh, region.legacyCityNamesZh].every(labels => labels === undefined
      || (labels !== null && typeof labels === 'object' && !Array.isArray(labels)
        && Object.values(labels).every(label => typeof label === 'string')));
}

type Translate=(zh:string,en:string)=>string;
export function profileRegionLabel(region:AccountRegion,country:string|null,t:Translate) {
  return t(region.nameZh ?? localizeCity(region.name,true,country),region.name);
}
export function profileCityLabel(region:AccountRegion|undefined,city:string,country:string|null,t:Translate,loaded=true) {
  const label=t(region?.cityNamesZh?.[city] ?? region?.legacyCityNamesZh?.[city] ?? localizeCity(city,true,country),localizeCity(city,false,country));
  return loaded && region && !region.cities.includes(city)
    ? t(`${label}（已保存的旧资料）`, `${label} (previously saved)`)
    : label;
}
