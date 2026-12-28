import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { foyerKit } from './space-shanghai-bund-service-interior-kit';
import { paving, portals, lining, ceiling } from './space-shanghai-bund-service-interior-hall';
import { artWall } from './space-shanghai-bund-service-interior-panel';
import { seating } from './space-shanghai-bund-service-interior-seats';
import { courtyard } from './space-shanghai-bund-service-interior-court';
import { garden } from './space-shanghai-bund-service-interior-garden';

// SIG's 2023 furnished hall at 15-1, fitted to the ECADI entrance, closed
// rear doors, court and arcade already in bundService (way 178405874).
export function bundServiceInterior(lots: Lot, material: MaterialFactory, _font: Font) {
  const k = foyerKit(lots,material);
  paving(k);
  portals(k);
  lining(k);
  ceiling(k);
  artWall(k);
  seating(k);
  courtyard(k);
  garden(k);
  return k.complete();
}
