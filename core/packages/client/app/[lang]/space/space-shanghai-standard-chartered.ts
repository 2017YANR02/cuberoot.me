import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { streetGarden } from './space-shanghai-standard-chartered-garden';
import { bankAnnex } from './space-shanghai-standard-chartered-annex';
import { lobby } from './space-shanghai-standard-chartered-lobby';
import { upperOffice } from './space-shanghai-standard-chartered-office';
import { entrances } from './space-shanghai-standard-chartered-entry';
import { charteredKit } from './space-shanghai-standard-chartered-kit';
import { charteredShaft } from './space-shanghai-standard-chartered-shaft';

// 201 Century Avenue. The relation and its two constituent ways describe
// the same tower and the small wedge backing onto Shanghai Information Tower.
export function standardChartered(lots: Lot, material: MaterialFactory, font: Font) {
  const k=charteredKit(lots,material,font);
  charteredShaft(k);
  entrances(k);
  streetGarden(k);
  bankAnnex(k);
  lobby(k);
  upperOffice(k);
  return k.build();
}
