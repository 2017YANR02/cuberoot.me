import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { westBridge } from './space-shanghai-bund-pier-west-bridge';
import { westHall } from './space-shanghai-bund-pier-west-hall';
import { westKit } from './space-shanghai-bund-pier-west-kit';
import { westRoof } from './space-shanghai-bund-pier-west-roof';
import { westShell } from './space-shanghai-bund-pier-west-shell';
import { westStairs } from './space-shanghai-bund-pier-west-stairs';

// Shanghai Port International Cruise Terminal, western boarding pavilion.
// The berth is vacant. The second arm parks parallel to the river and
// closes at the concertina seal, leaving the promenade clear below.
export function bundPierWest(lots: Lot, material: MaterialFactory, font: Font) {
  const k = westKit(lots,material,font);
  westShell(k);
  westStairs(k);
  westHall(k);
  westRoof(k);
  westBridge(k);
  return k.group();
}
