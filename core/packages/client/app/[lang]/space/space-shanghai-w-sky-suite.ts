import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { suite } from './space-shanghai-w-sky-suite-kit';
import { enclosure } from './space-shanghai-w-sky-suite-architecture';
import { atrium } from './space-shanghai-w-sky-suite-atrium';
import { gathering } from './space-shanghai-w-sky-suite-salon';
import { privateFloor } from './space-shanghai-w-sky-suite-upstairs';

// The tower keeps all exterior glazing. This insert only inhabits its two
// highest guest floors. No additional footprint, skyline or daylight map.
export function wShanghaiSkySuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const k = suite(block('W Shanghai Extreme WOW Suite',[-676.2,274.8],lots,material));
  enclosure(k);
  atrium(k);
  gathering(k);
  privateFloor(k);
  return k.done();
}
