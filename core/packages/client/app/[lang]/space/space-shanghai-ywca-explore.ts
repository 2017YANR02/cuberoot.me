import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeryKit } from './space-shanghai-ywca-explore-kit';
import { room } from './space-shanghai-ywca-explore-room';
import { lightwell } from './space-shanghai-ywca-explore-lightwell';
import { counters } from './space-shanghai-ywca-explore-counter';
import { dining } from './space-shanghai-ywca-explore-tables';
import { service } from './space-shanghai-ywca-explore-service';

// 133 Yuanmingyuan Road, inside the existing south wing of the National
// YWCA Building. The lane door, shopfronts and U-shaped court stay with
// ywcaBund. The fit-out interprets hcreates' 2023 Luneurs Atelier photos.
export function ywcaExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const k = bakeryKit(lots, material, font);
  room(k);
  lightwell(k);
  counters(k);
  dining(k);
  service(k);
  return k.finishRoom();
}
