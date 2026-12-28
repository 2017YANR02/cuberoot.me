import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { infoArrival } from './space-shanghai-info-tower-arrival';
import { infoAnnex, infoCrown } from './space-shanghai-info-tower-crown';
import { infoExhibition } from './space-shanghai-info-tower-expo';
import { infoGallery } from './space-shanghai-info-tower-gallery';
import { infoHall } from './space-shanghai-info-tower-hall';
import { infoKit } from './space-shanghai-info-tower-kit';
import { infoShaft } from './space-shanghai-info-tower-shaft';
import { infoSphere } from './space-shanghai-info-tower-sphere';

// 211 Century Avenue. The 211 m building and the 288 m communication
// mast are two parts of the same structure. The 41-storey fallback
// polygon also covers the oblique screen and the eastern vent annex.
export function infoTower(lots: Lot, material: MaterialFactory, font: Font) {
  const k = infoKit(lots, material, font);
  infoShaft(k);
  infoCrown(k);
  infoAnnex(k);
  infoArrival(k);
  infoHall(k);
  infoGallery(k);
  infoSphere(k);
  infoExhibition(k);
  return k.group();
}
