import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { westBasin } from './space-shanghai-bund-marina-kit';
import { garden } from './space-shanghai-bund-marina-garden';
import { lock } from './space-shanghai-bund-marina-lock';
import { piers } from './space-shanghai-bund-marina-piers';
import { quays } from './space-shanghai-bund-marina-quays';

// Huishan North Bund, west marina. Preserve the original surveyed water,
// bridge graph and neighbouring buildings. The berth inventory and the two
// levels of the operating pavilion are a fixed photographic reconstruction.
export function bundMarina(lots:Lot, material:MaterialFactory, font:Font) {
  const site=westBasin(lots,material,font);
  quays(site);
  piers(site);
  lock(site);
  garden(site);
  return site.complete();
}
