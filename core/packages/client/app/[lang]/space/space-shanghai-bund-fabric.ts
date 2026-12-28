import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { fabricKit } from './space-shanghai-bund-fabric-kit';
import { levels } from './space-shanghai-bund-fabric-levels';
import { market } from './space-shanghai-bund-fabric-market';
import { shell } from './space-shanghai-bund-fabric-shell';
import { street } from './space-shanghai-bund-fabric-street';
import type { MaterialFactory } from './space-shanghai-geometry';

// 399 Lujiabang Road, Huangpu. The existing outline supplies the bearing,
// anchor and recessed corner. Stage the fabric stalls only after their
// openings and circulation are laid out in the same local metre system.
export function bundFabric(lots:Lot,material:MaterialFactory,font:Font) {
  const k=fabricKit(lots,material,font);
  shell(k);
  street(k);
  levels(k);
  market(k);
  return k.group();
}
