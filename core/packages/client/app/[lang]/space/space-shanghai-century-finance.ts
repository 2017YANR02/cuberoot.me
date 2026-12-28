import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { centuryArcade } from './space-shanghai-century-finance-arcade';
import { centuryCrown } from './space-shanghai-century-finance-crown';
import { centuryKit } from './space-shanghai-century-finance-kit';
import { centuryLobby } from './space-shanghai-century-finance-lobby';
import { centuryOffice } from './space-shanghai-century-finance-office';
import { centuryPavilion } from './space-shanghai-century-finance-pavilion';
import { centuryTower } from './space-shanghai-century-finance-tower';
import type { MaterialFactory } from './space-shanghai-geometry';

export function centuryFinance(lots: Lot, material: MaterialFactory, font: Font) {
  const k = centuryKit(lots, material, font);
  centuryTower(k);
  centuryCrown(k);
  centuryPavilion(k);
  centuryArcade(k);
  centuryLobby(k);
  centuryOffice(k);
  return k.group();
}
