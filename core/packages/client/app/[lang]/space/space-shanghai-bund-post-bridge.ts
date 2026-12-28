import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bridgeWorks } from './space-shanghai-bund-post-bridge-kit';
import { roadway } from './space-shanghai-bund-post-bridge-deck';
import { superstructure } from './space-shanghai-bund-post-bridge-structure';
import { lamps } from './space-shanghai-bund-post-bridge-lamps';
import { creekBanks } from './space-shanghai-bund-post-bridge-quay';
import { landings } from './space-shanghai-bund-post-bridge-landing';

// Sichuan Road at Suzhou Creek. The 2022 inspection gives 18.86 m overall,
// a 12.8 m carriageway and two 2.74 m walks. Rail profiles, fittings,
// clearance at the present water level and landing details are estimates.
export function bundPostBridge(lots:Lot,material:MaterialFactory,font:Font) {
  const k=bridgeWorks(lots,material,font);
  superstructure(k);
  roadway(k);
  lamps(k);
  creekBanks(k);
  landings(k);
  return k.build();
}
