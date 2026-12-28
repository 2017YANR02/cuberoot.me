import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bridgeKit } from './space-shanghai-qichang-bridge-kit';
import { grove } from './space-shanghai-qichang-bridge-grove';
import { span } from './space-shanghai-qichang-bridge-deck';
import { stairs } from './space-shanghai-qichang-bridge-stairs';

// Qichangzhan Ferry, upper crossing only. The passenger concourse, the
// Pujiang Mirror lounge and the waterside gangway are in qichangFerry.
export function qichangBridge(lots:Lot, material:MaterialFactory, _font:Font) {
  const k=bridgeKit(lots,material);
  span(k);
  stairs(k);
  grove(k);
  return k.group();
}
