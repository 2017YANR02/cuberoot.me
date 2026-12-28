import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { riverHotel } from './space-shanghai-bund-river-hotel-kit';
import { podium } from './space-shanghai-bund-river-hotel-podium';
import { shaft } from './space-shanghai-bund-river-hotel-shaft';
import { crown } from './space-shanghai-bund-river-hotel-crown';
import { lobby } from './space-shanghai-bund-river-hotel-lobby';
import { guestSuite } from './space-shanghai-bund-river-hotel-suite';
import { daIvo } from './space-shanghai-bund-river-hotel-dining';

// 1 East Jinling Road. The map retains the former Oriental Hotel name.
// Use C.Y. Lee's 76.5 m building height independently of lift numbering.
export function bundRiverHotel(lots: Lot, material: MaterialFactory, font: Font) {
  const hotel=riverHotel(lots,material,font);
  podium(hotel);
  shaft(hotel);
  crown(hotel);
  lobby(hotel);
  guestSuite(hotel);
  daIvo(hotel);
  return hotel.build();
}
