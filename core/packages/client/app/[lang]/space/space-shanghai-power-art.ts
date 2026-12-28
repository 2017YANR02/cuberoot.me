import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { powerArtKit } from './space-shanghai-power-art-kit';
import { powerArtEntry } from './space-shanghai-power-art-entry';
import { powerArtHall } from './space-shanghai-power-art-hall';
import { powerArtStairs } from './space-shanghai-power-art-stairs';
import { powerArtRoof } from './space-shanghai-power-art-roof';
import { powerArtStack } from './space-shanghai-power-art-stack';

// The Nanshi power station conversion. Tie the two roofs, the chimney
// and the bridge court to a single local origin, with no base-city solids
// cutting through the public rooms. Sources include the TJAD drawings
// and the architect's description of the conversion.
// https://www.archdaily.com/293515/power-station-of-art-original-design-studio
// https://gmqn.caa.edu.cn/info/1023/68551.htm
export function powerArt(lots:Lot, material:MaterialFactory, font:Font) {
  const k=powerArtKit(lots,material,font);
  powerArtEntry(k);
  powerArtHall(k);
  powerArtStairs(k);
  powerArtRoof(k);
  powerArtStack(k);
  return k.group();
}
