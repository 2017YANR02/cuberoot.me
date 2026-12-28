import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { swfcYaw } from './space-shanghai-swfc-suite-windows';
import { arenaFloor } from './space-shanghai-swfc-deck-plan';
import { arena } from './space-shanghai-swfc-deck-arena';
import { cafe } from './space-shanghai-swfc-deck-cafe';

// Shanghai World Financial Center. The operator's plan puts the 27.5 × 27 m
// Sky Arena between lift halls. SKY94 recalls the early visitor fit-out.
// https://www.swfc-shanghai.com/space_leasing_ob.php?l=en
// https://www.swfc-shanghai.com/about/press/newsletter/en/201006.html
// Avoid replacing either of the two glazed bridges or their authored lights.
export function swfcDeck(lots: Lot, material: MaterialFactory, font: Font) {
  const originY=.18;
  const site=block('SWFC 94F Sky Arena',[371,1871],lots,material);
  site.g.group.position.y += arenaFloor-originY;
  const k=studio(site), {m}=k;
  m.washed=regentFinish(site.finish('Unpolished silver piers',0xadb4b6,.29,.44,.37),'metal');
  m.grey=regentFinish(site.finish('Fluted inserts',0x939da1,.24,.53,.34),'solid');
  m.silver=regentFinish(site.finish('Satin frames',0xc4ccd0,.58,.274,.32),'metal');
  m.plaster=regentFinish(site.finish('Acoustic linings',0xe0e3e3,.076,.54,.38),'solid');
  m.smoke=regentFinish(site.finish('Steel fittings',0x454950,.36,.294,.24),'solid');
  m.shale=regentFinish(site.finish('Graphite shells',0x3c414a,.125,.49,.26),'solid');
  m.rug=regentFinish(site.finish('Slate carpet tiles',0x88848a,.018,.88,.408),'rug');
  m.cabernet=regentFinish(site.finish('Club leather',0x413038,.057,.495,.315),'velvet');
  m.ochre=regentFinish(site.finish('Mulberry floor',0x68445b,.01,.921,.37),'cloth');
  m.piano=regentFinish(site.finish('Piano lacquer',0x232127,.166,.18,.297),'solid');
  m.silk=regentFinish(site.finish('Gathered gauze',0x777778,0,.78,.295),'linen');
  m.silk.transparent=true;
  m.silk.opacity=.43;
  m.silk.depthWrite=false;
  m.silk.side=m.leaf.side=m.olive.side=THREE.DoubleSide;
  m.glow=regentFinish(site.finish('Opal lenses',0xfff0d5,.049,.38,.83),'shade');
  m.petal=regentFinish(site.finish('Berry glaze',0xc95779,.032,.28,.56),'solid');
  k.place(0,originY,0,0,()=>{
    arena(k,font);
    cafe(k,font);
  });
  const result=site.group();
  // Bake before rotating so the visibility lattice hugs this floor. The
  // exported group has translation only and every delivery shares its yaw.
  bakeInterior(result,k.sources);
  for (const mesh of result.children as THREE.Mesh[]) {
    mesh.geometry.rotateY(swfcYaw);
    if (mesh.material===m.silk) mesh.castShadow=false;
  }
  return result;
}
