import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { jiushiAnnex } from './space-shanghai-bund-jiushi-annex';
import { jiushiArrival } from './space-shanghai-bund-jiushi-arrival';
import { jiushiGardens } from './space-shanghai-bund-jiushi-gardens';
import { jiushiKit } from './space-shanghai-bund-jiushi-kit';
import { jiushiLobby } from './space-shanghai-bund-jiushi-lobby';
import { jiushiShell } from './space-shanghai-bund-jiushi-shell';
import type { MaterialFactory } from './space-shanghai-geometry';

// 28 Zhongshan Nan Lu. Foster + Partners' curved headquarters and its
// six-storey companion share a court. The tower is 168 m to the crown,
// not the floor-count height inferred for way/206160228.
export function bundJiushi(lots: Lot, material: MaterialFactory, font: Font) {
  const k = jiushiKit(lots,material,font);
  jiushiShell(k);
  jiushiArrival(k);
  jiushiLobby(k);
  jiushiGardens(k);
  jiushiAnnex(k);
  return k.build();
}
