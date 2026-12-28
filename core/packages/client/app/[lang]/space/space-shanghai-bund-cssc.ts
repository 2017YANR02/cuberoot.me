import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { csscCourt } from './space-shanghai-bund-cssc-court';
import { csscKit } from './space-shanghai-bund-cssc-kit';
import { csscLobby } from './space-shanghai-bund-cssc-lobby';
import { csscRooms } from './space-shanghai-bund-cssc-rooms';
import { csscSkin } from './space-shanghai-bund-cssc-skin';

// Laoximen block 673, seen from Zhonghua Road. The three OSM parcels
// share a development, but the eastern block has a different occupier.
// Envelope study: https://www.goldbund.com/Front/list/list_2073_1.html
// Shanghai Zhujian's block 673 entry gives 14 storeys above grade:
// https://www.shzhujian.net/h-col-105.html
// The three headings follow OSM. Wing heights, floor pitches, roof
// plant and the rooms' location within each floor are estimates.
export function bundCssc(lots: Lot, material: MaterialFactory, font: Font) {
  const k = csscKit(lots, material, font);
  csscSkin(k);
  csscCourt(k);
  csscLobby(k);
  csscRooms(k);
  return k.finishSite();
}
