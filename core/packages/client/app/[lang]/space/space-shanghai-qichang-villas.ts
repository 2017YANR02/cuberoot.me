import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plots, workshop } from './space-shanghai-qichang-villas-frame';
import { porches } from './space-shanghai-qichang-villas-porches';
import { stairRanges } from './space-shanghai-qichang-villas-stairs';
import { roofs } from './space-shanghai-qichang-villas-roofs';
import { garden } from './space-shanghai-qichang-villas-garden';

export function qichangVillas(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=workshop(lots,material);
  for(const house of plots(k)) {
    porches(k,house);
    stairRanges(k,house);
    roofs(k,house);
  }
  garden(k);
  return k.assemble();
}
