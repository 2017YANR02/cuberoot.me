import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { cafes } from './space-bund-rock-lane-cafes';
import { streetDetails } from './space-bund-rock-lane-fittings';
import { garden } from './space-bund-rock-lane-garden';
import { lanes } from './space-bund-rock-lane-ground';
import { laneKit } from './space-bund-rock-lane-kit';

// Yuanmingyuan Road, between South Suzhou Road and East Beijing Road.
// One static group, shared with the Blender district import.
export function rockLane(lots: Lot, material: MaterialFactory, font: Font) {
  const h = laneKit(lots, material);
  lanes(h);
  garden(h);
  streetDetails(h,font);
  cafes(h);
  return h.group();
}
