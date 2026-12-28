import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { capsuleRoom, tower } from './space-shanghai-pearl-capsule-kit';
import { transfer } from './space-shanghai-pearl-capsule-transfer';
import { exhibits } from './space-shanghai-pearl-capsule-exhibits';
import { observationDeck } from './space-shanghai-pearl-capsule-deck';

export { pearlCapsuleMast } from './space-shanghai-pearl-capsule-shell';

/** Top sphere of the Oriental Pearl Tower. See ECADI's 2023 interior
 * renovation survey at https://www.thepaper.cn/newsDetail_forward_25581534
 * for the lower science gallery, return stair and observation capsule.
 */
export function pearlCapsule(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('Pearl capsule interior',tower,lots,material);
  const room=capsuleRoom(site,font);
  transfer(room);
  exhibits(room);
  observationDeck(room);
  return site.group();
}
