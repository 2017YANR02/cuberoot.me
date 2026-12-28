import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { pierKit } from './space-shanghai-bund-pier-east-kit';
import { pavilion } from './space-shanghai-bund-pier-east-shell';
import { circulation } from './space-shanghai-bund-pier-east-escalators';
import { tubes } from './space-shanghai-bund-pier-east-tubes';
import { carriageDetails } from './space-shanghai-bund-pier-east-carriage';
import { lounges } from './space-shanghai-bund-pier-east-lounge';
import { boardingDoors } from './space-shanghai-bund-pier-east-boarding';
import { riverTerrace } from './space-shanghai-bund-pier-east-terrace';

/** OSM way 656626143, including the swing bridge on footway 656626155. */
export function bundPierEast(lots:Lot,material:MaterialFactory,font:Font) {
  const k=pierKit(lots,material,font);
  pavilion(k);
  circulation(k);
  lounges(k);
  boardingDoors(k);
  riverTerrace(k);
  tubes(k);
  carriageDetails(k);
  return k.group();
}
