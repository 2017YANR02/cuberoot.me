import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { metropoleKit } from './space-shanghai-bund-metropole-kit';
import { facadeKit, streetWings } from './space-shanghai-bund-metropole-facade';
import { tower } from './space-shanghai-bund-metropole-crown';
import { blade } from './space-shanghai-bund-metropole-signs';
import { entry } from './space-shanghai-bund-metropole-entry';
import { hall } from './space-shanghai-bund-metropole-hall';
import { suite } from './space-shanghai-bund-metropole-suite';

// Former Metropole Hotel, 180 Middle Jiangxi Road. Both OSM lots belong
// to the continuous hotel frontage in the architect's post-restoration
// photographs. The 14-storey height is from the same project record.
// https://www.siadr.com/projectdetails/5c3d7e6ee4d1cc07496b640e/
// https://english.shanghai.gov.cn/en-CultureHeritage/20250801/e239e090258a4420a8506557f9c17d9a.html
export function bundMetropole(lots: Lot, material: MaterialFactory, font: Font) {
  const k=metropoleKit(lots,material,font);
  const e=facadeKit(k);
  streetWings(k,e);
  tower(k,e);
  entry(k,e);
  blade(k);
  hall(k,e);
  suite(k);
  return k.group();
}
