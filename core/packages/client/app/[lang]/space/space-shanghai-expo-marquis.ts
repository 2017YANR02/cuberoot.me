import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { marquis } from './space-shanghai-expo-marquis-kit';
import { tower } from './space-shanghai-expo-marquis-skin';
import { court, podiumWings } from './space-shanghai-expo-marquis-podium';
import { atrium } from './space-shanghai-expo-marquis-atrium';
import { reception } from './space-shanghai-expo-marquis-reception';
import { guestRoom } from './space-shanghai-expo-marquis-room';

// Shanghai JW Marriott Marquis, Puming Road. SOM's 157.5 m / 39-storey
// design and dimensioned ground plan (CREDAWARD 245097, drawing 16) set
// out the two axes. The step pitches, upper floor and furniture layouts
// are reconstructions from SOM, MLD, HBA and guest photographs.
export function expoMarquis(lots: Lot, material: MaterialFactory, font: Font) {
  const k=marquis(lots,material,font);
  tower(k);
  podiumWings(k);
  court(k);
  atrium(k);
  reception(k);
  guestRoom(k);
  return k.group();
}
