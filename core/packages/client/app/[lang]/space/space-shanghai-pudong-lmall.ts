import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { concourse } from './space-shanghai-pudong-lmall-kit';
import { floors } from './space-shanghai-pudong-lmall-levels';
import { galleries } from './space-shanghai-pudong-lmall-galleries';
import { circulation } from './space-shanghai-pudong-lmall-transit';
import { skin } from './space-shanghai-pudong-lmall-skin';
import { entrances } from './space-shanghai-pudong-lmall-gates';

export function pudongLMall(lots: Lot, material: MaterialFactory, font: Font) {
  const k=concourse(lots,material,font);
  floors(k);
  skin(k);
  entrances(k);
  galleries(k);
  circulation(k);
  return k.assemble();
}
