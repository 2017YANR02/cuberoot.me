import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bfcSite } from './space-shanghai-bund-bfc-kit';
import { southTowers } from './space-shanghai-bund-bfc-towers';
import { southMall } from './space-shanghai-bund-bfc-mall';
import { northHouses } from './space-shanghai-bund-bfc-north';
import { northGrounds, southGrounds } from './space-shanghai-bund-bfc-grounds';

export { bundBfcCourt } from './space-shanghai-bund-bfc-court';

// The two plots share their construction grid and palette. Each is a
// self-contained group; neither includes the hotel or the Fosun Foundation.
export function bundBfc(lots: Lot, material: MaterialFactory, font: Font) {
  const site = bfcSite(lots, material, font);
  southGrounds(site);
  southTowers(site);
  southMall(site);
  return site.build();
}

export function bundBfcNorth(lots: Lot, material: MaterialFactory, font: Font) {
  const site = bfcSite(lots, material, font, true);
  northGrounds(site);
  northHouses(site);
  return site.build();
}
