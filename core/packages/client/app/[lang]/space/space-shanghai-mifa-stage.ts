import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { theatre } from './space-shanghai-mifa-stage-kit';
import { house } from './space-shanghai-mifa-stage-house';
import { stageDeck } from './space-shanghai-mifa-stage-deck';
import { plant } from './space-shanghai-mifa-stage-plant';
import { seating } from './space-shanghai-mifa-stage-seats';

// Theatre only. Way 166110060, the original roof, the tall chimneys and
// the riverside restaurant remain part of the existing shipyard asset.
// https://kkaa.co.jp/project/mifa-1862-shipyard/?language=en
// https://www.sohu.com/a/378952404_120599565
export function mifaStage(lots: Lot, material: MaterialFactory, _font: Font) {
  const k = theatre(lots, material);
  house(k);
  stageDeck(k);
  seating(k);
  plant(k);
  return k.build();
}
