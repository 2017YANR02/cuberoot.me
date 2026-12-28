import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { pubinSite } from './space-shanghai-pudong-pubin-kit';
import { streetWalls, gate } from './space-shanghai-pudong-pubin-facades';
import { castleRoof, arrival } from './space-shanghai-pudong-pubin-roof';
import { hall } from './space-shanghai-pudong-pubin-hall';
import { atrium } from './space-shanghai-pudong-pubin-atrium';

export function pudongPubin(lots: Lot, material: MaterialFactory, font: Font) {
  const k = pubinSite(lots, material, font);
  streetWalls(k);
  gate(k);
  castleRoof(k);
  arrival(k);
  hall(k);
  atrium(k);
  return k.build();
}
