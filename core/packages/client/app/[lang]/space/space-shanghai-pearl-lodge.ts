import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { lodgeKit } from './space-shanghai-pearl-lodge-kit';
import { envelope } from './space-shanghai-pearl-lodge-envelope';
import { staircase } from './space-shanghai-pearl-lodge-stair';

/** The fifth of the five existing spheres between the large globes.
 * The opaque caps and all three original shafts stay with the parent tower.
 */
export function pearlLodgeShell(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=lodgeKit(lots,material,true);
  envelope(k);
  staircase(k);
  return k.finish();
}
