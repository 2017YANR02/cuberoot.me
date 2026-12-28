import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hotelKit } from './space-bund-peninsula-kit';
import { facades } from './space-bund-peninsula-front';
import { bundFront } from './space-bund-peninsula-bund';
import { hotelTowers, residences } from './space-bund-peninsula-towers';
import { podium } from './space-bund-peninsula-podium';
import { porteCochere } from './space-bund-peninsula-entrance';
import { motorCourt } from './space-bund-peninsula-court';

// No. 32. Keep the six overlapping OSM building parts together. The
// three setback levels follow the municipal Bund conservation plan.
export function peninsulaBund(lots: Lot, material: MaterialFactory, font: Font) {
  const site = hotelKit(lots, material, font);
  const fronts = facades(site);
  bundFront(site, fronts);
  hotelTowers(site, fronts);
  residences(site, fronts);
  podium(site, fronts);
  porteCochere(site, fronts);
  motorCourt(site);
  return site.complete();
}
