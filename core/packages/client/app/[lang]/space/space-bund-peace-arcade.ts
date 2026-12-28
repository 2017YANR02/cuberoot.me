import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { arcadeKit } from './space-bund-peace-arcade-kit';
import { arcadeHall } from './space-bund-peace-arcade-hall';
import { porch } from './space-bund-peace-arcade-doors';
import { receptionRooms } from './space-bund-peace-arcade-reception';

// Fairmont Peace Hotel, Nanjing Road entrance. The 2010 refurbishment
// plan, HBA's reception and lighting details, and the 2025 photographs
// distinguish this coffered hall from the vaulted entrance on the Bund.
// All dimensions except the shared portals are photographic estimates.
export function peaceArcade(lots: Lot, material: MaterialFactory, font: Font) {
  const arcade = arcadeKit(lots,material,font);
  porch(arcade);
  arcadeHall(arcade);
  receptionRooms(arcade);
  return arcade.done();
}
