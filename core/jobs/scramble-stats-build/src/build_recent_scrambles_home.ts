// A projection of two published JSON files. No solver, CSV scan or configuration required.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countryToIso2 } from '@cuberoot/shared/country-flag';
import { recentScramblesHome, type DistributionJson, type RecentScramblesJson } from '@cuberoot/shared/recent-scrambles';

const dir = fileURLToPath(new URL('../../../../stats/scramble/', import.meta.url));
const recent = join(dir, 'recent_scrambles.json');
const distribution = join(dir, 'distribution.json');
const target = join(dir, 'recent_scrambles_home.json');

if (!existsSync(recent) || !existsSync(distribution)) {
  if (existsSync(target)) throw new Error('Cannot refresh homepage scrambles without both source snapshots');
  console.log('[recent-scrambles] no complete pair of snapshots yet, skipping homepage');
} else {
  const data: RecentScramblesJson = JSON.parse(readFileSync(recent, 'utf8'));
  const dist: DistributionJson = JSON.parse(readFileSync(distribution, 'utf8'));
  if (!data.rank || !dist.sets?.wca?.variants) throw new Error('Missing WCA rankings or distribution');
  const home = recentScramblesHome(data, dist);
  // Carry the two host flags when possible. The WCA snapshot is published
  // independently, so the client can still look up a missing host country.
  const hosts = join(dir, '..', 'comp_countries.json');
  if (existsSync(hosts)) {
    const countries: Record<string, string> = JSON.parse(readFileSync(hosts, 'utf8'));
    for (const { meta } of home.items) {
      const countryIso2 = countryToIso2(countries[meta.ci] ?? '');
      if (countryIso2) meta.countryIso2 = countryIso2;
    }
  }
  const payload = JSON.stringify(home);
  if (!existsSync(target) || readFileSync(target, 'utf8') !== payload) {
    const temp = target + '.' + process.pid + '.tmp';
    writeFileSync(temp, payload);
    renameSync(temp, target);
  }
  console.log(`[recent-scrambles] homepage ${Buffer.byteLength(payload)} bytes`);
}
