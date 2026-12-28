import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { kit } from './space-shanghai-pearl-orbit-kit';
import { hall, hatch } from './space-shanghai-pearl-orbit-hall';
import { rocket } from './space-shanghai-pearl-orbit-display';
import { theatre } from './space-shanghai-pearl-orbit-theatre';
import { stairs } from './space-shanghai-pearl-orbit-stairs';

// Occupancy and height: https://culture.opg.cn/cn/newsCenter/newsInfo/2070019171685175296.html
// A self-contained visitor level inside the existing lower globe. Keep
// the 90 m north opening and every exterior panel of the tower unchanged.
export function pearlOrbit(lots:Lot,material:MaterialFactory,font:Font) {
  const k=kit(lots,material,font);
  hall(k);
  stairs(k);
  hatch(k);
  rocket(k);
  theatre(k);
  return k.finishGroup();
}
