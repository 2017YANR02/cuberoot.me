import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { arcade } from './space-shanghai-bund-francis-arcade';
import { gallery } from './space-shanghai-bund-francis-choir';
import { crown } from './space-shanghai-bund-francis-crown';
import { entrance } from './space-shanghai-bund-francis-entrance';
import { envelope } from './space-shanghai-bund-francis-envelope';
import { retable, stations } from './space-shanghai-bund-francis-icons';
import { cartouches } from './space-shanghai-bund-francis-inscriptions';
import { francisKit } from './space-shanghai-bund-francis-kit';
import { lighting } from './space-shanghai-bund-francis-lamps';
import { sanctuaryFittings } from './space-shanghai-bund-francis-sanctuary';
import { seating } from './space-shanghai-bund-francis-seating';
import { vaults } from './space-shanghai-bund-francis-vaults';
import type { MaterialFactory } from './space-shanghai-geometry';

// Dongjiadu Catholic Church, 1853. The furnished nave reflects the
// photographed layout in use before conservation work.
export function bundFrancis(lots:Lot, material:MaterialFactory, font:Font) {
  const k=francisKit(lots,material,font);
  envelope(k);
  entrance(k);
  crown(k);
  cartouches(k);
  arcade(k);
  vaults(k);
  gallery(k);
  seating(k);
  retable(k);
  stations(k);
  sanctuaryFittings(k);
  lighting(k);
  return k.complete();
}
