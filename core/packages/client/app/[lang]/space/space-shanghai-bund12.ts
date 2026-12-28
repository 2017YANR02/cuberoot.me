import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { finishHall, hall } from './space-shanghai-bund12-kit';
import { entry } from './space-shanghai-bund12-entry';
import { rotunda } from './space-shanghai-bund12-rotunda';
import { drum } from './space-shanghai-bund12-drum';
import { heavens } from './space-shanghai-bund12-heavens';
import { court } from './space-shanghai-bund12-court';
import { glassVault } from './space-shanghai-bund12-roof';
import { orders } from './space-shanghai-bund12-ionic';
import { furnishings } from './space-shanghai-bund12-furniture';

// No. 12, the Bund. The lobby and the court sit entirely inside the
// original HSBC shell. Its external dome is a different, much higher roof.
export function bund12Rotunda(lots:Lot, material:MaterialFactory, font:Font) {
  const k=hall('Bund 12 rotunda',lots,material,font);
  entry(k);
  rotunda(k);
  drum(k);
  heavens(k);
  return finishHall(k,true);
}

export function bund12Banking(lots:Lot, material:MaterialFactory, font:Font) {
  const k=hall('Bund 12 banking hall',lots,material,font);
  court(k);
  glassVault(k);
  orders(k);
  furnishings(k);
  return finishHall(k,false);
}
