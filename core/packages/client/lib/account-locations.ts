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
