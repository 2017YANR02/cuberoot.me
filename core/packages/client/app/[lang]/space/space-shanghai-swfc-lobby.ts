import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { swfcYaw } from './space-shanghai-swfc-suite-windows';
import { cos, floor, front, originY, originZ, sin } from './space-shanghai-swfc-lobby-kit';
import { envelope } from './space-shanghai-swfc-lobby-envelope';
import { gallery } from './space-shanghai-swfc-lobby-gallery';
import { seating } from './space-shanghai-swfc-lobby-seating';
import { hostTable, pantry } from './space-shanghai-swfc-lobby-tea';
import { cabinetFigures, florals } from './space-shanghai-swfc-lobby-botanicals';

/** Park Hyatt Shanghai. The 87F Living Room faces the Jin Mao crown.
 * The lounge is two steps above the long reception gallery. Section
 * heights and bay assignments are estimates within the existing SWFC.
 * https://www.hyatt.com/park-hyatt/zh-CN/shaph-park-hyatt-shanghai/dining
 * https://theluxurytravelexpert.com/hotel-review-park-hyatt-shanghai-china/
 */
export function swfcSkyLobby(lots: Lot, material: MaterialFactory, font: Font) {
  // Use the established lobby lighting band in object coordinates. The
  // group translates to 87F while its vertices carry the SWFC rotation.
  const site = block('Park Hyatt Shanghai 87F Living Room',
    [371 + front*sin,1871 + front*cos - originZ],lots,material);
  site.g.group.position.y += floor-originY;
  const k=studio(site);
  const {m} = k;
  m.shale = site.finish('Recessed blue spandrels',0x668199,.31,.272,.001);
  m.grey = regentFinish(site.finish('Taupe silk',0xa49180,0,.8,.39),'linen');
  m.washed = regentFinish(site.finish('Parchment panels',0xd8c9b4,.07,.44,.4),'solid');
  m.plaster = regentFinish(site.finish('Satin soffit',0xe9dfcf,.09,.28,.4),'solid');
  m.walnut = regentFinish(site.finish('Polished chestnut',0x694237,.075,.29,.34),'walnut');
  m.oak = regentFinish(site.finish('Oiled timber',0x905337,.065,.256,.38),'oak');
  m.rug = regentFinish(site.finish('Cocoa carpet',0x765859,0,.919,.442),'cloth');
  m.boucle = regentFinish(site.finish('Oatmeal slipcovers',0xd8cebc,0,.77,.39),'cloth');
  m.ochre = regentFinish(site.finish('Saddle leather',0xae6543,.04,.413,.32),'velvet');
  m.silver = regentFinish(site.finish('Satin nickel',0xb9b6b0,.48,.27,.351),'metal');
  m.petal = regentFinish(site.finish('Cherry blossom',0xea9c9b,0,.73,.46),'peony');
  m.shell = regentFinish(site.finish('Honed limestone',0xd0bda7,.028,.486,.39),'linen');
  m.wenge = regentFinish(site.finish('Smoked ash',0x423733,.085,.314,.294),'walnut');
  m.piano = regentFinish(site.finish('Black lacquer',0x342c2a,.108,.191,.284),'solid');
  m.pearl = regentFinish(site.finish('Porcelain petals',0xfff8ed,0,.6,.41),'cloth');
  m.leaf = regentFinish(site.finish('Spring foliage',0x82904d,0,.72,.45),'solid');
  m.spa = regentFinish(site.finish('Lift hall mirror',0xc2b8aa,.852,.153,.092),'spa');
  m.leaf.side = m.petal.side = m.pearl.side = THREE.DoubleSide;
  k.place(0,originY,originZ,-swfcYaw,()=>{
    envelope(k);
    gallery(k,font);
    seating(k);
    hostTable(k);
    pantry(k);
    florals(k);
    cabinetFigures(k);
  });
  const group = site.group();
  bakeInterior(group,k.sources);
  return group;
}
