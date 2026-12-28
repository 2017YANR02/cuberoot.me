import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { marineCourt } from './space-shanghai-marine-tower-court';
import { marineKit } from './space-shanghai-marine-tower-kit';
import { marineLobby } from './space-shanghai-marine-tower-lobby';
import { marineOffice } from './space-shanghai-marine-tower-office';
import { marinePodium } from './space-shanghai-marine-tower-podium';
import { marineShaft } from './space-shanghai-marine-tower-shaft';

// 1 Pudong Avenue. 25 storeys per World Architecture 64 (1998), p. 26.
// A 100 m glass ridge and an open lattice mast reconcile the SKYDB mass
// height with the photographed profile. Intermediate dimensions estimated.
// https://www.skydb.net/building/288074301/marine-tower/
// https://www.quanhuaoffice.com/office/329.html
export function marineTower(lots:Lot, material:MaterialFactory, font:Font) {
  const k=marineKit(lots,material,font);
  marineShaft(k);
  marinePodium(k);
  marineCourt(k);
  marineLobby(k);
  marineOffice(k);
  return k.complete();
}
