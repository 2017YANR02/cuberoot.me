import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { forecourt } from './space-shanghai-pudong-shimao-forecourt';
import { shimaoKit } from './space-shanghai-pudong-shimao-kit';
import { lobby } from './space-shanghai-pudong-shimao-lobby';
import { highOffice } from './space-shanghai-pudong-shimao-office';
import { envelope } from './space-shanghai-pudong-shimao-skin';

// 55 West Weifang Road. Only the office tower occupies this way. The
// shopping centre beside it and the Riviera residences have separate lots.
export function pudongShimao(lots: Lot, material: MaterialFactory, font: Font) {
  const site=shimaoKit(lots,material,font);
  envelope(site);
  forecourt(site);
  lobby(site);
  highOffice(site);
  return site.complete();
}
