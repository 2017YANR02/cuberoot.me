import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hotel } from './space-shanghai-bund-waldorf-kit';
import { arrival } from './space-shanghai-bund-waldorf-street';
import { publicRooms } from './space-shanghai-bund-waldorf-lobby';
import { ovalHall } from './space-shanghai-bund-waldorf-oval';
import { gardenCourt } from './space-shanghai-bund-waldorf-court';
import { upperTower } from './space-shanghai-bund-waldorf-tower';
import { guestRoom } from './space-shanghai-bund-waldorf-room';

export { bundWaldorfOpenings } from './space-shanghai-bund-waldorf-oval';

// Sichuan Middle Road 88. The historic frontage at Bund 2 belongs to
// shanghaiClub. Both slabs stop flush at its west threshold.
export function bundWaldorf(lots:Lot,material:MaterialFactory,font:Font) {
  const site=hotel('Court',lots,material,font);
  arrival(site);
  publicRooms(site);
  ovalHall(site);
  gardenCourt(site);
  return site.group();
}

// A separate camera and walk set for the high room behind the fifth
// opening. This group uses the same origin and consumes no further lots.
export function bundWaldorfTower(lots:Lot,material:MaterialFactory,font:Font) {
  const site=hotel('Tower',lots,material,font);
  upperTower(site);
  guestRoom(site);
  return site.group();
}
