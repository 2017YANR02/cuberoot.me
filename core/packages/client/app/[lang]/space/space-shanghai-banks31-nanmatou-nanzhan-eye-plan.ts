import { localStation, siteAxis, type Axis } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan, Point } from './space-shanghai-block';

export type Crescent={key:string;axis:Axis;length:number;west:number;south:boolean};
export const leafNorth:Crescent={
  key:'nanmatouNanzhanEyeNorth',axis:[[503.538,4982.741],[504.924,5015.634]],
  length:31.121,west:8.813,south:false,
};
export const leafSouth:Crescent={
  key:'nanmatouNanzhanEyeSouth',axis:[[455.613,5098.179],[451.022,5132.887]],
  length:34.673,west:7.821,south:true,
};

export const leafStep=.122,leafBase=-.558;
export const leafSlices=30;
export const landingY=leafBase+.012;
export const gardenLink:Plan=[[20.353,7.366],[23.296,5.837],[24.069,9.632],[21.494,11.087]];

// Width is measured perpendicularly to the central seam. The ends
// feather out over five segments so that even a diagonal approach
// through the grass has no abrupt high kerb at the tip of either leaf.
export function arcCourse(leaf:Crescent) {
  const {axis,length,west}=leaf;
  const at=siteAxis(axis),local=localStation(axis);
  const offsets=[west,west*.813,west*.653,west*.488,west*.306,-1.804,-3.898,-5.964,-7.908,-9.88];
  const station=(i:number)=>i*length/leafSlices;
  const height=(u:number,level:number)=>{
    const j=u*leafSlices/length;
    const f=Math.max(0,Math.min(1,j/5,(leafSlices-j)/5));
    return leafBase+level*leafStep*f;
  };
  const bands=offsets.map(offset=>Array.from({length:leafSlices+1},(_,j):Point=>{
    const u=station(j),d=Math.sin(Math.PI*(j+.31)/(leafSlices+.62))**.911;
    return [u,d*offset+.311-.036*u];
  }));
  const steps=bands.slice(0,-1).map((edge,i)=>{
    const next=bands[i+1],level=Math.min(i,8-i);
    const outline:Plan=[...edge,...next.slice().reverse()];
    return {edge,next,outline,level};
  });
  return {at,local,station,height,bands,steps};
}
export type Course=ReturnType<typeof arcCourse>;

export function bindEyePaving(terrain:Paving,keys:ReadonlySet<string>) {
  for (const leaf of [leafNorth,leafSouth]) {
    if(!keys.has(leaf.key))continue;
    const {at,local,steps,height}=arcCourse(leaf);
    if (!leaf.south) terrain.addPaving(pavingJoint(gardenLink).map(q=>at(...q)),()=>landingY);
    for (const {level,outline} of steps)
      terrain.addPaving(pavingJoint(outline).map(q=>at(...q)),(x,z)=>height(local(x,z)[0],level));
  }
}
