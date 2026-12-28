import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { lightCourt } from './space-shanghai-new-shanghai-atrium';
import { skyCrown } from './space-shanghai-new-shanghai-crown';
import { arrival } from './space-shanghai-new-shanghai-entrance';
import { newShanghaiKit } from './space-shanghai-new-shanghai-kit';
import { publicLobby } from './space-shanghai-new-shanghai-lobby';
import { highOffice } from './space-shanghai-new-shanghai-office';
import { granitePodium } from './space-shanghai-new-shanghai-podium';
import { steppedShaft } from './space-shanghai-new-shanghai-shaft';

// 360 Pudong South Road, B+H, 1997. The two mapped pieces of relation
// 12981304 have identical ids and heights. A lookup in Lot returns only
// the last piece, so the measured plans are kept together in one frame.
export function newShanghai(lots: Lot, material: MaterialFactory, font: Font) {
  const k = newShanghaiKit(lots, material, font);
  granitePodium(k);
  arrival(k);
  publicLobby(k);
  lightCourt(k);
  steppedShaft(k);
  highOffice(k);
  skyCrown(k);
  return k.build();
}
