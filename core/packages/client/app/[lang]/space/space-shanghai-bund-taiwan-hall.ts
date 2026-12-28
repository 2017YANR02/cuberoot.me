import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { room } from './space-shanghai-bund-taiwan-hall-kit';
import { clearGlazing, shellLining } from './space-shanghai-bund-taiwan-hall-structure';
import { galleryStair } from './space-shanghai-bund-taiwan-hall-gallery';
import { lighting } from './space-shanghai-bund-taiwan-hall-lamps';
import { banking } from './space-shanghai-bund-taiwan-hall-banking';
import { offices } from './space-shanghai-bund-taiwan-hall-offices';

// China Merchants Bank Shanghai Bund Sub-branch, August 2025 restoration.
// ECADI project report and SFAP views of the public hall and upper gallery:
// https://m.thepaper.cn/newsDetail_forward_31964787
// https://www.sohu.com/a/945125996_121123854
// Fit the documented fittings to taiwanBank's street grid. The counter
// spacing, stair dimensions and extent of the public gallery are estimates.
export function bundTaiwanHall(lots: Lot, material: MaterialFactory, font: Font) {
  const k = room(lots, material, font);
  clearGlazing(k);
  shellLining(k);
  galleryStair(k);
  lighting(k);
  banking(k);
  offices(k);
  return k.build();
}
