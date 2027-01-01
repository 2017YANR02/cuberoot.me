import type { Plan, Point } from './space-shanghai-block';
import { clinicGate, clinicWest } from './space-shanghai-huabin-changqiao-plan';
import { longchuanRoadY, type LongchuanSection } from './space-shanghai-huabin-longchuan-plan';
import { bendWorld } from './space-shanghai-huabin-yuannan-curve-plan';
import {
  curveFixtures, curveSide, curveStreetPaving, sample,
} from './space-shanghai-huabin-yuannan-curve-road-plan';
import { stopSections } from './space-shanghai-huabin-yuannan-stop-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Continue along the hospital frontage to the north side of the
// junction. Keep the eastern footway behind the driveway gutter.
export const clinicStreetKey='huabinChangqiaoRoad';
const previous=stopSections[stopSections.length-1];
const start=previous.to,end=clinicWest[1][0];
const west:Plan=[[131.43,-3.801],[158.131,-2.226],[210.252,-1.679]];
const east:Plan=[[138.695,3.565],[151.695,4.182],[210.104,5.297]];
const kerb=(u:number)=>sample(u,east)+6.63;
const edge=(u:number)=>sample(u,west)-9.864;
function section(u:number):LongchuanSection {
  if(u===start)return previous.end;
  const x=sample(u,west),v=sample(u,east);
  function side(right:boolean) {
    const d=right?v:x,dir=right?1:-1;
    const p=(w:number)=>bendWorld(u,d+dir*w);
    const gate=right?Math.max(clinicGate.a-u,u-clinicGate.b)/1.641:1;
    const rise=right?(u-155.641)/1.743:(u-start)/1.305;
    const y=longchuanRoadY+Math.max(0,Math.min(1,rise,gate,(end-u)/2.819))*(curveSide-longchuanRoadY);
    return {axis:p(0),lane:p(4.5),divider:p(4.939),
      curb:right?bendWorld(u,kerb(u)):p(6.75),edge:right?bendWorld(u,sample(u,clinicWest)):p(9.864),y};
  }
  const centre=bendWorld(u,(x+v)/2);
  return {z:centre[1],left:side(false),right:side(true),centre};
}
const shelters=[155.138,161.639];
const stations=[start,151.695,start+1.305,shelters[0],155.641,157.384,158.131,shelters[1],164.81,170.884,
  clinicGate.a-1.641,clinicGate.a,clinicGate.b,clinicGate.b+1.641,188.083,195.119,end-2.819,end];
export const clinicSections=stations.slice(1).map((to,i)=>({
  from:stations[i],to,start:section(stations[i]),end:section(to),
}));
export const clinicFixtures=curveFixtures(clinicStreetKey,section,stations);
const {rail,tree,light,pin,barrier}=clinicFixtures;
rail(151.77,200.67,'median');
rail(155.861,171.141,'cycle');
rail(183.671,197.249,'cycle');
rail(168.18,197.034,'cycle',false);
rail(156.726,171.944,'silver');
rail(166.987,198.84,'silver',false);
for(const u of [159.772,169.014,187.385,195.581,201.843])tree(u,true);
for(const u of [169.656,177.043,186.187,194.849,201.269])tree(u,false);
for(const [u,side]of [[165.692,1],[170.991,-1],[190.415,1],[192.12,-1]])light(u,side);

export const westTaxi=bendWorld(166.149,edge(166.149)+2.749);
pin(westTaxi,.071,3.481);
export const hydrants=[157.893,164.931].map(u=>bendWorld(u,edge(u)+2.742));
for(const p of hydrants)pin(p,.099,.831);
export const speedPost=bendWorld(191.658,kerb(191.658)+.358);
pin(speedPost,.104,5.827);
export const westStops=shelters.map(u=>{
  const w=2.272;
  const p=(x:number,d:number):Point=>bendWorld(u+x,edge(u+x)+d);
  barrier([p(-w,.098),p(w,.098),p(w,.435),p(.943,.435),p(.943,.843),
    p(-.943,.843),p(-.943,.435),p(-w,.435)],2.736);
  return {a:p(-w,.32),b:p(w,.32),w};
});
export function clinicStreetExtras(keys:ReadonlySet<string>){
  return keys.has(clinicStreetKey)?clinicFixtures.barriers:[];
}
export function clinicStreetPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>){
  if(keys.has(clinicStreetKey))curveStreetPaving(terrain,clinicSections);
}
