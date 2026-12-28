import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { cinema } from './space-shanghai-pearl-base-cinema';
import { exhibits } from './space-shanghai-pearl-base-exhibits';
import { balconyShell, viewingHall } from './space-shanghai-pearl-base-gallery';
import { pearlJoints } from './space-shanghai-pearl-base-joints';
import { lowerKit } from './space-shanghai-pearl-base-kit';

// Companion to createOrientalPearl. Only the old opaque 90 m backing
// cylinder is retired. The original shell, cores, gallery slab, gantries,
// lamp bands, portholes and vertical posts remain on the tower itself.
export function pearlLowerShell(lots: Lot, material: MaterialFactory, font: Font) {
  const k = lowerKit(lots,material,font,true);
  pearlJoints(k);
  balconyShell(k);
  return k.group();
}

// https://www.smg.cn/review/201608/0164177.html
// https://weishi.ccwonline.com/wx/magazine/pdf/196.pdf#page=34
// The small equipment, room orientation, door positions and furnishings
// are architectural estimates. No third-party screen content is included.
export function pearlLower(lots: Lot, material: MaterialFactory, font: Font) {
  const k = lowerKit(lots,material,font);
  viewingHall(k);
  exhibits(k);
  cinema(k);
  return k.group();
}
