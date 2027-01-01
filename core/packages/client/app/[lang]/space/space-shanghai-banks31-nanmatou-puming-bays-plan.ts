import { localStation, siteAxis, type Axis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { courtTrees, driveY, parkingAxis, pumingCourt } from './space-shanghai-banks31-nanmatou-runmao-apron-plan';
import type { Plan, Point } from './space-shanghai-block';

export const pumingBayKey='nanmatouPumingBays';
export const pmLane=siteAxis(parkingAxis);
const toCourt=localStation(parkingAxis);
export const bayAxis:Axis=[parkingAxis[0],pmLane(0,10)];

// Each gap is bounded by a pair of existing tree pits. The middle and
// closing positions of the old lane stay outside the parking stalls.
export const bayBlocks=courtTrees.slice(3,-1).map(([,v],i)=>{
  const [u,w]=courtTrees[i+4];
  return {u:(v+w)/2,v:-u-.036,pitch:(w-v-2.228)/2,tree:v};
});

const full=[0,2,3,6,7,10,11,12,14,15];
export const bayCars=full.map(i=>{
  const {u,v,pitch}=bayBlocks[Math.floor(i/2)];
  return {
    u:u+(i%2?.5:-.5)*pitch,v,width:1.806+.047*(i%3),length:4.438+.131*(i%4),
    facing:i%4===2?1:-1,height:i%3===0?1.719:1.473,
  };
});

// OSM 501398753 has width 4 m. Cut the 59 mm apron down to the actual
// inner lane edge even where the courtyard turns into the main plaza.
const [a,b]=toCourt(563.5,4979.9);
const [c,d]=toCourt(616.3,4866.6);

const slope=(c-a)/(d-b);
const verge=(v:number)=>a+slope*(v-b)-2*Math.hypot(1,slope);
export const bayGrade=driveY;
export const serviceGrade=-.64;

function ramp([x,y]:Point,[u,v]:Point,slices:number,flare=false) {
  const stations=Array.from({length:slices+1},(_,j)=>{
    // The southern flare opens quickly. Use shorter panels at its toe.
    const t=flare?(j/slices)**2:j/slices;
    const z=y+t*(v-y);
    return {inner:x+t*(u-x),outer:verge(z),z};
  });
  const shape:Plan=[[x,y],[verge(y),y],[verge(v),v],[u,v]];
  const level=(wx:number,wz:number)=>{
    const [pos,z]=toCourt(wx,wz);
    let i=1;
    while(i<slices&&stations[i].z<z)i++;
    const a=stations[i-1],b=stations[i];
    const t=Math.min(1,Math.max(0,(z-a.z)/(b.z-a.z)));
    const mix=(x:number,y:number)=>x+t*(y-x);
    // Use the same split from the first inner corner to the last
    // outer corner as the visible triangles.
    const ratio=pos<mix(a.inner,b.outer)
      ? (pos-mix(a.inner,b.inner))/(b.outer-b.inner)
      : 1-(mix(a.outer,b.outer)-pos)/(a.outer-a.inner);
    return bayGrade+(serviceGrade-bayGrade)*Math.min(1,Math.max(0,ratio));
  };
  return {shape,stations,level};
}
export const bayRamps=[ramp(pumingCourt[1],pumingCourt[2],8),ramp(pumingCourt[2],pumingCourt[3],14,true)];

export function bindPumingBays(terrain:Paving,keys:ReadonlySet<string>) {
  if(keys.has(pumingBayKey))
    for(const {shape,level} of bayRamps) terrain.addPaving(pavingJoint(shape).map(q=>pmLane(...q)),level);
}

export function bindBayCars(site:SiteWriter,keys:ReadonlySet<string>) {
  if(!keys.has(pumingBayKey))return;
  const {box}=site(pumingBayKey,bayAxis);
  for(const {u,v,width,length,height} of bayCars) box(u,v,width+.054,length+.074,height);
}
