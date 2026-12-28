import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { brightCrown } from './space-shanghai-bund-bright-crown';
import { brightEntrances } from './space-shanghai-bund-bright-entrances';
import { brightHall } from './space-shanghai-bund-bright-hall';
import { brightKit } from './space-shanghai-bund-bright-kit';
import { brightOffice } from './space-shanghai-bund-bright-office';
import { brightPodium } from './space-shanghai-bund-bright-podium';
import { brightTower } from './space-shanghai-bund-bright-tower';
import type { MaterialFactory } from './space-shanghai-geometry';

// 2 East Jinling Road. C.Y. Lee's 2008 renovation, B2 to 34F and 150 m
// to the finial. The 12 m map fallback describes neither the podium nor
// the tower. The river bank and the office have separate public entrances.
export function bundBright(lots: Lot, material: MaterialFactory, font: Font) {
  const k = brightKit(lots,material,font);
  brightPodium(k);
  brightEntrances(k);
  brightTower(k);
  brightCrown(k);
  brightHall(k);
  brightOffice(k);
  return k.group();
}
