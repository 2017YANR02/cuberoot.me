import type { Plan, Point } from './space-shanghai-block';
import { gradedSurface, type SlopeFace } from './space-shanghai-huabin-longchuan-apron';
import { luochengPanels, luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

// The three outer corners of 3D-GloBFP 645580 fit one circular arc.
// Retain the break in the rear wall and the rectangular western end.
export const nwKey='huabinLongchuanLuochengCorner';
export const nwOrigin:Point=[-6351.910538,11303.253151];
export const nwRadius=13.900491,nwStart=1.08416821,nwEnd=-.07583629;
export const nwSweep=nwRadius*(nwStart-nwEnd);
export const nwTurn=(u:number,d=0):Point=>{
  const a=nwStart-u/nwRadius;
  return [nwOrigin[0]+(nwRadius+d)*Math.cos(a),nwOrigin[1]+(nwRadius+d)*Math.sin(a)];
};
export const nwEndWall:Point=[-6368.6,11325.18];
export const nwShell:Plan=[
  [-6371.74,11317.49],[-6348.64,11307.74],[-6342.92,11301.63],
  ...Array.from({length:21},(_,i)=>nwTurn(nwSweep*(1-i/20))),nwEndWall,
];
const at=luochengPoint;
const landing=at(47.073,-9.714);
export function nwOpenCorner(edge:Plan):Plan{
  return [...edge.slice().reverse(),[-6326.191,11302.371],...nwShell.slice(3),
    landing,at(luochengPanels[0].a.u,-9.714)];
}
const wallEnd=109.37;
export const nwWall:Plan=[
  at(47.073,-7.402),at(wallEnd,-7.644),at(wallEnd,-8.004),at(47.073,-7.762),
];
export const nwReturn:Plan=[
  nwEndWall,at(47.423,-12.739),at(47.423,-7.769),nwWall[3],landing,
];
export const nwSteps=[.256,.392,.528].map((top,i)=>{
  const x=22.625+i*.227,y=46.398-i*.227,v=-11.439-i*.369;
  return {top,points:[at(x,v),at(y,v),at(y,-12.938),at(x,-12.938)]};
});

// Use the existing northern kerb as the surveyed edge of the paved
// forecourt. The same faces provide the walkable surface at the ramp.
function apron(){
  const faces:SlopeFace[]=[],ends:[Vec3,Vec3][]=[];
  const vertex=(p:Point,y:number):Vec3=>[p[0],y,p[1]];
  for(const {a,b}of luochengPanels){
    if(a.u>=wallEnd)break;
    const elevation=(u:number)=>a.north.y+(b.north.y-a.north.y)*(u-a.u)/(b.u-a.u);
    const knots=[a.u,...(a.u<47.073&&b.u>47.073?[47.073]:[]),Math.min(wallEnd,b.u)];
    for(let i=1;i<knots.length;i++){
      const l=knots[i-1],r=knots[i],v=l<47.073?-9.714:-7.96;
      const p=vertex(at(l,-6.765),elevation(l)),q=vertex(at(r,-6.765),elevation(r));
      const a0=vertex(at(l,v),-.52),b0=vertex(at(r,v),-.52);
      faces.push([p,b0,q],[p,a0,b0]);
      ends.push([b0,a0]);
      if(r===wallEnd)ends.push([q,b0]);
    }
  }
  return gradedSurface(faces,ends);
}
export const nwApron=apron();
export function nwPave(t:ShanghaiTerrain,forecourt:Plan){
  nwApron.pave(t);
  t.addPaving(forecourt,()=>-.52);
  for(const {points,top}of nwSteps)t.addPaving(points,()=>top-.65);
}

