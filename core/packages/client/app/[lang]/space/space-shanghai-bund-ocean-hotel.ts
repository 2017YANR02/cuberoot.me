import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { oceanStudio } from './space-shanghai-bund-ocean-hotel-kit';
import { tower } from './space-shanghai-bund-ocean-hotel-tower';
import { arrival } from './space-shanghai-bund-ocean-hotel-arrival';
import { lobby } from './space-shanghai-bund-ocean-hotel-lobby';
import { room } from './space-shanghai-bund-ocean-hotel-room';
import { rotunda } from './space-shanghai-bund-ocean-hotel-rotunda';

// Shanghai Ocean Hotel, 1171 East Daming Road. Way 310766269 has a
// 12 m fallback. The Y-shaped sections follow the published hotel plans
// in Time + Architecture 2025/4, figs 3 and 7. The public restaurant is
// numbered 27F independently of the technical floors above the rooms.
export function bundOceanHotel(lots: Lot, material: MaterialFactory, font: Font) {
  const hotel=oceanStudio(lots,material,font);
  tower(hotel);
  arrival(hotel);
  lobby(hotel);
  room(hotel);
  rotunda(hotel);
  return hotel.complete();
}
