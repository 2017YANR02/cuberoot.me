import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { origin } from './space-shanghai-west-grove-tower-plan';
import { Maritime } from './space-shanghai-west-grove-tower-kit';
import { beacon } from './space-shanghai-west-grove-tower-shaft';
import { lattice } from './space-shanghai-west-grove-tower-lattice';
import { square } from './space-shanghai-west-grove-tower-square';

// 41.2 m lookout and its later stainless steel magnolia envelope.
// https://www.westbund.com/cn/index/NEWS-CENTER/1-5.html
// https://sghexport.shobserver.com/html/toutiao/2020/09/12/261206.html
export function westGroveTower(lots:Lot,material:MaterialFactory,font:Font) {
  const name='West Bund maritime lookout';
  const site=block(name,origin,lots,material);
  const p=new Maritime(material,font,name);
  beacon(p,site.outline(299035402));
  lattice(p);
  square(p);
  return site.group().add(...p.finish().children.slice());
}
