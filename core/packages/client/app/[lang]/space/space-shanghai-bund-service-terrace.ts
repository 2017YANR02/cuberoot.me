import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { terraceKit } from './space-shanghai-bund-service-terrace-kit';
import { glazing } from './space-shanghai-bund-service-terrace-glazing';
import { garden } from './space-shanghai-bund-service-terrace-beds';

// ECADI's 2022 sixth-floor terrace at 15-1. The walking surface, glass,
// posts, flower boxes and outline are supplied by the original bundService.
export function bundServiceTerraceGarden(lots:Lot, material:MaterialFactory, _font:Font) {
  const k=terraceKit(lots,material);
  glazing(k);
  garden(k);
  return k.complete();
}
