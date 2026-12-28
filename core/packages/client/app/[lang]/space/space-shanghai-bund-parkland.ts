import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { parkland } from './space-shanghai-bund-parkland-kit';
import { maritimePark } from './space-shanghai-bund-parkland-west';
import { magicJungle } from './space-shanghai-bund-parkland-ropes';
import { terminalGardens } from './space-shanghai-bund-parkland-east';

// Shanghai Port International Cruise Terminal green, way 656626140.
// Preserve the inherited green below the paths and the separately built
// halls. Both sites meet the 28 m parallel of the quay in the same frame.
export function bundParkland(lots:Lot,material:MaterialFactory,font:Font) {
  const k=parkland(lots,material,font,'west');
  maritimePark(k);
  return k.assemble();
}

export function bundParklandEast(lots:Lot,material:MaterialFactory,font:Font) {
  const k=parkland(lots,material,font,'east');
  terminalGardens(k);
  return k.assemble();
}

export function bundParklandRopes(lots:Lot,material:MaterialFactory,font:Font) {
  const k=parkland(lots,material,font,'ropes');
  magicJungle(k);
  return k.assemble();
}
