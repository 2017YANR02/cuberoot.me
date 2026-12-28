import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { skyboxKit } from './space-shanghai-sh-tower-skybox-kit';
import { serviceWalk } from './space-shanghai-sh-tower-skybox-walk';
import { cabin } from './space-shanghai-sh-tower-skybox-room';
import { stair } from './space-shanghai-sh-tower-skybox-stair';
import { bridge } from './space-shanghai-sh-tower-skybox-bridge';
import { privateDining } from './space-shanghai-sh-tower-skybox-table';

// An elevated, six-place room is reached from the 121F lift by a coloured
// gallery, an enclosed flight and a small bridge across the service walk.
export function shanghaiSkybox(lots: Lot, material: MaterialFactory, font: Font) {
  const k = skyboxKit(lots, material, font);
  serviceWalk(k);
  stair(k);
  bridge(k);
  cabin(k);
  privateDining(k);
  return k.group();
}
