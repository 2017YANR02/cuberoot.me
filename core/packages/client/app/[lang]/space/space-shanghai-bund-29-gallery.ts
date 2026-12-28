import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bankFootprint } from './space-bund-indochine-service';
import { galleryKit, level } from './space-shanghai-bund-29-gallery-kit';
import { galleryRoom } from './space-shanghai-bund-29-gallery-walls';
import { glassVault } from './space-shanghai-bund-29-gallery-vault';
import { reception } from './space-shanghai-bund-29-gallery-desk';
import { lounges } from './space-shanghai-bund-29-gallery-seats';
import { greenery } from './space-shanghai-bund-29-gallery-plants';

// Private reception on the top floor of the former Banque de l'Indochine.
// The 2017 interior designer's photograph faces the west doors. The 2025
// study visit looks the other way: the river flag is visible over the desk.
// https://www.sohu.com/a/210117851_659034
// https://www.thepaper.cn/newsDetail_forward_31221791
export function bund29Gallery(lots:Lot,material:MaterialFactory,font:Font) {
  const way=177930859;
  const lot=lots.get('way/'+way);
  if(!lot || lot.points.length!==9)throw Error('Check Bund 29 west wing and street alignment');
  const anchor=between(lot.points[7],lot.points[6],.5);
  const site=block('Bund 29 upper gallery',anchor,lots,material);
  const {east,width,depth}=bankFootprint(site.outline(way));
  if(Math.abs(width-22.204)>.09 || Math.abs(depth-33.205)>.09)
    throw Error('Check Bund 29 skylight and third-floor clearances');
  site.g.group.position.y=-.44;
  const frame:Face=(x,y,d=0)=>east(-x,level+y,-d);
  const k=galleryKit(site,font);
  galleryRoom(k,frame);
  glassVault(k,frame);
  reception(k,frame);
  lounges(k,frame);
  greenery(k,frame);
  return site.group();
}
