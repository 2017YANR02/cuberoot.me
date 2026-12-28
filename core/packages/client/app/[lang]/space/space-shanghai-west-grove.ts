import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Grove } from './space-shanghai-west-grove-kit';
import { anchor } from './space-shanghai-west-grove-survey';
import { terraces } from './space-shanghai-west-grove-terraces';
import { gardens } from './space-shanghai-west-grove-gardens';
import { quay } from './space-shanghai-west-grove-quay';

// Beipiao Wharf to Longhua Creek. Xuhui Riverside Management Office
// aerial photos, including the isolated tidal pockets and the north plaza.
// https://sghexport.shobserver.com/html/toutiao/2020/09/12/261206.html
export function westGrove(lots:Lot, material:MaterialFactory, font:Font) {
  const site=block('Longhua north bank',anchor,lots,material);
  const p=new Grove(material,font);
  terraces(p);
  quay(p);
  gardens(p);
  return site.group().add(...p.finish().children.slice());
}
