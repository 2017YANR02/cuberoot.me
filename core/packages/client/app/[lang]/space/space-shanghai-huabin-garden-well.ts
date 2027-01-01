import { lawn, walks } from './space-shanghai-huabin-garden-paths';
import {
  northernWell, wellBands, wellFloor, wellInset, wellLink, wellPoint, wellSquare, wellSurfaces,
  wellTrees, wellYaw,
} from './space-shanghai-huabin-garden-well-plan';
import { contains } from './space-shanghai-sightlines';
import { leaf, type Plants } from './space-xuhui-botany';
import { offset, ring } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { pathDistance } from './space-xuhui-survey';

// Keep the square inserts entirely on the pale paving, including the
// clipped ends against the two darker pairs of bands.
export function northernSquare(p:Plot) {
  for(const {key,points,level} of wellSurfaces) p.slab(key,points,lawn-.048,level);
  const half=.268;
  for(let i=-3;i<=3;i++) for(let j=-5;j<=3;j++){
    const u=1.594*i,v=1.592*j;
    if(Math.hypot(u,v)<2.54) continue;
    const points=[-half,half].flatMap(dx=>[-half,half].map(dz=>wellPoint(u+dx,v+dz)));
    if(!points.every(pt=>contains(wellInset,...pt))) continue;
    if(wellBands.some(band=>points.some(pt=>contains(band,...pt)))) continue;
    const [x,z]=wellPoint(u,v);
    p.box('seat',x,wellFloor+.002,z,half*2,.009,half*2,wellYaw);
  }
}

// In the oblique image the green centre ends below the crowns at the
// edge of the square. Leave an open view from both brick paths.
export function northernBed(plants:Plants,y:number) {
  const [x,z]=northernWell;
  plants.bush(x,y,z,.755,.847);
  for(const [i,[u,v]] of ring(x,z,.673,7).entries())
    plants.bush(u,y,v,.497,.593+.126*Math.sin(i*2.74),i===1);
}

export function wellGrove(p:Plot,plants:Plants) {
  for(const [i,{pt:[x,z],h,r}] of wellTrees.entries()) {
    plants.tree(i===3?'lime':i===1?'plane':'camphor',x,lawn,z,h,r);
    for(let j=0;j<5;j++) {
      const [a,b]=offset(x,z,j*1.26+i,1.04+.241*p.random(),0);
      if([walks[9],walks[14],walks[15],wellLink].some(path=>pathDistance(a,b,path)<2.07)) continue;
      if(pathDistance(a,b,[...wellSquare,wellSquare[0]])<1.13 || contains(wellSquare,a,b)) continue;
      plants.tuft(j%2?leaf.privet:leaf.silver,a,lawn,b,1.31,.536+.341*p.random(),4,.182);
    }
  }
  // Two clipped bushes beside the projecting stone at the east path.
  for(const v of [.214,2.184]) {
    const [x,z]=wellPoint(6.026,v);
    plants.bush(x,lawn,z,.542,.78);
  }
}
