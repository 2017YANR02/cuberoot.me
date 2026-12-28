import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { officeKit } from './space-shanghai-raffles-one-kit';
import { pantry } from './space-shanghai-raffles-one-pantry';
import { arrival } from './space-shanghai-raffles-one-reception';
import { shell } from './space-shanghai-raffles-one-shell';
import { studios } from './space-shanghai-raffles-one-work';

// Pelli Clarke & Partners' upper-floor drawing and the East Tower 49F
// fit-out study. The room connections and position within the upper zone
// are inferred. The existing Hongkou tower supplies the exterior.
// https://www.sohu.com/a/529216302_791225
// https://www.kingjin.com.cn/case/bwtlfs1600.html
export function bundRafflesOne(lots: Lot, material: MaterialFactory, font: Font) {
  const office = officeKit(lots, material, font);
  shell(office);
  arrival(office);
  studios(office);
  pantry(office);
  return office.done();
}
