import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hotel, lobbyKit } from './space-shanghai-kempinski-lobby-kit';
import { street, slabs } from './space-shanghai-kempinski-lobby-entry';
import { atrium } from './space-shanghai-kempinski-lobby-hall';
import { reception } from './space-shanghai-kempinski-lobby-reception';
import { lounge } from './space-shanghai-kempinski-lobby-bar';
import { gallery } from './space-shanghai-kempinski-lobby-gallery';
import { court } from './space-shanghai-kempinski-lobby-court';

// Grand Kempinski Hotel Shanghai, ground level of the existing T-shaped
// tower. The front bays and the back stair follow the three door centres
// of the original Gran Meliá plan. See the hotel press kit for finishes.
export function kempinskiLobby(lots: Lot, material: MaterialFactory, _font: Font) {
  const k = lobbyKit(block('Grand Kempinski lobby', hotel.anchor as Point, lots, material));
  street(k);
  slabs(k);
  atrium(k);
  reception(k);
  lounge(k);
  gallery(k);
  court(k);
  return k.done();
}
