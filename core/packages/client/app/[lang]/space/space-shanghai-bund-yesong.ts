import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { yesongYard } from './space-shanghai-bund-yesong-kit';
import { elevations } from './space-shanghai-bund-yesong-facade';
import { roofs } from './space-shanghai-bund-yesong-roof';
import { gates } from './space-shanghai-bund-yesong-eaves';
import { courtyard } from './space-shanghai-bund-yesong-court';
import { hall } from './space-shanghai-bund-yesong-hall';
import { gallery } from './space-shanghai-bund-yesong-gallery';

// 388 East Daming Road. The mapped 16 m extrusion omits the three
// stepped roof decks and the west lantern visible in the 2024 survey.
export function bundYesong(lots: Lot, material: MaterialFactory, font: Font) {
  const yard=yesongYard(lots,material);
  elevations(yard);
  roofs(yard);
  gates(yard);
  courtyard(yard,font);
  gallery(yard);
  hall(yard);
  return yard.finishSite();
}
