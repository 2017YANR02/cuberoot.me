import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Plan } from './space-shanghai-block';
import { ease, local, mix } from './space-xuhui-survey';

// Both the model and the ride use the actual paired one-way OSM curves.
// The two cycleways diverge around the western mouth of Longyao Road.
export const longteng=[[233044104],[1077374326,233044103],[1117845247],[1117845245]] as const;
export const avenueStart=-278, avenueEnd=452;
export const curbTop=-.365;
export function bedRise(z:number) {
  return ease(avenueStart,avenueStart+6,z)*ease(avenueEnd,avenueEnd-6,z);
}
export function streetRise(z:number,cycle:boolean) {
  return bedRise(z)*(cycle?.155:.037);
}
export const junctions=[
  {z:-232.2,r:14,sign:'Longlan'},
  {z:-117.4,r:9,sign:''},
  {z:-3.3,r:10,sign:''},
  {z:149,r:16.6,sign:'Longyao'},
];
export function clearOfJunction(z:number,margin=0){
  return junctions.every(j=>Math.abs(z-j.z)>j.r+margin);
}
function sampleLine(roads:ShanghaiRoad[],ids:readonly number[]){
  const points:Plan=[];
  for(const id of ids) {
    const road=roads.find(r=>r.id===id);
    if(!road)throw Error('Missing Longteng road '+id);
    for(const [x,z] of road.points) {
      const pt=local(x,z);
      if(pt[1]>avenueStart-105 && pt[1]<avenueEnd+105)points.push(pt);
    }
  }
  points.sort((a,b)=>a[1]-b[1]);
  return (v:number)=>{
    let i=1;
    while(i<points.length-1 && points[i][1]<v)i++;
    const [x,z]=points[i-1],[u,w]=points[i];
    return mix(x,u,(v-z)/(w-z));
  };
}
export function surveyAvenue(roads:ShanghaiRoad[]){
  const [south,north,outbound,inbound]=longteng.map(ids=>sampleLine(roads,ids));
  return (z:number)=>{
    const east=north(z),west=south(z),centre=(east+west)*.5;
    const dx=(north(z+2)-north(z-2)+south(z+2)-south(z-2))*.125;
    const scale=Math.hypot(1,dx);
    return {z,centre,east,west,scale,a:-Math.atan(dx),bikeEast:inbound(z),bikeWest:outbound(z)};
  };
}
export type AvenueStation=ReturnType<ReturnType<typeof surveyAvenue>>;
