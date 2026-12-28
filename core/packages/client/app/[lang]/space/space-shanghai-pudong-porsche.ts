import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { envelope, podium } from './space-shanghai-pudong-porsche-facade';
import { hall } from './space-shanghai-pudong-porsche-hall';
import { headquarters } from './space-shanghai-pudong-porsche-headquarters';
import { atelier } from './space-shanghai-pudong-porsche-kit';

// Pudong Financial Plaza SN-3. Only way/899205734 is replaced.
// The lift lobby and the two linked office levels share their facade.
export function pudongPorsche(lots: Lot, material: MaterialFactory, font: Font) {
  const k=atelier(lots,material,font);
  envelope(k);
  podium(k);
  hall(k);
  headquarters(k);
  return k.assemble();
}
