import type { Plan, Point } from './space-shanghai-block';
import { bankX, marinaCurb, marinaLeft, marinaRight } from './space-shanghai-huabin-street-shore-reach-axis';
import { northApproach, spanWalkWidth } from './space-shanghai-huabin-street-span-plan';

// Xitai Branch Road 235166758 meets 1031043051. Local U heads towards
// the river and V follows Longteng Avenue south, in metres.
const origin:Point=[-4649.9,11744.8];
export const marinaAngle=Math.atan2(2.5,12);
const c=Math.cos(marinaAngle),s=Math.sin(marinaAngle);
export function marinaPoint(u:number,v:number):Point {
  return [origin[0]+c*u-s*v,origin[1]+s*u+c*v];
}
export function marinaLocal([x,z]:Point):Point {
  return [(x-origin[0])*c+(z-origin[1])*s,(z-origin[1])*c-(x-origin[0])*s];
}
const shift=(line:Plan,d:number):Plan=>line.map(([x,z])=>marinaLocal([x+d,z]));
export const marinaLip=shift(marinaCurb,-.012);
export const marinaVerge=shift(marinaCurb,spanWalkWidth);
export const marinaPath=[marinaLeft.map(marinaLocal),marinaRight.map(marinaLocal)];
export const marinaLanes=northApproach.map(({car,cycle})=>({car:car.map(marinaLocal),cycle:cycle.map(marinaLocal)}));
// Different road vertices can project onto the same transverse line.
// Collapse sub-millimetre differences before generating Float32 faces.
export function marinaCuts(stations:number[]){
  const cuts:number[]=[];
  for(const v of stations.slice().sort((a,b)=>a-b)){
    if(!cuts.length||v-cuts[cuts.length-1]>.001)cuts.push(v);
  }
  return cuts;
}
export const marinaCrossings=[[-20.67,-16.39],[10.17,14.45]];
export const marinaDrops=marinaCrossings.flatMap(([a,b])=>[a-1.82,a,b,b+1.82]);
export function marinaWalkY(v:number){
  const gap=Math.min(...marinaCrossings.map(([a,b])=>Math.max(a-v,v-b)));
  return -.64+.085*Math.max(0,Math.min(1,gap/1.82));
}
export function marinaLateral(axis:Plan,v:number,d=0):Point {
  return marinaPoint(bankX(axis,v)+d,v);
}
