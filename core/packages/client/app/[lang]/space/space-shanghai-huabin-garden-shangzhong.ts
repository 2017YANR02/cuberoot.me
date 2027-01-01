import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, length } from './space-shanghai-block';
import { branchFurniture } from './space-shanghai-huabin-garden-branch';
import { eastKerbs, eastPaving } from './space-shanghai-huabin-garden-junction-plan';
import { medianTower } from './space-shanghai-huabin-garden-louvres';
import { junctionDetails } from './space-shanghai-huabin-garden-markings';
import { shangzhongPortals } from './space-shanghai-huabin-garden-portal';
import { towerPlanting } from './space-shanghai-huabin-garden-portal-plan';
import {
  approaches, island, returnCoping, southReturn, streetGroves,
} from './space-shanghai-huabin-garden-shangzhong-plan';
import { bankLanding, bankSlopes, bankUpstand, bridgeSill, northQuay } from './space-shanghai-huabin-garden-shore-plan';
import { flagsY, kerbFaces, kerbs, ramps, refugeBed } from './space-shanghai-huabin-garden-sidewalks';
import { huabinRiverWest } from './space-shanghai-huabin-street-longwu-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import { contains } from './space-shanghai-sightlines';
import { leaf, Plants } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading, pathDistance } from './space-xuhui-survey';

// Only the outer bearing and end walls can be seen from the west.
// Retain the existing footway, rail posts and actual Longwu deck levels.
function abutment(p:Plot) {
  const side=[...bridgeSill,northQuay[northQuay.length-1]];
  p.line('dark',side,-.875,.284,.746);
  p.line('stone',side,-.526,.302,.096);
  for(const [x,z] of [side[0],side[2]]) p.box('stone',x,-.72,z,.47,.562,.58,-.071);
  p.slab('stone',returnCoping,-1.18,-.415);
  p.slab('flags',bankLanding,-.812,-.647);
  for(const h of [-.232,-.071,.094,.261]) p.line('steel',southReturn,h,.04);
  p.line('curb',southReturn,.437,.103,.118);
  const [a,b]=southReturn,angle=heading(a,b),n=Math.ceil(length(a,b)/2.67);
  for(let i=0;i<n;i++) {
    const [x,z]=between(a,b,i/n);
    p.box('curb',x,.05,z,.192,1.04,.218,angle);
    p.box('curb',x,.555,z,.244,.109,.263,angle);
  }
}

function verge(p:Plot,plants:Plants) {
  p.line('stone',refugeBed,-.547,.155,.145,true);
  const bed=[...refugeBed,refugeBed[0]];
  for(let x=-5067;x<-5056;x+=1.2)for(let z=12094;z<12105;z+=1.24) {
    if(contains(refugeBed,x,z)&&pathDistance(x,z,bed)>.94)
      plants.tuft(x<-5064?leaf.spiraea:leaf.privet,x,-.533,z,1.97,.55+.1*p.random(),4,.173);
  }
  p.line('stone',island,-.569,.237,.142,true);
  const edge=[...island,island[0]];
  // Repeated small groups are visible at the narrow eastern end of
  // the median. The wider western end has scattered trees and grass.
  for(let i=0;i<91;i++){
    const t=i/90;
    const [x,z]=between([-5197.1,12155.26],[-5092.45,12109.2],t);
    for(const sign of [-1,1]) {
      const u=x+.41*sign,v=z+sign*(1.2+.94*Math.sin(i*.39))-.93*Math.sin(i*.13);
      if(!contains(island,u,v)||contains(towerPlanting,u,v)||pathDistance(u,v,edge)<1.04)continue;
      plants.tuft(i%11<3?leaf.spiraea:leaf.privet,u,-.573,v,2.46,
        .6+p.random()*.37+.23*Math.sin(i*.4),4,.233);
    }
  }
  for (const [i,{pt:[x,z],y}] of streetGroves.entries()) {
    for(let j=0;j<3;j++) {
      const u=x+(j-1)*1.63,v=z-(j-1)*.74+p.random()-.5;
      const base=approaches.find(p=>p.y===y && contains(p.points,u,v));
      if(base && pathDistance(u,v,[...base.points,base.points[0]])>.94)
        plants.tuft(i%7===0?leaf.spiraea:leaf.privet,u,y,v,2.56,.62+.54*p.random(),4,.22);
    }
  }
  for(const i of [1,2]) {
    const a=huabinRiverWest[i],b=huabinRiverWest[i+1],yaw=heading(a,b),span=length(a,b);
    for(let u=.39;u<span-.34;u+=.93) {
      const [x,z]=offset(...a,yaw,u,1.19+.22*Math.sin(u*1.14));
      plants.tuft(u<4?leaf.spiraea:leaf.privet,x,-.618,z,1.54,.63+.24*p.random(),5,.143);
      if(u%4>1.38) {
        const [q,t]=offset(...a,yaw,u+.24,2.44+.17*p.random());
        plants.tuft(leaf.privet,q,-.686,t,1.97,.816+.34*p.random(),4,.174);
      }
    }
  }
}

function roadMaterials(p:Plot) {
  p.surface('stone','concrete',0x807f78,.03,.86,.012);
  p.surface('curb','concrete',0xc3c2b8,.033,.81,.032);
  p.paint('white',0xd4d4c8,.032,.79,.073);
  p.paint('dark',0x444947,.08,.89,.006);
  p.paint('steel',0x959c9a,.48,.42,.042);
  p.paint('asphalt-base',0x414746,.025,.93,.001);
  p.paint('lamp',0xffebbf,.05,.47,2.3);
}

export function shangzhongTower(p:Plot) {
  const plants=new Plants(p);
  roadMaterials(p);
  shangzhongPortals(p,plants);
  medianTower(p,plants);
  plants.flush();
}

export function shangzhong(p:Plot,font:Font) {
  const {plants,tree}=streetTrees(p);
  roadMaterials(p);
  p.surface('flags','pavers',0xc3bdac,.042,.809,.026);
  p.surface('cycle','asphalt',0x555759,.025,.93,.026);
  p.surface('grass','turf',0x637c47,0,.95,.007);
  p.surface('verge','verge',0x848354,0,.95,.006);
  p.surface('sand','verge',0xa09473,0,.95,.005);
  p.surface('median','concrete',0xa2a19a,.03,.82,.023);
  for(const {finish,points,y} of approaches) p.slab(finish,points,-.861,y);
  for(const face of ramps) p.tri('flags',...face);
  for(const face of bankSlopes) p.tri('grass',...face);
  for(const face of bankUpstand) p.tri('curb',...face);
  for(const {face,finish} of eastPaving) p.tri(finish,...face);
  for(const face of eastKerbs) p.tri('curb',...face);
  for(const face of kerbFaces) p.tri('curb',...face);
  for(const line of kerbs) p.strip('curb',line,flagsY+.006,.142);
  junctionDetails(p,plants);
  branchFurniture(p,plants,font);
  for(const {pt:[x,z],h,r,y} of streetGroves) tree([x,y,z],h,r,5);
  abutment(p);
  verge(p,plants);
  plants.flush();
}
