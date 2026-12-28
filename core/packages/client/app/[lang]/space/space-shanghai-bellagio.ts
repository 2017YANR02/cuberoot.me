import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hotel } from './space-shanghai-bellagio-kit';
import { mansion, court } from './space-shanghai-bellagio-court';
import { lantern } from './space-shanghai-bellagio-lantern';
import { terrace } from './space-shanghai-bellagio-lago';
import { stair } from './space-shanghai-bellagio-stair';
import { lobby } from './space-shanghai-bellagio-lobby';
import { atrium } from './space-shanghai-bellagio-atrium';
import { riverRoom } from './space-shanghai-bellagio-room';
import { envelope } from './space-shanghai-bellagio-envelope';

// WATG's ten-storey hotel at 188 North Suzhou Road, including the retained
// Shanghai General Hospital wing. The published plans do not dimension the
// interior: storey heights and room placements are photographic estimates.
export function bellagioBund(lots: Lot, material: MaterialFactory, font: Font) {
  const site=hotel(lots,material);
  envelope(site,font);
  mansion(site);
  court(site,font);
  lantern(site);
  terrace(site,font);
  stair(site);
  lobby(site);
  atrium(site);
  riverRoom(site);
  return site.build();
}
