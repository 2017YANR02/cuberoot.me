import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bankKit, directions } from './space-bund-yokohama-kit';
import { entrance } from './space-bund-yokohama-entrance';
import { portico } from './space-bund-yokohama-order';
import { flank, recessedWall } from './space-bund-yokohama-windows';
import { crown } from './space-bund-yokohama-crown';
import { rearWings } from './space-bund-yokohama-shell';

// No. 24, the Bund. The Huangpu District Archives describe two Ionic
// columns spanning levels 2–5, three outer iron gates and a glazed hall.
// The front elevation, inscription, oriels and sixth-floor loggia are
// proportioned from the March and May 2025 photographs of the ICBC branch.
// Depths, vertical dimensions, side returns and roof layout are estimates.
export function yokohamaBank(lots: Lot, material: MaterialFactory, font: Font) {
  const k = bankKit(lots,material,font);
  rearWings(k);
  entrance(k);
  recessedWall(k);
  portico(k);
  for (const s of directions) flank(k,s);
  crown(k);
  return k.group();
}
