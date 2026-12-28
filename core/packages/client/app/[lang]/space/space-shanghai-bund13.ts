import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { maritimeHall } from './space-shanghai-bund13-hall';
import { maritimeKit } from './space-shanghai-bund13-kit';
import { memories } from './space-shanghai-bund13-memory';
import { originLamp } from './space-shanghai-bund13-origin';
import { maritimeVault } from './space-shanghai-bund13-vault';

// Shanghai Customs House. The ornamental programme is based on the 2025
// city exhibition documentation and photographs by Shanghai LOOK.
// Fit behind the existing five-bay portico and below the first spandrel.
export function bund13Maritime(lots: Lot, material: MaterialFactory, _font: Font) {
  const k = maritimeKit(block('Bund 13 Maritime Hall',[-1288.8,1643.9],lots,material));
  maritimeHall(k);
  maritimeVault(k);
  originLamp(k);
  memories(k);
  return k.finishGroup();
}
