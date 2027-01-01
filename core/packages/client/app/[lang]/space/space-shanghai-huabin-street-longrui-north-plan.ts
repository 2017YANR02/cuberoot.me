import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longruiMap } from './space-shanghai-huabin-neighbors-plan';
import { ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Two buildings either side of the gate have different outlines. The
// shop canopy on the straight block is open below, apart from its piers.
export const arcadeKey='huabinLongruiArcade',arcadeWay=1303420410;
export const arcadeBays=[128.66,133.56,137.75,142.37,147.01,151.32,155.48,159.87,165.15,169.54,173.91];
export const arcadeWest=arcadeBays[0],arcadeEast=arcadeBays[arcadeBays.length-1];
export const arcadeFront=-14.83,arcadeRear=-30.71;
export const arcadeLevel=.583,arcadeLedge=4.916,arcadeFloor=3.059;
export const arcadeRoof=arcadeLedge+5*arcadeFloor;
export const arcadeTop=arcadeRoof+.613;
export const arcadeRectangle=(l:number,r:number,v:number,w:number):Plan=>
  longruiMap([[l,v],[r,v],[r,w],[l,w]]);
export const arcadeRing=arcadeRectangle(arcadeWest,arcadeEast,arcadeRear,arcadeFront);
export const arcadePier={w:.549,d:.624,out:1.678};
const inset=arcadePier.w/2+.047;
export const arcadePiers=arcadeBays.map(u=>Math.max(arcadeWest+inset,Math.min(arcadeEast-inset,u)));
export const arcadeSolids:ShanghaiPolygon[]=arcadePiers.map((u,i)=>{
  const {w,d,out}=arcadePier, v=arcadeFront+out;
  const points=arcadeRectangle(u-w/2,u+w/2,v-d/2,v+d/2);
  return {id:arcadeKey+'/pier/'+i,kind:'building',height:3.837,points:[...points,points[0]]};
});
const treads=[0,2.553,2.936,3.319];
export const arcadeSteps=treads.slice(1).map((d,i)=>({
  points:arcadeRectangle(arcadeWest,arcadeEast,arcadeFront+treads[i],arcadeFront+d),
  top:arcadeLevel-i*.14,
}));
export function arcadePaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const {points,top} of arcadeSteps)t.addPaving(points,()=>top-.65);
}

export const cornerKey='huabinLongruiCorner',cornerWay=1303420409;
export const cornerLevel=3.522,cornerFloor=3.095,cornerRoof=cornerLevel+6*cornerFloor;
export const cornerTop=cornerRoof+.574;
export const cornerRadius=11.99,cornerCentre=ruiPoint(210.13,-25.08);
export const cornerArc=(radius:number):Plan=>Array.from({length:9},(_,i):Point=>{
  const angle=i*Math.PI/16;
  return ruiPoint(210.13+radius*Math.cos(angle),-25.08+radius*Math.sin(angle));
});
export const cornerRing:Plan=[
  ...longruiMap([[188.18,-27.57],[207.27,-27.57],[209.08,-45.33],[222.13,-45.37]]),
  ...cornerArc(cornerRadius),ruiPoint(186.74,-13.8),
];
