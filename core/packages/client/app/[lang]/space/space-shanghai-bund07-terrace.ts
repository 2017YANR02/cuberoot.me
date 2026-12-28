import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { terraceKit } from './space-shanghai-bund07-terrace-kit';
import { terraceFittings } from './space-shanghai-bund07-terrace-fittings';
import { terraceGarden } from './space-shanghai-bund07-terrace-garden';

export function telegraphTerrace(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=terraceKit(lots,material);
  terraceFittings(k);
  terraceGarden(k);
  return k.ready();
}
