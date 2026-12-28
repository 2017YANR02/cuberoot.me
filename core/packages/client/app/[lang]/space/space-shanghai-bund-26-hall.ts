import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallKit } from './space-shanghai-bund-26-hall-kit';
import { architecture } from './space-shanghai-bund-26-hall-structure';
import { lightsAndRoof } from './space-shanghai-bund-26-hall-lamps';
import { banking } from './space-shanghai-bund-26-hall-banking';
import { yangzi } from './space-shanghai-bund-26-hall-yangzi';

// Fitted inside the existing yangtzeInsurance shell, way/177931019.
// The ground hall is documented by ABC Shanghai (May 2025), the retained
// features of Yangzi Hall by the restoration supervisor (September 2017).
// The connecting stair and room layout are a visitable interpretation.
export function bund26Hall(lots: Lot, material: MaterialFactory, font: Font) {
  const hall = hallKit(lots, material, font);
  architecture(hall);
  lightsAndRoof(hall);
  banking(hall);
  yangzi(hall);
  return hall.complete();
}
