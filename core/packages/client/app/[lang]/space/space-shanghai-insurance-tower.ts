import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { insuranceKit } from './space-shanghai-insurance-tower-kit';
import { insuranceShaft } from './space-shanghai-insurance-tower-shaft';
import { arrivalPlanting } from './space-shanghai-insurance-tower-fixtures';
import { insuranceOffice } from './space-shanghai-insurance-tower-office';
import { insuranceHall } from './space-shanghai-insurance-tower-hall';
import { insurancePodium } from './space-shanghai-insurance-tower-podium';

// 166 Lujiazui East Road. Colliers' dimensioned office fit-out plan sets
// the 54.95 × 34.20 m envelope and the lift banks. The crown and podium
// levels are photographic estimates within the 196 m architectural height.
export function insuranceTower(lots: Lot, material: MaterialFactory, font: Font) {
  const k = insuranceKit(lots,material,font);
  insuranceShaft(k);
  insurancePodium(k);
  insuranceHall(k);
  insuranceOffice(k);
  arrivalPlanting(k);
  return k.build();
}

