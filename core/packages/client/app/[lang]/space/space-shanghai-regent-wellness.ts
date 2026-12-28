import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { workshop } from './space-shanghai-regent-wellness-kit';
import { basinShell } from './space-shanghai-regent-wellness-water';
import { poolGallery } from './space-shanghai-regent-wellness-gallery';
import { spa } from './space-shanghai-regent-wellness-spa';
import { fitnessEntry } from './space-shanghai-regent-wellness-entry';
import { training } from './space-shanghai-regent-wellness-training';
import { lockers } from './space-shanghai-regent-wellness-lockers';

export function regentWellness(lots: Lot, material: MaterialFactory, _font: Font) {
  const k=workshop('Regent pool',lots,material);
  basinShell(k);
  poolGallery(k);
  spa(k);
  return k.finishGroup();
}

export function regentFitness(lots: Lot, material: MaterialFactory, _font: Font) {
  const k=workshop('Regent fitness',lots,material);
  fitnessEntry(k);
  training(k);
  lockers(k);
  return k.finishGroup();
}
