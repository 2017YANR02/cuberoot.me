import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { waterhouseKit } from './space-shanghai-bund-waterhouse-kit';
import { historicFacade } from './space-shanghai-bund-waterhouse-facade';
import { decks, openCourt } from './space-shanghai-bund-waterhouse-court';
import { hotelLobby } from './space-shanghai-bund-waterhouse-lobby';
import { restaurant } from './space-shanghai-bund-waterhouse-dining';
import { riverRooms } from './space-shanghai-bund-waterhouse-rooms';
import { roofBar } from './space-shanghai-bund-waterhouse-roof';
import { maojiayuanLane } from './space-shanghai-bund-waterhouse-lane';

// Neri&Hu's 2010 scheme. Heights are proportional readings from the sections.
// The 2020 boiler-house intervention belongs to the garden on the west side.
export function bundWaterhouse(lots: Lot, material: MaterialFactory, font: Font) {
  const k=waterhouseKit(lots,material,font);
  decks(k);
  historicFacade(k);
  openCourt(k);
  hotelLobby(k);
  restaurant(k);
  riverRooms(k);
  roofBar(k);
  maojiayuanLane(k);
  return k.finishHotel();
}
