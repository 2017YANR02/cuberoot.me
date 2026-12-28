import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { arcade } from './space-shanghai-jin-mao-base-kit';
import { openings } from './space-shanghai-jin-mao-base-openings';
import { arrival } from './space-shanghai-jin-mao-base-arrival';
import { counter } from './space-shanghai-jin-mao-base-counter';
import { salon } from './space-shanghai-jin-mao-base-salon';
import { gallery } from './space-shanghai-jin-mao-base-gallery';

// Infill for the pre-existing Jin Mao podium, on the two sides of its
// ground-floor link. The original 2F–5F escalators and 4F bridge stay in
// jinmaoGallery, and the glass vault stays under the tower parent.
export function jinmaoArcade(lots: Lot, material: MaterialFactory, font: Font) {
  const k = arcade(lots, material, font);
  openings(k);
  arrival(k);
  gallery(k);
  salon(k);
  counter(k);
  return k.build();
}
