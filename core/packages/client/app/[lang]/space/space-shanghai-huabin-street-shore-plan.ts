import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { parkRoadCuts } from './space-shanghai-huabin-street-avenue-axis';
import { avenueLimit } from './space-shanghai-huabin-street-avenue-tail-plan';
import { junctionOrigin } from './space-shanghai-huabin-street-junction-plan';
import { canalMouthZ } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const shoreKey='huabinLongtengPromenade';
// West edge of the Huangpu, way 64378279. In particular the final point
// is a city crop, not a corner to be connected across the river.
const bank:Plan=[[-4585.1,12167],[-4575.9,12280.2],[-4567,12338.7],[-4563,12355.5],[-4505.7,12599.6],[-4499.1,12623.6]];
export const inletCorner:Point=[-4597.9,12167.2];
export const inletCapWidth=.617;
export const shoreOrigin=junctionOrigin;
export const parkNorthZ=12255.5,gardenStart=parkRoadCuts[1];
export const shoreStart=canalMouthZ,shoreFall=12614.75,shoreWidth=8.46,shoreLip=.526;
export const shoreCuts=[shoreStart,...bank.slice(1,-1).map(p=>p[1]),parkNorthZ,gardenStart,shoreFall,avenueLimit]
  .sort((a,b)=>a-b);
export function shorePoint(z:number,inland=0):Point {
  let i=1;
  while(i+1<bank.length&&z>bank[i][1])i++;
  const [x,a]=bank[i-1],[u,b]=bank[i];
  return [x+(z-a)*(u-x)/(b-a)-inland,z];
}
export const shoreBack=(z:number)=>shorePoint(z,shoreWidth);
export const shoreGrade=(z:number)=>-.353-.377*Math.max(0,(z-shoreFall)/(avenueLimit-shoreFall));
export function shoreBand(lo:number,hi:number) {
  return [...shoreCuts.map(z=>shorePoint(z,lo)),...shoreCuts.slice().reverse().map(z=>shorePoint(z,hi))];
}
const wall=shoreBand(.008,shoreLip);
export const shoreSolids:ShanghaiPolygon[]=[
  {id:shoreKey+'/quay',kind:'building',points:[...wall,wall[0]],height:1.618},
];
const pavement=shoreBand(.008,shoreWidth);
export function shorePaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  t.addPaving(pavement,(_,z)=>shoreGrade(z));
}
