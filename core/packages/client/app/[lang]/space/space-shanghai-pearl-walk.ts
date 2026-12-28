import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { promenade } from './space-shanghai-pearl-walk-kit';
import { stairDetails } from './space-shanghai-pearl-walk-stairs';
import { liftDetails } from './space-shanghai-pearl-walk-lifts';
import { wayfinding } from './space-shanghai-pearl-walk-directions';
import { railBlooms } from './space-shanghai-pearl-walk-blooms';
import { jointCovers } from './space-shanghai-pearl-walk-joints';

// The civic site owns the pier spans, ramps, lift shafts and thresholds.
// This layer follows the same local stations without consuming any ways.
export function pearlWalk(lots: Lot, material: MaterialFactory, font: Font) {
  const site = promenade(lots,material,font);
  stairDetails(site);
  liftDetails(site);
  wayfinding(site);
  jointCovers(site);
  railBlooms(site);
  site.skin.finish(site.g);
  return site.group();
}
