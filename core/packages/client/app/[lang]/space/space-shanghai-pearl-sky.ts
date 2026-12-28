import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { skyKit } from './space-shanghai-pearl-sky-kit';
import { shellGlass } from './space-shanghai-pearl-sky-shell';
import { gallery, skywalk } from './space-shanghai-pearl-sky-gallery';
import { amenities } from './space-shanghai-pearl-sky-amenities';
import { waiting } from './space-shanghai-pearl-sky-waiting';
import { decks, links } from './space-shanghai-pearl-sky-stair';

// Keep the two viewing bands and transparent deck in the skyline even
// while the walkable interior furnishings are outside the loading radius.
export function pearlSkyShell(lots: Lot, material: MaterialFactory, font: Font) {
  const k = skyKit(lots, material, font, true);
  decks(k);
  shellGlass(k);
  return k.group();
}

export function pearlSky(lots: Lot, material: MaterialFactory, font: Font) {
  const k = skyKit(lots, material, font);
  links(k);
  skywalk(k);
  gallery(k);
  waiting(k);
  amenities(k);
  return k.group();
}
