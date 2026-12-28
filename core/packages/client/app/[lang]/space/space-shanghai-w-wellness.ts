import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { wellness } from './space-shanghai-w-wellness-kit';
import { fit } from './space-shanghai-w-wellness-fit';
import { indoorWet } from './space-shanghai-w-wellness-pool';
import { away } from './space-shanghai-w-wellness-away';

// Only the eastern interior of the hotel gallery. The original W hotel
// retains its wooden floor, glazing, terrace door and both outdoor pools.
export function wShanghaiWellness(lots: Lot, material: MaterialFactory, _font: Font) {
  const k=wellness(block('W Shanghai Wellness',[-676.2,274.8],lots,material));
  fit(k);
  indoorWet(k);
  away(k);
  return k.done();
}
