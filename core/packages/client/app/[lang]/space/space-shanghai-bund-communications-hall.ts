import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallKit } from './space-shanghai-bund-communications-hall-kit';
import { floors } from './space-shanghai-bund-communications-hall-floor';
import { foyerCeiling, nave } from './space-shanghai-bund-communications-hall-ceiling';
import { stair } from './space-shanghai-bund-communications-hall-stair';
import { walls } from './space-shanghai-bund-communications-hall-walls';
import { palms } from './space-shanghai-bund-communications-hall-palms';

// No. 14, the former Bank of Communications on the Bund. Extend the
// street group's actual twin stair, keeping both the street entrance and
// the display under the landing. Hall alignment follows the south wing
// past the light well. Internal bays are fitted estimates from the 2022
// restoration photographs and the 2024 Labour Daily account.
export function bundCommunicationsHall(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=hallKit(lots,material);
  floors(k);
  stair(k);
  walls(k);
  nave(k);
  foyerCeiling(k);
  palms(k);
  return k.done();
}
