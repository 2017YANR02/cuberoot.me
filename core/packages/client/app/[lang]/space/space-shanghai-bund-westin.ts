import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hotelAtrium } from './space-shanghai-bund-westin-atrium';
import { northStair } from './space-shanghai-bund-westin-core';
import { hotelCourt } from './space-shanghai-bund-westin-court';
import { crystalGarden } from './space-shanghai-bund-westin-crystal';
import { heavenlies } from './space-shanghai-bund-westin-heavenlies';
import { westinKit } from './space-shanghai-bund-westin-kit';
import { guestStudio } from './space-shanghai-bund-westin-studio';
import { hotelTowers } from './space-shanghai-bund-westin-towers';

export function bundWestin(lots: Lot, material: MaterialFactory, font: Font) {
  const hotel = westinKit(lots, material, font);
  hotelTowers(hotel);
  hotelCourt(hotel);
  hotelAtrium(hotel);
  heavenlies(hotel);
  crystalGarden(hotel);
  northStair(hotel);
  guestStudio(hotel);
  return hotel.group();
}
