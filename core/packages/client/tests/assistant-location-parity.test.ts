import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { profileCityLabel, profileRegionLabel, type AccountRegion } from '../lib/account-locations';
import { readOwnerRows } from '../lib/assistant-owner-data';

// The Account Settings picker is the reference. Supply a synthetic owner
// for every region, including legacy spellings. No authenticated requests.
const fixture = vi.hoisted(() => ({
  profile: { countryIso2: '', regionCode: '', cityName: '' },
  regions: [] as AccountRegion[],
}));
vi.mock('../lib/account-api', () => ({ fetchAccountBasicProfile: async () => fixture.profile }));
vi.mock('../lib/account-locations', async original => ({
  ...await original<typeof import('../lib/account-locations')>(),
  fetchAccountRegions: async (country: string) => {
    if (country !== fixture.profile.countryIso2) throw Error('Wrong country');
    return fixture.regions;
  },
}));

it('matches account settings for every selectable city in each region in both languages', async () => {
  const dir = join(process.cwd(), 'public/account-locations');
  const files = readdirSync(dir).filter(name => /^[A-Z]{2}\.json$/.test(name));
  expect(files.length).toBeGreaterThan(0);
  const signal = new AbortController().signal;
  let checked = 0;
  for (const file of files) {
    const countryIso2 = file.slice(0, 2);
    fixture.regions = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    for (const region of fixture.regions) {
      const cases = new Set([...(region.cities.length ? region.cities : ['']), ...Object.keys(region.legacyCityNamesZh ?? {})]);
      for (const cityName of cases) {
        fixture.profile = { countryIso2, cityName, regionCode: region.code };
        for (const t of [(zh:string) => zh, (_:string,en:string) => en]) {
          const result = await readOwnerRows({key:'profile',fields:['regionCode','cityName']}, t, signal, 1);
          const expected = [profileRegionLabel(region,countryIso2,t),
            cityName ? profileCityLabel(region,cityName,countryIso2,t) : t('未填写','Not set')];
          if (result.length !== 2 || result.some((row,i)=>row[1]!==expected[i]))
            throw Error('Location label mismatch in '+file+' '+region.code);
          checked++;
        }
      }
    }
  }
  expect(checked).toBeGreaterThan(0);
}, 30000);
