import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { arrival } from './space-shanghai-bund-centre-arrival';
import { crown } from './space-shanghai-bund-centre-crown';
import { centreKit } from './space-shanghai-bund-centre-kit';
import { lobby } from './space-shanghai-bund-centre-lobby';
import { office } from './space-shanghai-bund-centre-office';
import { officeShaft } from './space-shanghai-bund-centre-shaft';
import type { MaterialFactory } from './space-shanghai-geometry';

// 222 Yan'an Road East. Use the mapped 198.9 m architectural height and
// BCI's separate 7F, 31F and 42F plans. The two hotel wings to the west
// are independent. Both buildings meet at the ground-floor gallery.
export function bundCentre(lots: Lot, material: MaterialFactory, font: Font) {
  const k = centreKit(lots, material, font);
  arrival(k);
  lobby(k);
  officeShaft(k);
  office(k);
  crown(k);
  return k.group();
}
