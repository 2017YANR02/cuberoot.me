import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { collection } from './space-shanghai-bund-consulate-gallery-kit';
import { gardenCases } from './space-shanghai-bund-consulate-gallery-service';
import { studies } from './space-shanghai-bund-consulate-gallery-botany';
import { westCases } from './space-shanghai-bund-consulate-gallery-pierced';
import { dancers } from './space-shanghai-bund-consulate-gallery-dance';

export function bundConsulateGallery(lots: Lot, material: MaterialFactory, font: Font) {
  const show = collection(lots, material, font);
  gardenCases(show);
  studies(show);
  westCases(show);
  dancers(show);
  return show.finish();
}
