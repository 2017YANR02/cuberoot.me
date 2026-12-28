import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { galleryKit } from './space-shanghai-bund-27-gallery-kit';
import { lights } from './space-shanghai-bund-27-gallery-lights';
import { surfaces } from './space-shanghai-bund-27-gallery-surfaces';
import { walls } from './space-shanghai-bund-27-gallery-walls';
import { fireplaces } from './space-shanghai-bund-27-gallery-hearth';
import { tables } from './space-shanghai-bund-27-gallery-banquet';

// Third floor today, called the second floor in the old British numbering.
// The restored boardroom has three triple lights and opposed marble grates.
// https://cn.rooseveltclub.cn/shanghai-roosevelt-club/
// https://www.thepaper.cn/newsDetail_forward_26143652
// https://sghexport.shobserver.com/html/baijiahao/2022/02/27/670023.html
// Five 5.08 m bays fit the 105 and 35 square metre room areas in the
// venue listing. Interior partitions, joinery and furnishings are estimates.
export function bund27Gallery(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=galleryKit(lots,material);
  surfaces(k);
  walls(k);
  lights(k);
  fireplaces(k);
  tables(k);
  return k.group();
}
