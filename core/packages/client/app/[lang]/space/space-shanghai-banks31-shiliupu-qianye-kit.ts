import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Lot } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Members } from './space-shanghai-tower-members';
import { foundationBottom, office } from './space-shanghai-banks31-shiliupu-kit';
import { qianyeAxis, type Room } from './space-shanghai-banks31-shiliupu-qianye-plan';

export const floor = -.063;
export const spring = 2.576;
export const outerDoor = 4.194;

export function hall(lots: Lot, factory: MaterialFactory, font: Font) {
  const [x, z, angle] = qianyeAxis;
  const k = office('Hu Wensui Art Museum', [x, z], lots, factory, font, 0x7f807d, 0x535353);
  const { add, finish } = k;
  const f = localFace(0, 0, angle);
  const white = add(finish('Lime wash', 0xe2dfd5, .032, .86, .091));
  const grey = add(exteriorFinish(finish('Dressed stone', 0x93918a, .037, .787, .064), 'dash'));
  const tile = add(finish('Burnished tile', 0x383a3d, .134, .548, .052));
  const ridge = add(finish('Clay rolls', 0x5d6061, .128, .633, .049));
  const wood = add(exteriorFinish(finish('Rosewood frames', 0x663b2f, .063, .546, .098), 'timber'));
  const gold = add(finish('Brushed gold', 0xdca85c, .445, .444, .37));
  const mat = add(finish('Bamboo blinds', 0xa58055, .062, .684, .255));
  const paper = add(finish('Mounting silk', 0xded2b8, .04, .67, .165));
  const ink = k.dark, warm = k.warm, floorStone = k.pier, glass = k.lobby;

  function room([lo, hi, north, south, y]: Room, m = white) {
    box(f, m, (lo + hi) / 2, (foundationBottom + y) / 2, (north + south) / 2,
      hi - lo, y - foundationBottom, south - north);
  }
  function slab(a: number, b: number, x: number, w: number, height: number, m: Members) {
    k.pavingBlock(f, m, x, height, (a + b) / 2, w, Math.abs(b - a));
  }
  return { ...k, f, room, slab, white, grey, tile, ridge, wood, gold, mat, paper, ink, warm, floorStone, glass };
}
export type Hall = ReturnType<typeof hall>;
