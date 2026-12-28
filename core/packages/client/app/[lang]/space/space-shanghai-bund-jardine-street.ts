import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { southWing } from './space-shanghai-bund-jardine-street-kit';
import { shell } from './space-shanghai-bund-jardine-street-shell';
import { street } from './space-shanghai-bund-jardine-street-lanes';
import { vestibule, westShop } from './space-shanghai-bund-jardine-street-entry';
import { concourse } from './space-shanghai-bund-jardine-street-gallery';

// South extension behind Yifeng, not the historic Beijing Road range.
// The old entrance is retained with just its south door pair opened.
export function bundJardineStreet(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = southWing(lots, material);
  shell(site);
  street(site);
  vestibule(site);
  westShop(site);
  concourse(site);
  return site.assemble();
}
