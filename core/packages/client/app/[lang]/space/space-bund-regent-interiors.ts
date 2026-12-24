import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestFixtures } from './space-bund-regent-interiors-guest';
import { salon } from './space-bund-regent-interiors-salon';
import { penthouse } from './space-bund-regent-interiors-suite';
import { harmonia } from './space-bund-regent-interiors-harmonia';
import { hotelLobby } from './space-bund-regent-interiors-lobby';
import { riverRooms } from './space-bund-regent-interiors-rooms';

export function regentInteriors(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('Regent interior', [-1119.5, 850], lots, material);
  const k = studio(site), f = furniture(k), guest = guestFixtures(k, f);
  riverRooms(k, f, guest);
  const seats = salon(k, f);
  penthouse(k, f, guest, seats);
  hotelLobby(k, f, seats);
  harmonia(k, f, seats);
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
