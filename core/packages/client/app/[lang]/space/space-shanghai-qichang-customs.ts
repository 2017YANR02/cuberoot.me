import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { galleries } from './space-shanghai-qichang-customs-arcades';
import { gardens } from './space-shanghai-qichang-customs-gardens';
import { surveyed } from './space-shanghai-qichang-customs-kit';
import { roof } from './space-shanghai-qichang-customs-roof';
import { walls } from './space-shanghai-qichang-customs-walls';

// Three storeys of verandas, with enclosed offices behind the shutters.
// The three surviving houses south of the service loop are separate lots.
export function qichangCustoms(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=surveyed(lots,material);
  galleries(k);
  walls(k);
  roof(k);
  gardens(k);
  return k.group();
}
