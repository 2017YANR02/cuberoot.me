import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { palaceKit } from './space-bund-palace-kit';
import { serviceWalls, upperStoreys } from './space-bund-palace-elevations';
import { storefronts } from './space-bund-palace-shops';
import { roof } from './space-bund-palace-roof';
import { terrace } from './space-bund-palace-terrace';

// Bund 19, the former Palace Hotel, now the Swatch Art Peace Hotel.
// Nanjing Road has the main entrance. The separate Bund portal retains
// the historic triangular pediment and is now part of the Omega boutique.
// https://www.swatch-art-peace-hotel.com/en/building
// https://commons.wikimedia.org/wiki/File:Peace_Hotel_-_The_Swatch_Art_Peace_Hotel_20251127.jpg
// https://commons.wikimedia.org/wiki/File:Shanghai_Palace_Hotel_20250501.jpg
export function palaceHotel(lots: Lot, material: MaterialFactory, font: Font) {
  const k=palaceKit(lots,material,font);
  upperStoreys(k);
  serviceWalls(k);
  storefronts(k);
  roof(k);
  terrace(k);
  return k.complete();
}
