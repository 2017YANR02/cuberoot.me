import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueKnots, avenueSection, avenueStart, avenueWalk, avenueWalkY, parkRoadCuts } from './space-shanghai-huabin-street-avenue-axis';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { spanSides, spanWalkWidth, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const avenueKey='huabinLongtengAvenue';
// Horizontal seam above the dropped kerb at the north crossing.
export const avenueEnd=12375.96;
const bend=12320.4,splay=8.64;
export function avenueSections(a:number,b:number,...more:number[]) {
  const mid=[...avenueKnots,bend-splay,bend+splay,...more].filter(z=>z>a&&z<b);
  return [a,...new Set(mid.sort((z,w)=>z-w)),b];
}

// On the original map the two nominal 8 m carriageways converge. Their
// inside edges overlap by up to 73 cm. Taper the planted strip around the
// bisector, preserving the centre lines of the six mapped traffic paths.
export function avenueCentre(z:number) {
  const a=avenueSection(-1,z).motor,b=avenueSection(1,z).motor;
  const x=(a.x+b.x)/2+2*(a.scale-b.scale),scale=(a.scale+b.scale)/2;
  const available=(b.x-a.x)/2, seam=available-4*scale-.025;
  // Clearance for the rear corner of the 11.8 m northbound bus where
  // the two carriageways turn 2.7 m apart.
  const r=available-3.448*scale-.119*Math.max(0,1-Math.abs(z-bend)/splay);
  const blend=Math.min(1,Math.max(0,(z-avenueStart)/6.44));
  return {x,r:seam*(1-blend)+r*blend};
}
export function avenueLine(side:SpanSide,z:number,line:'outer'|'inner'|'divider'):Point {
  const {motor}=avenueSection(side,z), {x,r}=avenueCentre(z);
  const outer=motor.x+side*3.74*motor.scale;
  const inner=x+side*(r+.025+.26*motor.scale);
  return [line==='outer'?outer:line==='inner'?inner:(inner+outer)/2,z];
}
const cuts=avenueSections(avenueStart,avenueEnd,avenueStart+6.44);
function band(edge:(z:number,s:SpanSide)=>number) {
  const face=(s:SpanSide)=>cuts.map((z):Point=>[edge(z,s),z]);
  return [...face(-1),...face(1).reverse()];
}
export const avenueMedian=band((z,s)=>{
  const {x,r}=avenueCentre(z);
  return x+s*r;
});
export const avenueVerge=band((z,s)=>{
  const {cycleEdge,driveEdge}=avenueSection(-1,z);
  return s<0?cycleEdge+.025:driveEdge-.025;
});
export const avenueInfill=band((z,s)=>{
  // This side narrows to 8 cm at the bend. The two original ways
  // leave room for a drainage channel here, but no continuous planting.
  const {cycleEdge,driveEdge}=avenueSection(1,z);
  return s<0?driveEdge-.012:cycleEdge+.012;
});

// A separate, unroofed boarding island sits in the gap east of the
// northbound lanes. The map compresses the gap into a narrow gutter.
// Keep the white edge stripe and the centre of the cycleway clear.
const platformCuts=avenueSections(12309.032,12348.34);
const platformEdge=(z:number,outer:boolean):Point=>{
  const {driveEdge,cycleEdge}=avenueSection(1,z);
  return [outer ? cycleEdge+.286 : driveEdge-.126,z];
};
export const eastPlatform:Plan=[
  ...platformCuts.map(z=>platformEdge(z,false)),...platformCuts.slice().reverse().map(z=>platformEdge(z,true)),
];
const eastPost=(z:number):Point=>[platformEdge(z,false)[0]+.343,z];
export const eastStop=eastPost(12311.68);
export const eastLamp=eastPost(12310.21);

export const avenueSolids:ShanghaiPolygon[]=[];
function barrier(key:string,points:Plan,height:number) {
  avenueSolids.push({id:avenueKey+'/'+key,kind:'building',height,points:[...points,points[0]]});
}
export function postRing([x,z]:Point,r:number):Plan {
  return [[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
}
export const scheduleCase={width:.458,depth:.203};
export function stopRing(side:SpanSide,[x,z]:Point):Plan {
  const {slope,scale}=avenueSection(side,z).motor;
  const w=scheduleCase.width/2,d=scheduleCase.depth/2+.032;
  return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+(u+v*slope)/scale,z+(v-u*slope)/scale]);
}
barrier('median',avenueMedian,.624);
barrier('hedge',band((z,s)=>{
  const {cycleEdge,driveEdge}=avenueSection(-1,z);
  return s<0?cycleEdge+.463:driveEdge-.413;
}),.566);

export function avenueWest(z:number,t=.5):Point {
  const {driveEdge,cycleEdge}=avenueSection(-1,z);
  return [cycleEdge+(driveEdge-cycleEdge)*t,z];
}
export const avenueBoard=avenueWest(12356.41,.67);
export const avenueHydrant=avenueWalk(-1,12359.85,.331);
export const avenueArms=[12210.91,12243.98,12277.04,12310.09,12343.13,12375.49].map(z=>avenueWest(z));
export const avenueWestTrees:Plan=[];
export const avenueMedianTrees:Plan=[];
for(let z=12186.32;z<avenueEnd-1;z+=8.263) {
  if(Math.abs(z-avenueBoard[1])>4.42 && avenueArms.every(([,a])=>Math.abs(z-a)>3.473))
    avenueWestTrees.push(avenueWest(z));
}
for(let z=12186.81;z<avenueEnd-1;z+=9.214)
  avenueMedianTrees.push([avenueCentre(z).x,z]);
barrier('guide',postRing(avenueBoard,.192),7.512);
barrier('hydrant',postRing(avenueHydrant,.143),1.07);
barrier('east-stop',stopRing(1,eastStop),3.887);
barrier('east-lamp',postRing(eastLamp,.158),8.616);
for(const [i,pt] of avenueArms.entries())barrier('lantern/'+i,postRing(pt,.133),8.55);
for(const [i,pt] of avenueWestTrees.entries())barrier('plane/'+i,postRing(pt,.77),2.62);

export const avenueWalks:StreetGrade[]=[];
export const avenueKerbs:StreetGrade[]=[];
for(const side of spanSides) {
  const zs=avenueSections(avenueStart,avenueEnd,avenueStart+4,...(side>0 ? parkRoadCuts : []));
  const edge=(z:number,d:number):GradeCorner=>[avenueWalk(side,z,d),avenueWalkY(z)];
  for(let i=1;i<zs.length;i++){
    const a=zs[i-1],b=zs[i];
    const left=edge(a,-.012),right=edge(b,-.012),inside=edge(a,spanWalkWidth),outside=edge(b,spanWalkWidth);
    avenueWalks.push(...grades(left,right,outside,inside));
    kerb(avenueKerbs,-.817,left,right,side<0);
    kerb(avenueKerbs,-.817,inside,outside,side>0);
  }
}
export function avenueRoadPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const tri of avenueWalks)registerGrade(terrain,tri);
  terrain.addPaving(avenueMedian,()=>-.53);
  terrain.addPaving(avenueVerge,()=>-.53);
  terrain.addPaving(avenueInfill,()=>-.653);
  terrain.addPaving(eastPlatform,()=>-.53);
}
