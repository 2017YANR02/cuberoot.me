import type { Plan, Point } from './space-shanghai-block';
import { longchuanRoadY, type LongchuanSection } from './space-shanghai-huabin-longchuan-plan';
import { bendWorld } from './space-shanghai-huabin-yuannan-curve-plan';
import {
  curveFixtures, curveSections, curveSide, curveStreetPaving, sample,
} from './space-shanghai-huabin-yuannan-curve-road-plan';
import { pairFront } from './space-shanghai-huabin-yuannan-pairs-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Longchuan Road at Shangzhong Road. The mapped stopping point is
// south of the small east shelter visible from both street cameras.
export const stopKey='huabinYuannanFirstStop';
const previous=curveSections[curveSections.length-1];
const start=previous.to,end=pairFront[2][0];
const left:Plan=[[68.584,-6.976],[90.183,-6.503],[111.308,-5.378],[131.43,-3.801],[158.131,-2.226]];
const right:Plan=[[68.435,0],[89.943,.514],[110.844,1.63],[138.695,3.565],[151.695,4.182]];
const kerb=(u:number)=>sample(u,right)+6.63;
function at(u:number):LongchuanSection {
  if(u===start)return previous.end;
  const x=sample(u,left),v=sample(u,right);
  const y=longchuanRoadY+Math.max(0,Math.min(1,(u-start)/2.519,(end-u)/3.376))*(curveSide-longchuanRoadY);
  const side=(east:boolean)=>{
    const d=east?v:x,dir=east?1:-1;
    const p=(w:number)=>bendWorld(u,d+dir*w);
    return {axis:p(0),lane:p(4.5),divider:p(4.939),
      curb:east?bendWorld(u,kerb(u)):p(6.75),edge:east?bendWorld(u,sample(u,pairFront)):p(9.864),y};
  };
  const centre=bendWorld(u,(x+v)*.5);
  return {z:centre[1],left:side(false),right:side(true),centre};
}
const stations=[start,start+2.519,89.943,90.183,110.844,111.308,pairFront[1][0],
  116.132,122.519,128.568,131.43,138.695,143.758,end-3.376,end];
export const stopSections=stations.slice(1).map((to,i)=>({
  from:stations[i],to,start:at(stations[i]),end:at(to),
}));
export const stopFurniture=curveFixtures(stopKey,at,stations);
const {rail,tree,light,pin,barrier}=stopFurniture;
rail(86.405,150.871,'median');
rail(86.361,114.287,'cycle');
rail(144.938,150.19,'cycle');
rail(86.394,144.882,'cycle',false);
rail(86.384,118.658,'silver');
rail(138.587,149.078,'silver');
rail(86.468,143.103,'silver',false);
for(const u of [87.873,94.175,100.774,107.028,113.547,131.962,141.506,148.442])tree(u,true);
for(const u of [88.768,97.173,105.264,115.143,123.159,132.642,141.216])tree(u,false);
for(const [u,side]of [[91.428,1],[105.936,-1],[116.313,1],[129.447,-1],[145.164,1]])light(u,side);
const taxi=119.074;
export const taxiPosition=bendWorld(taxi,kerb(taxi)+.423);
pin(taxiPosition,.067,3.483);
const centre=125.753,half=2.444;
const shelter=(u:number,d:number):Point=>bendWorld(u,sample(u,pairFront)-d);
export const stopCanopy={a:shelter(centre+half,.254),b:shelter(centre-half,.254),w:half};
barrier([shelter(centre-half,.092),shelter(centre+half,.092),shelter(centre+half,.391),
  shelter(centre+.93,.391),shelter(centre+.93,.767),shelter(centre-.93,.767),
  shelter(centre-.93,.391),shelter(centre-half,.391)],2.691);
export function stopExtras(keys:ReadonlySet<string>) {
  return keys.has(stopKey)?stopFurniture.barriers:[];
}
export function stopPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>) {
  if(keys.has(stopKey))curveStreetPaving(terrain,stopSections);
}
