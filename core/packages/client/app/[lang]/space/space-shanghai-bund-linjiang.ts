import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { linjiangKit } from './space-shanghai-bund-linjiang-kit';
import { linjiangFaces } from './space-shanghai-bund-linjiang-facade';
import { linjiangCrown } from './space-shanghai-bund-linjiang-crown';
import { linjiangBase } from './space-shanghai-bund-linjiang-base';
import { linjiangCourt } from './space-shanghai-bund-linjiang-court';
import { linjiangHall } from './space-shanghai-bund-linjiang-hall';
import { linjiangOffice } from './space-shanghai-bund-linjiang-office';

// No. 865 South Zhongshan Road, Dongjiadu. The map's 12 m fallback
// misses both staggered wings and their shared circular lantern.
export function bundLinjiang(lots: Lot, material: MaterialFactory, font: Font) {
  const k = linjiangKit(lots, material, font);
  linjiangBase(k);
  linjiangFaces(k);
  linjiangCrown(k);
  linjiangCourt(k);
  linjiangHall(k);
  linjiangOffice(k);
  return k.group();
}
