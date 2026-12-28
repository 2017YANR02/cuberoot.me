import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { envelope } from './space-shanghai-poly-pudong-quay-envelope';
import { forecourts } from './space-shanghai-poly-pudong-quay-gardens';
import { building, buildings, quayKit } from './space-shanghai-poly-pudong-quay-kit';
import { lobby } from './space-shanghai-poly-pudong-quay-lobby';
import { highPlaza } from './space-shanghai-poly-pudong-quay-steps';

// gmp, Poly Plaza Shanghai, 2010. Four faceted offices on the river side
// of the high-rise. Forecourts and planted roofs follow the WES site plan.
// The corner to E's north doors is shared with the independently built tower.
export function polyPudongQuay(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=quayKit(lots,material);
  forecourts(k);
  highPlaza(k);
  for(const item of buildings) {
    const p=building(k,item);
    lobby(k,p);
    envelope(k,p);
  }
  return k.group();
}
