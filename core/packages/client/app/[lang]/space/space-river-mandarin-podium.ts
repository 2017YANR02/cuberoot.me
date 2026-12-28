import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrivalSite } from './space-shanghai-mandarin-entry-frame';
import { arrivalPaving } from './space-shanghai-mandarin-entry-court';
import { entranceDoors } from './space-shanghai-mandarin-entry-doors';
import { arrivalFittings } from './space-shanghai-mandarin-entry-fittings';
import { canopyDetails } from './space-shanghai-mandarin-entry-gallery';
import { waterWall } from './space-shanghai-mandarin-entry-wall';

// Mandarin Oriental Pudong, 111 Pudong South Road. Additional work on the
// existing northSites hotel. The lobby owns the room-side finishes, and
// the base model retains the gallery roof, column grids and its lettering.
// The suspended glass porch, stone drive and entrance wall follow the
// August 2025 photos at jakartapotato.com/2025/08/23/review-mandarin-oriental-pudong-shanghai/.
// Their dimensions and the fittings on the south side are estimates.
export function mandarinEntry(lots: Lot, material: MaterialFactory, font: Font) {
  const site = arrivalSite(lots, material);
  arrivalPaving(site);
  entranceDoors(site);
  canopyDetails(site);
  waterWall(site, font);
  arrivalFittings(site);
  return site.finishGroup();
}
