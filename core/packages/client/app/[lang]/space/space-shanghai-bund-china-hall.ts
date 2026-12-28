import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { workshop } from './space-shanghai-bund-china-hall-kit';
import { entrance } from './space-shanghai-bund-china-hall-entry';
import { architecture } from './space-shanghai-bund-china-hall-architecture';
import { colonnade } from './space-shanghai-bund-china-hall-bronze';
import { publicFittings, officeGallery, consultation } from './space-shanghai-bund-china-hall-furnishings';
import { reception } from './space-shanghai-bund-china-hall-desk';

// No. 23, The Bund. Keep the original gate leaves, stone treads, steel
// window frames and exterior in bankChina. The public rooms begin behind
// its recessed wicket. Nominal hall size 1,300 m², 10 m to the vault crown.
export function bundChinaHall(lots:Lot,material:MaterialFactory,font:Font) {
  const hall=workshop(lots,material,font);
  entrance(hall);
  architecture(hall);
  colonnade(hall);
  reception(hall);
  publicFittings(hall);
  consultation(hall);
  officeGallery(hall);
  return hall.complete();
}
