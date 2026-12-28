import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrival } from './space-shanghai-pudong-tailong-arrival';
import { envelope } from './space-shanghai-pudong-tailong-envelope';
import { tailongKit } from './space-shanghai-pudong-tailong-kit';
import { hall } from './space-shanghai-pudong-tailong-lobby';
import { riverOffice } from './space-shanghai-pudong-tailong-office';
import { signs } from './space-shanghai-pudong-tailong-sign';

// Poly One56, Building 1, Lane 868 Puming Road. The slabs to the north
// and the low detached buildings on the river are separate lots.
// Sixteen physical levels are estimated from the actual facade bands.
// The upper office is a sample suite, not a tenant's floor plan.
export function pudongTailong(lots: Lot, material: MaterialFactory, font: Font) {
  const k = tailongKit(lots,material,font);
  envelope(k);
  signs(k);
  arrival(k);
  hall(k);
  riverOffice(k);
  return k.group();
}
