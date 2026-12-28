import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { between, block, front, length, localFace, panel, ribbon, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheetMetal } from './space-shanghai-masonry';
import { portico } from './space-bund-regent-ground';
import type { Vec3 } from './space-state';

export const plan = (px: number, py: number): Point => [4 + (px - 540) * .048, -1 + (py - 287) * .048];
export const floorY = (i: number) => 10.75 + 3.55 * i;
export const arrival = localFace(...portico);
export const clubFloor = 12.36;
export const tau = 2 * Math.PI;
export const samples = (n: number, point: (t: number) => Point) =>
  Array.from({ length: n + 1 }, (_, i) => point(i / n));
export function arc(x: number, z: number, r: number, a: number, b: number, n = 8) {
  return samples(n, t => [x + r * Math.cos(a + t * (b - a)), z + r * Math.sin(a + t * (b - a))]);
}
export function cubic(a: Point, b: Point, c: Point, d: Point, n = 8) {
  return samples(n, t => {
    const e = between(b, c, t);
    return between(between(between(a, b, t), e, t), between(e, between(c, d, t), t), t);
  });
}
export function move(face: Face, u: number, out = 0): Face {
  return (x, y, z = 0) => face(u + x, y, z + out);
}

// Offset a CCW contour by intersecting the two incident parallel lines.
// This keeps the metal drip flush with the edge of every curved slab.
export function offset(path: Plan, delta: number): Plan {
  return path.map(([x,z], i) => {
    const a = path[(i + path.length - 1) % path.length], b = path[(i + 1) % path.length];
    const u = length(a,path[i]), v = length(path[i],b);
    const dx = (z-a[1])/u + (b[1]-z)/v, dz = (a[0]-x)/u + (x-b[0])/v;
    const amount = 2 * delta / (dx*dx + dz*dz);
    return [x+dx*amount, z+dz*amount];
  });
}
export type Paint = ReturnType<typeof palette>;
export function palette(finish: ReturnType<typeof block>['finish']) {
  return {
    sources: [] as Array<{at:Vec3;power:number;range:number}>,
    stone: finish('honed granite',0xc3ae90,.065,.68,.042),
    trim: finish('sill returns',0xb39974,.08,.58,.037),
    soffit: finish('stone soffits',0xbba78c,.08,.71,.116),
    gold: finish('champagne anodised',0xc2a16c,.42,.31,.14),
    brass: finish('aged bronze',0x947456,.49,.38,.083),
    frame: finish('bronze frames',0x564840,.46,.34,.041),
    nickel: finish('pale nickel',0xc9bca6,.5,.33,.126),
    black: finish('blackened bronze',0x2b2422,.37,.37,.026),
    reveal: finish('recesses',0x332f2b,.08,.87,.04),
    rear: finish('suite rear walls',0x8b6850,.04,.83,.23),
    panel: finish('opal glass',0xffdfac,.07,.46,.93),
    logo: finish('letter faces',0xfff6e4,.12,.39,2.11),
    lower: curtain(finish('foyer glazing',0x686767,.31,.208,.001),'entrance'),
    room: curtain(finish('guest curtains',0x596369,.24,.32,.001),'room'),
    clear: regentGlass(finish('clear balustrades',0xafc8ca,.22,.175,.001)),
    windows: regentGlass(finish('bronze glass',0x77888c,.34,.19,.001)),
    cascade: finish('falling water',0x434744,.31,.198,.018),
    water: reflectivePool(finish('sign water',0x312d2c,.39,.19,.001)),
    light: finish('opal luminaires',0xffe2b5,.13,.39,1.91),
    warm: finish('linear gold',0xffc56a,.19,.38,1.17),
    led: finish('white leds',0xfff2d7,.11,.34,2.82),
    glow: finish('lit oak',0xe1ac75,.04,.7,.604),
    fabric: finish('ivory voile',0xd5c4ad,.04,.87,.315),
    voile: finish('pearl curtains',0xcec9bd,.034,.867,.012),
    lampshade: finish('backlit sheers',0xe3d6c2,.021,.791,.012),
    slate: finish('slate voile',0x796a5c,.04,.88,.06),
    dark: finish('night shutters',0x3a3530,.05,.78,.058),
    marble: exteriorFinish(finish('ivory marble',0xe7dcc7,.06,.42,.193),'marble'),
    paving: exteriorFinish(finish('travertine path',0xa69780,.07,.79,.16),'terrace'),
    drive: finish('forecourt paving',0x83786d,.085,.75,.164),
    deck: exteriorFinish(finish('teak decking',0xa5896e,.047,.64,.133),'timber'),
    vent: exteriorFinish(finish('bronze screens',0x675746,.42,.52,.099),'louvre'),
    roof: sheetMetal(finish('folded metal',0x847c6c,.26,.55,.027)),
    grille: finish('air handling',0x665e51,.33,.61,.037),
    green: finish('box hedge',0x33462e,.012,.93,.084),
    leaf: finish('clipped foliage',0x475d32,.023,.86,.112),
    spring: finish('boxwood shoots',0x76863f,.028,.628,.162),
    wood: finish('dark walnut',0x684c37,.086,.64,.106),
    cane: finish('terrace cane',0x765034,.071,.567,.107),
    chair: finish('woven leather',0x94664a,.05,.59,.162),
    cushion: finish('linen',0xe5dcc5,.024,.9,.19),
    blue: finish('ink velvet',0x28414c,.024,.77,.144),
    enamel: finish('ceramic',0xf2e8d4,.065,.34,.167),
    rose: finish('rose glass',0x933241,.077,.37,.115),
    piazza: finish('shell limestone',0xb5a690,.061,.784,.122),
    boards: finish('oiled planking',0xa68461,.033,.66,.097),
    silk: finish('ballroom silk',0xcbad97,.066,.72,.274),
    carpet: finish('tidal silk carpet',0xc6bcb1,.026,.91,.268),
    petals: finish('peach petals',0xffba75,.046,.71,.472),
    saffron: finish('saffron roses',0xd87435,.051,.68,.385),
    road: finish('ochre paint',0xe5bc48,.09,.69,.13),
  };
}

// A closed horizontal plate with a much finer contrasting band above and
// below the stone nosing. The top is kept below the finished interior floors.
export function slab(g: CityGeometry, edge: Plan, y: number, depth: number, m: Paint) {
  g.extrude({points: edge}, y-depth,depth-.035,m.soffit);
  const band = offset(edge,.016), lip = offset(edge,.064);
  wall(g,band,y-depth+.033,y-.078,m.stone);
  wall(g,lip,y-depth-.011,y-depth+.041,m.frame);
  wall(g,lip,y-.082,y-.026,m.gold);
  wall(g,lip,y-.026,y-.018,m.brass,edge);
}

// Clear panes are a single glass surface, with physically modelled channels.
// The regular breaks in the cap continue along the curved balconies.
export function rail(g: CityGeometry, path: Plan, y: number, m: Paint, h = 1.1, module = 1.38) {
  for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], w=length(a,b), face=front(a,b);
    const count=Math.ceil(w/module);
    for(let j=0;j<count;j++) {
      const left=between(a,b,(j+.009)/count), right=between(a,b,(j+.991)/count);
      wall(g,[left,right],y+.079,y+h-.028,m.clear,undefined,false);
      if(i===1 || j>0 || i%2===0) {
        panel(g,face,[.027,h-.056,.034],[w*(.5-j/count),y+h/2+.02,0],m.brass);
      }
    }
    panel(g,face,[w+.01,.091,.09],[0,y+.046,0],m.brass);
    panel(g,face,[w+.01,.043,.067],[0,y+h,0],m.nickel);
  }
}

// The river balustrade in the October 2026 guest pictures has a very
// narrow top cap and a wider bronze shelf below, supported from the inside.
// A continuous return avoids seams and overlapping boxes around the bow.
export function balcony(g:CityGeometry,path:Plan,y:number,m:Paint) {
  rail(g,path,y,m,1.142);
  const level=y+.719;
  const edge=(inset:number,height:number):Vec3[]=>path.map(([x,z],i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const q=inset/length(a,b);
    return [x-q*(b[1]-a[1]),height,z+q*(b[0]-a[0])];
  });
  const outside=edge(.012,level),inside=edge(.306,level);
  const bottom=edge(.306,level-.032),back=edge(.012,level-.032);
  ribbon(g,outside,inside,m.nickel);
  ribbon(g,bottom,back,m.frame);
  ribbon(g,back,outside,m.brass);
  ribbon(g,inside,bottom,m.brass);
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],w=length(a,b),face=front(a,b);
    const modules=Math.ceil(w/1.38);
    for(let j=0;j<modules;j++) {
      if(i!==1&&j===0&&i%2===1) continue;
      const post=w*(.5-j/modules);
      panel(g,face,[.051,.622,.058],[post,y+.39,-.038],m.brass);
      panel(g,face,[.051,.039,.206],[post,level-.051,-.133],m.brass);
    }
  }
}

// Round hardware, shadings, planters and table bases share a light polygonal
// profile. Reserve the smoother rims for the pieces seen at walking height.
export function drum(g: CityGeometry, centre: [number,number,number], r: number, h: number,
  finish: THREE.Material, top = r, segments = 12) {
  g.add(new THREE.CylinderGeometry(top,r,h,segments), finish, centre);
}


export function pool(m: Paint,at: Vec3,power: number,range=2.85) {
  m.sources.push({at,power,range});
}

// Tessellate the walking surfaces more finely than the hidden concrete.
// Localised shadows from the flower boxes and chairs are then captured by
// the same visibility bake as the entrance, without using another texture.
export function tileField(g:CityGeometry, f:Face, y:number, material:THREE.Material,
  back:Plan,frontEdge:Plan,pitch:number) {
  const project=(edge:Plan,x:number)=>{
    for(let i=1;i<edge.length;i++) {
      const [u,z]=edge[i-1], [v,w]=edge[i];
      if(x<=v) return z+(w-z)*(x-u)/(v-u);
    }
    return edge.at(-1)![1];
  };
  const knots=Array.from(new Set([...back,...frontEdge].map(p=>p[0]))).sort((a,b)=>a-b);
  const across=[knots[0]];
  for(let i=1;i<knots.length;i++) {
    const dx=knots[i]-knots[i-1],subdivisions=Math.ceil(dx/pitch);
    for(let j=1;j<=subdivisions;j++) across.push(knots[i-1]+dx*j/subdivisions);
  }
  const from=across.map(x=>project(back,x));
  const span=across.map((x,i)=>project(frontEdge,x)-from[i]);
  const rows=Math.ceil(Math.max(...span)/pitch);
  const surface=new THREE.PlaneGeometry(1,1,across.length-1,rows);
  const position=surface.attributes.position;
  for(let j=0;j<=rows;j++) for(let i=0;i<across.length;i++) {
    position.setXYZ(j*across.length+i,...f(across[i],y,from[i]+j*span[i]/rows));
  }
  surface.computeVertexNormals();
  g.add(surface,material);
}
