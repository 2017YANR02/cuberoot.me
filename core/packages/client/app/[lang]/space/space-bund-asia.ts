import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { asiaMasonry, bevel, coping, each, rect, sides, type Yard } from './space-bund-asia-masonry';
import { cornerWindows, sash, streetWalls } from './space-bund-asia-street';
import { portico } from './space-bund-asia-portico';
import { loggia } from './space-bund-asia-loggia';
import { cornices, roof } from './space-bund-asia-roof';
import { forecourt } from './space-bund-asia-forecourt';

// The street elevations face Zhongshan East 1st Road and East Yan'an
// Road. The two narrow service elevations use quieter punched openings.
// Their spacing and that of the rooftop equipment are estimates.
function serviceWall(k: Yard, { f, half }: Yard['north'], north: boolean) {
  const {m,box,skin} = k;
  const rows = [[1.13,3.553],[5.172,7.431],[9.642,11.838],[13.779,15.966],
    [17.521,19.257],[21.532,23.561],[25.352,27.283]];
  const openings: Plan[] = [];
  const x0 = -half+2.54, dx = (2*half-5.08)/10;
  for (const [i,[lo,hi]] of rows.entries()) {
    for (const j of each(11)) {
      if (north && (j===3 || (j>0 && j<4 && i<4))) continue;
      const x=x0+j*dx;
      const stair = north ? j===0||j===6 : j===2;
      const w = stair?1.038:1.659, sill = lo+(stair?.347:0);
      openings.push(rect(x,sill,hi,w));
      const glass = (j*7+i*3+(north?9:4))%11;
      // The third-floor reception also opens onto the west stair window.
      const gallery = (i===1 || i===2) && (north ? j===0 : j>=(i===2?2:3));
      const fill = glass===0 ? m.lit : glass<4 ? m.blue : m.cool;
      sash(k,f,x,sill,hi,w,-.219,gallery ? null : fill,stair?2:3,3);
      box(f,x,sill-.074,-.049,w+.213,.153,.437,m.cut);
    }
  }
  skin(f,rect(0,-.26,29.8,2*half),openings,0,.227,m.stucco,m.shade);
  const length=2*half-(north?.081:0);
  box(f,0,.278,.063,length,1.046,.171,m.granite);
  for (const [y,h] of [[4.166,.117],[12.572,.084],[16.431,.106],[24.028,.132],[27.86,.179]]) {
    box(f,0,y,.049,length,h,.129,m.limestone);
  }
  for (const i of (north?[0,3,7]:[1,5,9])) {
    const x=x0+(i+.5)*dx;
    box(f,x,14.317,.036,.722,28.779,.124,m.limestone);
    for (const [base,top] of [[.43,8.641],[9.05,19.95],[20.56,28.615]]) {
      const u=x+.56;
      k.turn(f,u,base,.134,[[.092,0],[.092,top-base]],m.zinc,8);
      for (let y=base+.154;y<top;y+=2.623) box(f,u,y,.113,.241,.063,.261,m.zinc);
    }
  }
}

// Both streets have an illuminated gallery. Split the city's six-light
// pool between them and aim the high lights back under the main cornice.
function galleryLights(k: Yard) {
  const lamps=[k.east,k.south].flatMap(({f,half})=>[
    ...sides.map(side=>({
      position:f(side*half*.557,4.956,11.381), target:f(side*half*.503,14.123,.183),
      color:[1,.754,.539], intensity:455, distance:37.75, angle:.935, penumbra:.844,
    })),
    {
      position:f(0,18.892,6.617), target:f(0,26.923,-.813),
      color:[1,.712,.485], intensity:376, distance:20.85, angle:.871, penumbra:.74,
    },
  ]);
  return { width:k.east.half*2+bevel, height:coping, centre:k.corner.f(0,13.2,-13.1), lamps };
}

// 1916 McBain / Asia Building. The public map retains a former tenant's
// name and a level-derived height, so only its footprint sets the frame.
// Street details follow the 2026 Jiushi Art Museum conversion by gmp.
export function asiaBuilding(lots: Lot, material: MaterialFactory, font: Font) {
  const k=asiaMasonry(lots,material,font);
  for (const edge of [k.east,k.south]) {
    const river=edge===k.east;
    streetWalls(k,edge,river);
    loggia(k,edge.f,river);
    portico(k,edge.f,river);
  }
  cornerWindows(k);
  serviceWall(k,k.west,false);
  serviceWall(k,k.north,true);
  cornices(k);
  roof(k);
  forecourt(k);
  const group=k.group();
  group.userData.facadeLighting=galleryLights(k);
  return group;
}
