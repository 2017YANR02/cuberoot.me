import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { atelier } from './space-shanghai-aurora-museum-kit';
import { structure, fans } from './space-shanghai-aurora-museum-stairs';
import { vestibule, ticketHall } from './space-shanghai-aurora-museum-entry';
import { collections } from './space-shanghai-aurora-museum-collections';
import { researchAndCafe } from './space-shanghai-aurora-museum-cafe';

/** Permanent gallery wing at 99 Fucheng Road. The museum's published
 *  plans locate the quarter-turn stair on the downstream river corner.
 *  https://www.auroramuseum.cn/zh/business-cooperation
 */
export function auroraMuseum(lots: Lot, material: MaterialFactory, font: Font) {
  const k = atelier(lots,material,font);
  structure(k);
  fans(k);
  vestibule(k);
  ticketHall(k);
  collections(k);
  researchAndCafe(k);
  return k.done();
}
