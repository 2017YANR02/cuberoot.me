import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { expoKit } from './space-shanghai-expo-center-kit';
import { expoFacades } from './space-shanghai-expo-center-facades';
import { expoAtrium } from './space-shanghai-expo-center-atrium';
import { expoRedHall } from './space-shanghai-expo-center-red-hall';
import { expoRoof, expoWest } from './space-shanghai-expo-center-west';

// No. 1500 Shibo Avenue. Set out the entrance line, roof and split
// frontage from the aerial photograph, and halls from the venue plan.
// https://d1.awsstatic.com/whitepapers/summit2025-0610.pdf#page=4
// https://files.sciconf.cn/master/50/33074/202411/20241113232058_90278.pdf#page=23
// https://news.sohu.com/20091227/n269241064.shtml
export function expoCenter(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = expoKit(lots, material, font);
  expoRoof(kit);
  expoFacades(kit);
  expoWest(kit);
  expoAtrium(kit);
  expoRedHall(kit);
  return kit.group();
}
