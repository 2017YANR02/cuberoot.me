import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrival } from './space-shanghai-bund-marina-centre-arrival';
import { bookstore } from './space-shanghai-bund-marina-centre-bookstore';
import { elevation } from './space-shanghai-bund-marina-centre-elevation';
import { jiayu } from './space-shanghai-bund-marina-centre-kit';
import { biographyHall } from './space-shanghai-bund-marina-centre-library';
import { upperOffice } from './space-shanghai-bund-marina-centre-office';

// Jiayu Building, 18 Gongping Road, Building 8. JIC Books shares the west
// marina tower with the offices. Its fourth-floor reading hall occupies
// the lowest clear bay immediately to the west of the exposed zigzag.
export function bundMarinaCentre(lots: Lot, material: MaterialFactory, font: Font) {
  const k = jiayu(lots, material, font);
  elevation(k);
  arrival(k);
  bookstore(k);
  biographyHall(k);
  upperOffice(k);
  return k.complete();
}
