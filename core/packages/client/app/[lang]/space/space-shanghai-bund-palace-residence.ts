import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { artistKit } from './space-shanghai-bund-palace-residence-kit';
import { structure } from './space-shanghai-bund-palace-residence-envelope';
import { kitchen } from './space-shanghai-bund-palace-residence-kitchen';
import { dining } from './space-shanghai-bund-palace-residence-dining';
import { gallery } from './space-shanghai-bund-palace-residence-gallery';
import { apartment } from './space-shanghai-bund-palace-residence-apartment';
import { communalStudio, library } from './space-shanghai-bund-palace-residence-west';

// Swatch Art Peace Hotel, No. 19 on the Bund. The existing shell, street
// boutiques and rooftop stay in palaceHotel. Twenty-three selected panes
// look across the streets and river of the same city.
export function bundPalaceResidence(lots:Lot,material:MaterialFactory,font:Font) {
  const house=artistKit(lots,material,font);
  structure(house);
  kitchen(house);
  dining(house);
  gallery(house);
  apartment(house);
  library(house);
  communalStudio(house);
  return house.complete();
}
