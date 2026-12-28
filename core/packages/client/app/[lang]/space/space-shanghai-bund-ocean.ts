import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { oceanCrown } from './space-shanghai-bund-ocean-crown';
import { oceanArrival, oceanEnvelope } from './space-shanghai-bund-ocean-facade';
import { oceanKit } from './space-shanghai-bund-ocean-kit';
import { oceanLobby } from './space-shanghai-bund-ocean-lobby';
import { oceanOffice } from './space-shanghai-bund-ocean-office';

// East Daming Road 378. The survey uses Hongrun's 99.65 m at the upper
// roof return. The aerial ladder sits above it. Floors 7–20 follow the
// appraisal's 956.24 m² typical plan. Interior fit-out is interpretive.
// https://m.chinahongrun.com/index.php?a=show&c=index&catid=76&id=6114&m=content
// https://static.cninfo.com.cn/finalpage/2013-09-07/63059798.PDF#page=29
export function bundOcean(lots: Lot, material: MaterialFactory, font: Font) {
  const k = oceanKit(lots,material,font);
  oceanEnvelope(k);
  oceanCrown(k);
  oceanArrival(k);
  oceanLobby(k);
  oceanOffice(k);
  return k.group();
}
