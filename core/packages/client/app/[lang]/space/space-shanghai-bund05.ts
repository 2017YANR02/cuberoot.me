import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { diningKit } from './space-shanghai-bund05-kit';
import { diningRoom } from './space-shanghai-bund05-room';
import { ceiling } from './space-shanghai-bund05-ceiling';
import { banquet } from './space-shanghai-bund05-banquet';
import { salon } from './space-shanghai-bund05-salon';

// Gulf 5, 7/F, 20 Guangdong Road. Interior and paired terrace openings
// follow Ctrip venue 135975472, photo 0106k12000cvczewv9117. The visible
// north window places the room in the corner of the old dining pavilion
// (M Restaurant Group 2019, Function Kit p.4). Rear fittings are inferred.
export function bund05Dining(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=diningKit(lots,material);
  diningRoom(k);
  ceiling(k);
  banquet(k);
  salon(k);
  return k.complete();
}
