import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import { streetKit } from './space-shanghai-bund-magnolia-street-kit';
import { streetGround } from './space-shanghai-bund-magnolia-street-ground';
import { streetPlanting } from './space-shanghai-bund-magnolia-street-planting';
import { streetFurniture } from './space-shanghai-bund-magnolia-street-furniture';

function build(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[],north:boolean) {
  const k=streetKit(lots,material,font,roads,north);
  streetGround(k);
  streetPlanting(k);
  streetFurniture(k);
  return k.finishStreet();
}

export function bundMagnoliaStreet(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  return build(lots,material,font,roads,false);
}
export function bundMagnoliaNorth(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  return build(lots,material,font,roads,true);
}
