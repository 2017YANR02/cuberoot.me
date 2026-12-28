import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { highBar } from './space-shanghai-jin-mao-cloud-bar';
import { cloudKit } from './space-shanghai-jin-mao-cloud-kit';
import { lounge, windows } from './space-shanghai-jin-mao-cloud-room';
import { seating } from './space-shanghai-jin-mao-cloud-seats';
import { splitLevel } from './space-shanghai-jin-mao-cloud-stair';

// Shanghai's July 2024 nightlife guide lists 103 seats. The room follows
// the host's ring and double-height bays. The arrangement of individual
// tables, the stair route and the mezzanine orientation are estimated.
export function jinmaoCloud(lots: Lot, material: MaterialFactory, font: Font) {
  const k=cloudKit(lots,material,font);
  lounge(k);
  splitLevel(k);
  seating(k);
  highBar(k);
  return k.complete();
}

export function jinmaoCloudGlass(lots: Lot, material: MaterialFactory, font: Font) {
  const k=cloudKit(lots,material,font,true);
  windows(k);
  return k.complete();
}
