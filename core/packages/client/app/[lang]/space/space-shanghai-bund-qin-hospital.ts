import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hospitalKit } from './space-shanghai-bund-qin-hospital-kit';
import { warehouse } from './space-shanghai-bund-qin-hospital-warehouse';
import { streetArchive } from './space-shanghai-bund-qin-hospital-archive';
import { fireStair } from './space-shanghai-bund-qin-hospital-stairs';
import { veranda } from './space-shanghai-bund-qin-hospital-veranda';
import { clinic } from './space-shanghai-bund-qin-hospital-clinic';
import { riverHouse } from './space-shanghai-bund-qin-hospital-river-house';

/** The B warehouse and detached river house flank the same open drive. */
export function bundQinHospital(lots:Lot,material:MaterialFactory,font:Font){
  const k=hospitalKit(lots,material,font);
  warehouse(k);
  streetArchive(k);
  fireStair(k);
  veranda(k);
  clinic(k);
  riverHouse(k);
  return k.group();
}
