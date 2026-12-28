import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shuyinKit } from './space-shanghai-bund-shuyin-kit';
import { precinct, southernHalls } from './space-shanghai-bund-shuyin-halls';
import { innerCourt } from './space-shanghai-bund-shuyin-courts';
import { easternGarden } from './space-shanghai-bund-shuyin-garden';
import { gardenPlanting } from './space-shanghai-bund-shuyin-greens';

// No. 77 Tiandeng Lane. A historical reading of the compound before
// emergency protection, guided by the Royal Danish Academy's 1999 survey.
export function bundShuyin(lots:Lot, material:MaterialFactory, font:Font) {
  const k=shuyinKit(lots,material,font);
  precinct(k);
  innerCourt(k);
  southernHalls(k);
  easternGarden(k);
  gardenPlanting(k);
  return k.group();
}
