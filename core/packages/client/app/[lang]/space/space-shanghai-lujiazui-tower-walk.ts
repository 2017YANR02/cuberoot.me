import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { walkKit } from './space-shanghai-lujiazui-tower-walk-kit';
import { signs } from './space-shanghai-lujiazui-tower-walk-signs';
import { street } from './space-shanghai-lujiazui-tower-walk-street';
import { terrace } from './space-shanghai-lujiazui-tower-walk-terrace';

// Huayuanshiqiao Road at Dongtai Road. The lot gardens, their existing
// entrances and the elevated Century Walkway remain separate sites.
export function lujiazuiTowerWalk(lots:Lot,material:MaterialFactory,font:Font) {
  const site=walkKit(lots,material,font);
  street(site);
  terrace(site);
  signs(site);
  return site.group();
}
