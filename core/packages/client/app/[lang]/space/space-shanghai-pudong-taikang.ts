import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { kit } from './space-shanghai-pudong-taikang-kit';
import { taikangTower } from './space-shanghai-pudong-taikang-tower';
import { taikangArrival } from './space-shanghai-pudong-taikang-arrival';
import { taikangLobby } from './space-shanghai-pudong-taikang-lobby';
import { taikangArcc } from './space-shanghai-pudong-taikang-arcc';
import { taikangSuite } from './space-shanghai-pudong-taikang-suite';

// Pudong Financial Plaza T1, way/899205735. SOM and CTBUH put the
// architectural top 193.5 m above the arrival court, with the uppermost
// occupied floor at 174.5 m. The public floor labels skip several numbers.
export function pudongTaikang(lots:Lot, material:MaterialFactory, font:Font) {
  const model=kit(lots,material,font);
  taikangTower(model);
  taikangArrival(model);
  taikangLobby(model);
  taikangArcc(model);
  taikangSuite(model);
  return model.complete();
}
