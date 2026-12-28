import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { skKit } from './space-shanghai-qiantan-sk-kit';
import { tower } from './space-shanghai-qiantan-sk-tower';
import { podium } from './space-shanghai-qiantan-sk-podium';
import { court } from './space-shanghai-qiantan-sk-court';
import { lobby } from './space-shanghai-qiantan-sk-lobby';
import { office } from './space-shanghai-qiantan-sk-office';

// 149 Youcheng Road, Houtan. Replace only way 730921135. The adjacent
// shops, drop-off and planting all lie within the same four street fronts.
// SK's published Zone D plate and building section set the floor layout.
// HanmiGlobal gives 274.95 m to the crown above surrounding grade.
export function qiantanSk(lots: Lot, material: MaterialFactory, font: Font) {
  const k=skKit(lots,material,font);
  tower(k);
  podium(k);
  court(k);
  lobby(k);
  office(k);
  return k.group();
}
