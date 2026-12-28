import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrival } from './space-shanghai-bund-south-fifteen-arrival';
import { circulation } from './space-shanghai-bund-south-fifteen-circulation';
import { crown } from './space-shanghai-bund-south-fifteen-crown';
import { envelope } from './space-shanghai-bund-south-fifteen-facade';
import { fifteenKit } from './space-shanghai-bund-south-fifteen-kit';
import { lounge } from './space-shanghai-bund-south-fifteen-lounge';
import { room } from './space-shanghai-bund-south-fifteen-room';

// 15 Zhongshan East Second Road, Shanghai. C.Y. Lee & Partners give
// 52.43 m and B2–11F for the 2006 refacing of New Bund Commercial
// Building. The frontage now serves both offices and UrCove. Bay rhythm,
// the three roof sections and interior circulation are estimates.
export function bundSouthFifteen(lots: Lot, material: MaterialFactory, font: Font) {
  const kit=fifteenKit(lots,material,font);
  envelope(kit);
  arrival(kit);
  crown(kit);
  circulation(kit);
  lounge(kit);
  room(kit);
  return kit.build();
}
