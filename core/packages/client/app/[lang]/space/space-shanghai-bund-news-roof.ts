import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { gardenBeds } from './space-shanghai-bund-news-roof-beds';
import { lookout } from './space-shanghai-bund-news-roof-edges';
import { gardenPlants } from './space-shanghai-bund-news-roof-garden';
import { newsRoofKit, sides } from './space-shanghai-bund-news-roof-kit';

// Xinhua, 6 August 2025, records the rooftop garden. The Fudan University
// visit also records the unobstructed eastward view to the Oriental Pearl.
// The beds, rail and fittings are estimates within the surviving shell.
export function bundNewsRoof(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=newsRoofKit(lots,material);
  lookout(k);
  for(const side of sides) gardenBeds(k,side);
  gardenPlants(k);
  return k.complete();
}
