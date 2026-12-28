import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrivalKit } from './space-shanghai-swfc-base-kit';
import { entrance } from './space-shanghai-swfc-base-entrance';
import { atriumEnvelope, paving } from './space-shanghai-swfc-base-atrium';
import { rear } from './space-shanghai-swfc-base-reception';
import { cafe } from './space-shanghai-swfc-base-cafe';

// The public arrival hall off Century Avenue, inside way/165591946.
// SWFC confirms a 15 m high venue and an approximately 100 m² event area.
// Lobby outline, curtain-wall offsets and furnishings follow the owner's
// plan and photographs, fitted to the podium footprint with estimated spans.
// https://www.swfc-shanghai.com/space_leasing_office.php?l=cn
// https://www.swfc-shanghai.com/space_leasing_office_dv.php?l=cn
// https://swfc-shanghai.com/up_pdf/1382417522_65868.pdf#page=10
// https://www.jxtxzzw.com/archives/7439
export function swfcBase(lots: Lot, material: MaterialFactory, font: Font) {
  const k = arrivalKit(lots,material,font);
  paving(k);
  entrance(k);
  atriumEnvelope(k);
  cafe(k);
  rear(k);
  return k.group();
}
