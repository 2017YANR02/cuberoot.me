import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { operaSite } from './space-shanghai-shanghai-grand-opera-kit';
import { doubleHelix } from './space-shanghai-shanghai-grand-opera-fan';
import { entrance } from './space-shanghai-shanghai-grand-opera-entry';
import { stageTowers } from './space-shanghai-shanghai-grand-opera-towers';
import { foyer } from './space-shanghai-shanghai-grand-opera-foyer';

// Houtan C02-01, 1 Yongzhan Road. Built orientation from the 2026
// Snøhetta / ECADI drawings, not the reversed competition proposal.
export function shanghaiGrandOpera(lots: Lot, material: MaterialFactory, font: Font) {
  const k=operaSite(lots,material);
  entrance(k,font);
  doubleHelix(k);
  stageTowers(k);
  foyer(k);
  return k.group();
}
