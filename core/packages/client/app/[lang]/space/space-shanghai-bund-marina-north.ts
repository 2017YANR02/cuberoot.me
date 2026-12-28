import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { atrium } from './space-shanghai-bund-marina-north-atrium';
import { envelope } from './space-shanghai-bund-marina-north-facade';
import { northSite } from './space-shanghai-bund-marina-north-kit';
import { forecourt } from './space-shanghai-bund-marina-north-plaza';
import { portico } from './space-shanghai-bund-marina-north-portico';
import { gardens } from './space-shanghai-bund-marina-north-roof';

// Gongping Road 18, building 5. OSM omits the twin wings here. Keep
// adjacent 1318770895 and 656626157, the basin and its quay untouched.
export function bundMarinaNorth(lots:Lot, material:MaterialFactory, font:Font) {
  const site=northSite(lots,material,font);
  forecourt(site);
  portico(site);
  envelope(site);
  atrium(site);
  gardens(site);
  return site.complete();
}
