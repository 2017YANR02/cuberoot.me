import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arcadeWorkshop } from './space-shanghai-ifc-arcade-kit';
import { arcadePlan } from './space-shanghai-ifc-arcade-plan';
import { floorPlates } from './space-shanghai-ifc-arcade-galleries';
import { arrivals } from './space-shanghai-ifc-arcade-arrivals';
import { boutiques } from './space-shanghai-ifc-arcade-boutiques';
import { furnishings } from './space-shanghai-ifc-arcade-furnishings';
import { flights } from './space-shanghai-ifc-arcade-steps';

export function ifcArcade(lots: Lot, material: MaterialFactory, font: Font) {
  const s = arcadeWorkshop(lots, material, font);
  const plan = arcadePlan(s.outline(526005642));
  floorPlates(s, plan);
  flights(s);
  arrivals(s, plan);
  boutiques(s, plan);
  furnishings(s, plan);
  return s.finishGroup();
}
