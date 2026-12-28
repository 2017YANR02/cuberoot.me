import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { startKit } from './space-shanghai-expo-star-kit';
import { startEnvelope } from './space-shanghai-expo-star-envelope';
import { startInterior } from './space-shanghai-expo-star-interior';
import { startGallery } from './space-shanghai-expo-star-gallery';
import { startPlatforms } from './space-shanghai-expo-star-platforms';

// No. 111 Ruining Road, former Nanpu rail warehouse.
// AJN site plan, floor plans, elevations and sections, Moment Studio photos.
// https://www.gooood.cn/start-museum-shanghai-by-ateliers-jean-nouvel.htm
// https://www.jeannouvel.com/en/projects/shanghai-star-art-museum/
// https://www.startmuseum.com/zh/about-us/building-and-history/
export function expoStar(lots:Lot, material:MaterialFactory, font:Font) {
  const k=startKit(lots,material,font);
  startEnvelope(k);
  startPlatforms(k);
  startInterior(k);
  startGallery(k);
  return k.group();
}
