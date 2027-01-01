import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Park paths descend to -.64 while still in water (-.5). Keep
// their surveyed centre lines and turn each low crossing into a level
// stone deck with short ramps on dry land. The bridge uses world Y,
// parkGrade is local to a block whose base is -.65.
const base = -.64;
export const parkGrade = .026;
const towards = ([x,z]: Point, [u,v]: Point, length:number): Point => {
  const k=length/Math.hypot(u-x,v-z);
  return [x+(u-x)*k,z+(v-z)*k];
};
type Approach = { entry?:number; exit?:number; endRun?:number; pathHalf?:number };
export function gardenSpan(grade:number, half:number, points:Plan, before:Point, after:Point,
  {entry=base,exit=base,endRun=5.531,pathHalf=1.07}:Approach={}) {
  const a=points[0], b=points[points.length-1];
  const start=towards(a,before,5.531), end=towards(b,after,endRun);
  // Keep the same elevation just beyond the endpoints, where the road
  // index includes a rounded lip for the pedestrian capsule.
  const forward: Plan = [start,towards(a,before,.872),...points,towards(b,after,.872),end];
  const width=(i:number)=>i===0 || i===forward.length-1 ? pathHalf : half;
  const section=forward.map((centre,i)=>({
    centre,left:offsetPoint(forward,i,-width(i)),right:offsetPoint(forward,i,width(i)),
    y:i===0 ? entry : i===forward.length-1 ? exit : grade,
  }));
  const barriers:Plan[]=[],rails:Plan[]=[];
  for(const side of [-1,1]) {
    const rail=forward.map((_,i)=>offsetPoint(forward,i,side*(width(i)-.132)));
    rails.push(rail);
    const outer=forward.map((_,i)=>offsetPoint(forward,i,side*(width(i)-.045)));
    const inner=forward.map((_,i)=>offsetPoint(forward,i,side*(width(i)-.219)));
    barriers.push([...outer,...inner.reverse(),outer[0]]);
  }
  return {points,grade,section,barriers,rails};
}

export type GardenSpan = Pick<ReturnType<typeof gardenSpan>, 'section'|'rails'>;
const crossing = (way:number, ...args:Parameters<typeof gardenSpan>) => ({way,...gardenSpan(...args)});

export function gardenWorld({origin:[u,v],yaw}: {origin:Point; yaw:number}, plan:Plan): Plan {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return plan.map(([x,z])=>[u+c*x+s*z,v-s*x+c*z]);
}

const zigzag=crossing(152856052,-.112,1.215,[[-5711,11791.6],[-5704,11787.1],[-5705.6,11785.6],
  [-5702.2,11783.7],[-5703.5,11782],[-5698.4,11778.9]],[-5716.1,11794.8],[-5694.1,11775.3],{exit:parkGrade-.65});
export const pondLanding=zigzag.section[zigzag.section.length-1];

// Cross Zhangjiatang Creek along the axis of the redwood avenue. Stop
// the north railing just before the transverse riverside path.
const canal=crossing(152856062,-.281,3.05,[[-5473.8,11447.7],[-5476,11421.9]],
  [-5472.9,11458.6],[-5488.7,11271.7],{entry:parkGrade-.65,exit:-.602,endRun:3.67,pathHalf:3.05});
export const canalBridge={
  key:'huabinBotanyCanalBridge', centre:[-5473,11468] as Point, spans:[canal],
  south:canal.section[0], north:canal.section[canal.section.length-1],
};
export const parkBridges = [
  {
    key:'huabinBotanyBridges', centre:[-5689,11826] as Point,
    spans:[
      zigzag,
      crossing(152856083,-.295,1.647,[[-5646,11814.6],[-5656.3,11816.1]],[-5634.4,11812.9],[-5666,11817.5]),
      crossing(152975093,-.288,1.514,[[-5706.9,11873],[-5718.9,11874.2]],[-5689.1,11871],[-5724.6,11875]),
    ],
  },
  {
    key:'huabinBotanyWestBridges', centre:[-5958,11858] as Point,
    spans:[
      crossing(152856037,-.208,1.984,[[-5878,11846.9],[-5879.3,11838.5],[-5880.6,11829]],
        [-5876.4,11855.3],[-5882.6,11822.2]),
      crossing(152856059,-.273,2.08,[[-6038,11875.5],[-6038.3,11889.1]],[-6036.4,11861.7],[-6033.8,11901.9]),
    ],
  },
  canalBridge,
];

// Bind only the bridge paths present in the current pack. The original
// heights are shared with the rest of the city and stay untouched.
export function huabinBotanyElevations(roads:ShanghaiRoad[],heights:number[][],keys:ReadonlySet<string>) {
  let levels=heights;
  for(const group of parkBridges) if(keys.has(group.key)) {
    for (const {way,grade} of group.spans) {
      const index=roads.findIndex(road=>road.id===way && road.bridge);
      if (index<0) continue;
      if (levels===heights) levels=heights.slice();
      levels[index]=roads[index].points.map(()=>grade);
    }
  }
  return levels;
}

export function bridgeRails(keys:ReadonlySet<string>) {
  const rails:ShanghaiPolygon[]=[];
  for(const group of parkBridges) if(keys.has(group.key)) {
    for(const {way,barriers} of group.spans)
      barriers.forEach((points,i)=>rails.push({id:group.key+'/'+way+'/'+i,kind:'building',points,height:1.42}));
  }
  return rails;
}

export function paveGardenSpan(terrain: ShanghaiTerrain,{section}: GardenSpan) {
  for(let i=1;i<section.length;i++) {
    const a=section[i-1], b=section[i];
    const [x,z]=a.centre, dx=b.centre[0]-x, dz=b.centre[1]-z;
    // The point-in-polygon check has open edges. Extend by a fraction
    // of a millimetre at joins so adjacent stone courses share a level.
    const pad=(p:Point,side:number):Point=>[p[0]+side*dx*.00004,p[1]+side*dz*.00004];
    terrain.addPaving([pad(a.left,-1),pad(a.right,-1),pad(b.right,1),pad(b.left,1)],(u,v)=>{
      const t=((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz);
      return a.y+Math.min(1,Math.max(0,t))*(b.y-a.y);
    });
  }
}

export function bridgeApproaches(terrain:ShanghaiTerrain,keys:ReadonlySet<string>) {
  for(const group of parkBridges) if(keys.has(group.key))
    for(const span of group.spans) paveGardenSpan(terrain,span);
}
