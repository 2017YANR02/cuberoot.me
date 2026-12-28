import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { gallery } from './space-shanghai-west-tank-kit';
import { third, fourth } from './space-shanghai-west-tank-plan';
import { oculus } from './space-shanghai-west-tank-oculus';
import { cube } from './space-shanghai-west-tank-cube';
export { westBundTankFoyer } from './space-shanghai-west-tank-foyer';

// OPEN Architecture, Tank Shanghai. Plans, sections and completed interiors:
// https://www.gooood.cn/tank-shanghai-china-by-open-architecture.htm
// The shell, rooftop walkways, service aprons and garden remain westBundTank*
// geometry. All new coordinates refer to the same space-xuhui-survey datum.
export function westBundTankThreeGallery(lots:Lot, material:MaterialFactory, font:Font) {
  return gallery(third,lots,material,font,oculus);
}

export function westBundTankFourGallery(lots:Lot, material:MaterialFactory, font:Font) {
  return gallery(fourth,lots,material,font,cube);
}
