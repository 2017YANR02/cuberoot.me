import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Tangqiao's 2022 roof renewal application identifies all nine buildings
// in Weishan No. 3 Village as six-storey walk-ups. The apartment survey
// keeps their original outlines, including the chamfer of 1005505128.
export const weishanStep=2.939;
export const weishanEaves=.321+6*weishanStep;
export const weishanPeak=weishanEaves+2.19;
export const weishanBlocks=[4,4,4,4,3,4,4,4,3].map((stairs,i)=>({
  way:1005505121+i,stairs,seed:i,key:'nanmatouWeishan0'+(i+1),
}));

// These buildings use every original ground corner. Keep the same
// footprint and bring the heights of the active groups into agreement.
export function bindWeishanGround(ground:ShanghaiPolygon[],keys:ReadonlySet<string>) {
  for (const {way,key} of weishanBlocks) {
    if (!keys.has(key)) continue;
    const i=ground.findIndex(b=>b.id==='way/'+way&&b.kind==='building');
    if (i>=0) ground[i]={...ground[i],id:key+'/1',height:weishanPeak};
  }
}

// Start at the western end of the north wall and proceed clockwise on
// the XZ map. Unit doors and the paths across their lane share the same
// wall recess. Allow a little more depth on the balcony side.
export function weishanOutline(points:Plan) {
  const [first,...rest]=points;
  const ring=[first,...rest.slice(0,-1).reverse()];
  const n=ring.length;
  const lines=ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%n],d=Math.hypot(u-x,v-z);
    const nx=(z-v)/d,nz=(u-x)/d;
    return {nx,nz,h:x*nx+z*nz+(i===0?.971:i===n-2?1.49:.329)};
  });
  const plan:Plan=lines.map((b,i):Point=>{
    const a=lines[(i+n-1)%n],det=a.nx*b.nz-a.nz*b.nx;
    return [(a.h*b.nz-b.h*a.nz)/det,(a.nx*b.h-b.nx*a.h)/det];
  });
  return {ring,plan};
}
