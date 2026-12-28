import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { sassoonKit } from './space-bund-sassoon-kit';
import { riverEntrance } from './space-bund-sassoon-river';
import { nanjingDoors } from './space-bund-sassoon-nanjing';
import { nanjingShops } from './space-bund-sassoon-shops';
import { southWing } from './space-bund-sassoon-wing';
import { dianchiFront } from './space-bund-sassoon-dianchi';

// An additive layer for the existing Peace Hotel North Building. Retain the
// lantern, pyramidal copper roof, setbacks, river windows, and all six spots.
// The two apertures and retained sign hardware are edited in the authoring
// scene. The datum is shared with the south arcade and octagonal lobby.
export function sassoonDetails(lots: Lot, material: MaterialFactory, font: Font) {
  const k = sassoonKit(lots, material, font);
  riverEntrance(k);
  nanjingDoors(k);
  nanjingShops(k);
  southWing(k);
  dianchiFront(k);
  bundFlag(k.g,k.finish,[58,76.871,0],5.62,3.31);
  const group = k.group();
  group.userData.reconstruction = 'Additions to relation/2376366 and the trimmed Peace Hotel shell. ' +
    'The Bund gate and Nanjing East Road entrances follow 2025 photographs. ' +
    'Dianchi Road bays and the stepped terrace details are estimated from the restoration plan and street views.';
  return group;
}
