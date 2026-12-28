import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { galleryDetail } from './space-shanghai-expo-axis-arcade';
import { cascade } from './space-shanghai-expo-axis-cascade';
import { aquarium } from './space-shanghai-expo-axis-sea';
import { cafe } from './space-shanghai-expo-axis-cafe';
import { frontage, riverPorch } from './space-shanghai-expo-axis-frontage';
import { roofGardens } from './space-shanghai-expo-axis-gardens';
import { publicKit } from './space-shanghai-expo-axis-gallery';
import { concourse, grade, lower } from './space-shanghai-expo-axis-kit';
import { basementSlabs, exteriorSlabs } from './space-shanghai-expo-axis-plates';
import { expoRoofSystem } from './space-shanghai-expo-axis-roof';

export { expoAxisCourts } from './space-shanghai-expo-axis-gallery';

export function expoAxis(lots:Lot,material:MaterialFactory,font:Font) {
  const k=publicKit('Expo Axis River Mall',lots,material,font);
  exteriorSlabs(k);
  frontage(k,grade);
  riverPorch(k);
  cafe(k);
  roofGardens(k);
  return k.group();
}

export function expoAxisRoof(lots:Lot,material:MaterialFactory,_font:Font) {
  return expoRoofSystem(lots,material);
}

export function expoAxisArcade(lots:Lot,material:MaterialFactory,font:Font) {
  const k=publicKit('River Mall lower galleries',lots,material,font);
  basementSlabs(k);
  frontage(k,concourse);
  frontage(k,lower);
  cascade(k);
  aquarium(k);
  galleryDetail(k);
  return k.group();
}
