import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { shoreKit } from './space-shanghai-long-shore-kit';
import { gardens } from './space-shanghai-long-shore-gardens';
import { quay } from './space-shanghai-long-shore-quay';
import { skywalk } from './space-shanghai-long-shore-walk';
import { unloader } from './space-shanghai-long-shore-unloaders';
import { pavilion } from './space-shanghai-long-shore-pavilion';
import { climbing } from './space-shanghai-long-shore-climb';

// West Bund, Beipiao Wharf. The grounds and converted machinery have
// different extents and are culled independently. Long Museum owns the
// rectangular inner apron, the hopper and the rails immediately below it.
// https://www.gooood.cn/gooood-idea-48.htm
// https://www.thepaper.cn/newsDetail_forward_10412362
export function longShore(lots:Lot, material:MaterialFactory, font:Font) {
  const q=shoreKit(lots,material,font,false);
  quay(q);
  gardens(q);
  return q.assemble();
}

export function longWharf(lots:Lot, material:MaterialFactory, font:Font) {
  const q=shoreKit(lots,material,font,true);
  skywalk(q);
  unloader(q,true);
  unloader(q,false);
  pavilion(q);
  climbing(q);
  return q.assemble();
}
