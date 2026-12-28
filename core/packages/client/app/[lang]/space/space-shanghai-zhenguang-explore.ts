import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { eastHall } from './space-shanghai-zhenguang-explore-hall';
import { trueLightRooms } from './space-shanghai-zhenguang-explore-kit';
import { clayShop } from './space-shanghai-zhenguang-explore-shop';

// A single addition to the preserved True Light and Guangxue shell.
// The two ground-floor destinations connect through the public pavement.
export function zhenguangExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const room = trueLightRooms(lots, material);
  clayShop(room);
  eastHall(room, font);
  return room.done();
}
