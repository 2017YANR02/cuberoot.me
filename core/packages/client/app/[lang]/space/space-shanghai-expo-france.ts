import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { franceKit } from './space-shanghai-expo-france-kit';
import { mantle, outerSkin } from './space-shanghai-expo-france-mantle';
import { threshold, foyer } from './space-shanghai-expo-france-foyer';
import { court } from './space-shanghai-expo-france-court';
import { courtyardCast } from './space-shanghai-expo-france-cast';
import { galleries } from './space-shanghai-expo-france-gallery';
import { exhibits } from './space-shanghai-expo-france-exhibits';

// Shanghai Expo Culture Park, 1929 Shibo Avenue, former French Pavilion.
// https://www.fx361.com/page/2020/0727/15209491.shtml
// https://ferriermarchetti.studio/project/french-pavilion/
// https://www.expoculturepark.cn/baoliuchangguan
// https://www.shanghai.gov.cn/nw4411/20240929/7c1d7164bad64870bbcc63643d0f3f51.html
export function expoFrance(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = franceKit(lots,material,font);
  threshold(kit);
  mantle(kit);
  outerSkin(kit);
  foyer(kit);
  court(kit);
  courtyardCast(kit);
  galleries(kit);
  exhibits(kit);
  return kit.group();
}
