import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { dongKit } from './space-shanghai-bund-dongjiadu-kit';
import { dongShaft } from './space-shanghai-bund-dongjiadu-shaft';
import { dongDoor } from './space-shanghai-bund-dongjiadu-door';
import { dongHall } from './space-shanghai-bund-dongjiadu-hall';
import { dongForum } from './space-shanghai-bund-dongjiadu-forum';
import { dongSuite } from './space-shanghai-bund-dongjiadu-suite';

export function bundDongjiadu(lots: Lot, material: MaterialFactory, font: Font) {
  const k=dongKit(lots,material,font);
  dongShaft(k);
  dongDoor(k);
  dongHall(k);
  dongForum(k);
  dongSuite(k);
  return k.complete();
}
