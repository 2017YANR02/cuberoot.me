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
  return response.json();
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
