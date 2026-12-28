import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ruiYuanGarden } from './space-shanghai-rui-yuan-garden';
import { ruiYuanKit } from './space-shanghai-rui-yuan-kit';
import { ruiYuanLounge } from './space-shanghai-rui-yuan-lounge';
import { ruiYuanPodium } from './space-shanghai-rui-yuan-podium';
import { ruiYuanSuite } from './space-shanghai-rui-yuan-suite';
import { ruiYuanTower } from './space-shanghai-rui-yuan-tower';

// No. 3 Pudong Avenue only. The low buildings to the east are distinct
// parcels and must remain available independently of the serviced flats.
export function ruiYuan(lots: Lot, material: MaterialFactory, font: Font) {
  const k = ruiYuanKit(lots, material);
  ruiYuanTower(k, font);
  ruiYuanPodium(k);
  ruiYuanLounge(k);
  ruiYuanSuite(k);
  ruiYuanGarden(k);
  return k.finishGroup();
}
