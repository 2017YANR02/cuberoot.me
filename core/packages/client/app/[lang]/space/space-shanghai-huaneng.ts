import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { crown } from './space-shanghai-huaneng-crown';
import { huanengKit } from './space-shanghai-huaneng-kit';
import { entryHall } from './space-shanghai-huaneng-lobby';
import { offices } from './space-shanghai-huaneng-office';
import { rooftopPitch } from './space-shanghai-huaneng-pitch';
import { podium } from './space-shanghai-huaneng-podium';
import { shaft } from './space-shanghai-huaneng-shaft';

// 958 Lujiazui Ring Road. Both parts of relation/12981302 are replaced
// together. The five-storey podium carries a small rooftop football pitch.
// Interior room dimensions and the office fit-out are photo-based estimates.
export function huanengTower(lots: Lot, material: MaterialFactory, font: Font) {
  const k = huanengKit(lots, material, font);
  podium(k);
  entryHall(k);
  rooftopPitch(k);
  shaft(k);
  offices(k);
  crown(k);
  return k.group();
}
