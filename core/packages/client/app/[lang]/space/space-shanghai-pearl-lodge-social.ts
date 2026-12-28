import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { socialKit } from './space-shanghai-pearl-lodge-social-kit';
import { glassSalon } from './space-shanghai-pearl-lodge-social-salon';
import { cinema } from './space-shanghai-pearl-lodge-social-theatre';

// The fifth small globe already belongs to the tower. The shell, stairs
// and all floor plates are supplied by the separate hotel structure.
// Fit-out locations follow the room photographs, with fitted dimensions.
// https://mp.divepai.com/index/product/detail/id/10022331.html (70–72)
export function pearlLodgeSocial(lots: Lot, material: MaterialFactory, _font: Font) {
  const k = socialKit(lots, material);
  cinema(k);
  glassSalon(k);
  return k.build();
}
