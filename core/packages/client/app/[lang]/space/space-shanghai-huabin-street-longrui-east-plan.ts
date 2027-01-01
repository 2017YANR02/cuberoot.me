import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longruiMap } from './space-shanghai-huabin-neighbors-plan';
import { arcadeRectangle } from './space-shanghai-huabin-street-longrui-north-plan';
import { marketLevel } from './space-shanghai-huabin-street-longrui-market-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const storeKey='huabinLongruiStorefronts';

// The aerial shows a chamfered corner, a gap for parking, and a second
// detached row. Each has a taller unit with a separate roof line.
export const storefronts=[
  {
    name:'north',top:6.941,front:0,ring:longruiMap([[190.98,12.65],[206.879,12.65],
      [210.93,16.168],[204.53,23.69],[201.615,21.158],[190.98,21.158]]),
  },
  {
    name:'corner',top:10.527,front:0,ring:longruiMap([
      [210.93,16.168],[218.838,23.007],[212.312,30.504],[204.53,23.69],
    ]),
  },
  {
    name:'side',top:6.941,front:1,ring:longruiMap([
      [218.838,23.007],[222.847,26.629],[222.847,40.65],[210.73,40.65],[212.312,30.504],
    ]),
  },
  {
    name:'lane',top:6.215,front:1,ring:longruiMap([
      [211.437,53.668],[222.919,53.668],[222.993,77.274],[210.61,77.294],
    ]),
  },
  {
    name:'south',top:10.751,front:1,ring:longruiMap([
      [210.61,77.294],[222.993,77.274],[223.248,87.692],[210.111,87.653],
    ]),
  },
];
export const storeSolids:ShanghaiPolygon[]=[];
function solid(name:string,ring:Plan,height:number){
  storeSolids.push({id:storeKey+'/'+name,kind:'building',height,points:[...ring,ring[0]]});
}
for(const {name,ring,top} of storefronts)solid(name,ring,top);

export const storeSteps=[
  {points:arcadeRectangle(190.98,206.879,9.267,9.646),top:marketLevel-.14},
  {points:arcadeRectangle(190.98,206.879,9.646,12.65),top:marketLevel},
  {points:arcadeRectangle(222.981,224.149,78.122,86.873),top:.209},
];
export const storeBeds=[192.198,199.157,205.807].map(u=>{
  const points=arcadeRectangle(u-.923,u+.923,8.87,10.312);
  solid('bed/'+u,points,.809);
  return {points,u};
});
export function storePaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const {points,top} of storeSteps)t.addPaving(points,()=>top-.65);
}
