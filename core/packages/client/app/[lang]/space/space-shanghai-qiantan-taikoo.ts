import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { taikooSite } from './space-shanghai-qiantan-taikoo-kit';
import { stoneArcade } from './space-shanghai-qiantan-taikoo-arcade';
import { stoneGarden } from './space-shanghai-qiantan-taikoo-garden';
import { stoneLanes } from './space-shanghai-qiantan-taikoo-lanes';

// South of the central green. The surveyed plan resolves the three coarse
// OSM envelopes into separate shops and open alleys at street level.
export function qiantanTaikooStone(lots: Lot, material: MaterialFactory, font: Font) {
  const k=taikooSite(lots, material, font);
  stoneLanes(k);
  stoneArcade(k);
  stoneGarden(k);
  return k.group();
}
