import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hotelKit } from './space-shanghai-expo-intercontinental-kit';
import { expoTower } from './space-shanghai-expo-intercontinental-tower';
import { expoPodium } from './space-shanghai-expo-intercontinental-podium';
import { expoArrival } from './space-shanghai-expo-intercontinental-arrival';
import { expoLobby } from './space-shanghai-expo-intercontinental-lobby';
import { expoGallery } from './space-shanghai-expo-intercontinental-gallery';
import { expoGuest } from './space-shanghai-expo-intercontinental-guest';
import { expoBath } from './space-shanghai-expo-intercontinental-bath';

export function expoIntercontinental(lots: Lot,material: MaterialFactory,font: Font) {
  const h=hotelKit(lots,material,font);
  expoTower(h);
  expoPodium(h);
  expoArrival(h);
  expoGallery(h);
  expoLobby(h);
  expoGuest(h);
  expoBath(h);
  return h.complete();
}
