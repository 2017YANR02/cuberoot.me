import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { centerKit } from './space-shanghai-qiantan-center-kit';
import { centerFacade } from './space-shanghai-qiantan-center-facade';
import { centerArrival } from './space-shanghai-qiantan-center-arrival';
import { centerHall } from './space-shanghai-qiantan-center-hall';
import { skyGarden } from './space-shanghai-qiantan-center-garden';

// 25-02 office tower, OSM 1540167631. The adjoining Shangri-La podium
// owns the shared drop-off court and the elliptical light well.
export function qiantanCenter(lots:Lot,material:MaterialFactory,font:Font) {
  const k=centerKit(lots,material,font);
  centerFacade(k);
  centerArrival(k);
  centerHall(k);
  skyGarden(k);
  return k.group();
}
