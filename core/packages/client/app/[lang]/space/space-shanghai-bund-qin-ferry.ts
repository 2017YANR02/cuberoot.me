import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ferryKit } from './space-shanghai-bund-qin-ferry-kit';
import { station } from './space-shanghai-bund-qin-ferry-station';
import { waitingHall } from './space-shanghai-bund-qin-ferry-hall';
import { eastPassage } from './space-shanghai-bund-qin-ferry-east';
import { visitorGallery } from './space-shanghai-bund-qin-ferry-gallery';
import { promenade } from './space-shanghai-bund-qin-ferry-promenade';
import { riverLanding } from './space-shanghai-bund-qin-ferry-landing';
import { ferryBoat } from './space-shanghai-bund-qin-ferry-vessel';
import { passengerDecks } from './space-shanghai-bund-qin-ferry-cabin';

/** Ferry station 1370139917 with the open service canopy at 1370140184. */
export function bundQinFerry(lots:Lot,material:MaterialFactory,font:Font) {
  const k=ferryKit(lots,material,font);
  station(k);
  waitingHall(k);
  eastPassage(k);
  visitorGallery(k);
  promenade(k);
  riverLanding(k);
  ferryBoat(k);
  passengerDecks(k);
  return k.group();
}
