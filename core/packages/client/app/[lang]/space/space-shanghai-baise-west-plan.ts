import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longchuanRoadY as road, longchuanStreets, walkway, type LongchuanReach } from './space-shanghai-huabin-longchuan-plan';
import { baiseWestKey } from './space-shanghai-huabin-longchuan-roads';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Continue the two corner ramps of the Longchuan junction. Rows run east
// to west, in the opposite direction to way 47006770. First and last
// landings as well as the two side lanes return to carriageway level.
type Walk={curb:Point;edge:Point;y:number};
export type Frontage={north:Walk;south:Walk};
const foot=road+.12;
function corner(index:number):Walk {
  const bend=longchuanStreets.find(s=>s.key==='huabinLongchuanBaise')!.turns!.corners[index];
  return {curb:bend.curb.at(-1)!,edge:bend.edge.at(-1)!,y:bend.y};
}
function section(n:Point,o:Point,s:Point,p:Point,y=foot,south=y):Frontage {
  return {north:{curb:n,edge:o,y},south:{curb:s,edge:p,y:south}};
}
export const verges: Frontage[]=[
  {north:corner(0),south:corner(2)},
  section([-6233.75,12139.13],[-6234.28,12135.74],[-6228.3,12159.51],[-6228.11,12162.9]),
  section([-6238.44,12141.46],[-6239.08,12138.12],[-6238.01,12160.02],[-6237.84,12163.51]),
  section([-6248.57,12144.42],[-6248.99,12140.92],[-6248.7,12160.3],[-6248.58,12163.86],foot,road),
  section([-6264.09,12145.79],[-6264.2,12142.7],[-6263.77,12160.52],[-6263.67,12164.02],foot,road),
  section([-6280.13,12145.57],[-6280.1,12142.48],[-6280.28,12159.98],[-6280.26,12163.75]),
  section([-6285.11,12145.51],[-6284.94,12142.41],[-6285.49,12159.93],[-6285.57,12163.87],road),
  section([-6289.37,12145.16],[-6289.09,12142.08],[-6289.96,12159.51],[-6290.12,12163.56],road),
  section([-6293.82,12144.81],[-6293.56,12141.71],[-6294.26,12159.18],[-6294.62,12163.06]),
  section([-6304.59,12143.64],[-6304.35,12140.6],[-6305.88,12157.51],[-6306.19,12161.36]),
  section([-6323.29,12140.88],[-6322.82,12137.81],[-6325.58,12154.55],[-6326.3,12158.04]),
  section([-6336.88,12137.57],[-6336.15,12134.61],[-6337.11,12151.51],[-6337.99,12154.83]),
  section([-6341.69,12136.25],[-6340.91,12133.21],[-6341.87,12150.24],[-6342.74,12153.56],road),
  section([-6348.45,12134.46],[-6347.69,12131.47],[-6348.43,12148.49],[-6349.29,12151.7],road),
  section([-6353.1,12133.21],[-6352.3,12130.34],[-6353.76,12147.11],[-6354.6,12150.37]),
  section([-6356.54,12132.33],[-6355.68,12129.49],[-6360.56,12145.24],[-6361.48,12148.29]),
  section([-6376.38,12125.6],[-6375.35,12122.57],[-6380.45,12138.21],[-6381.45,12141.18]),
  section([-6387.56,12121.72],[-6386.65,12119.22],[-6390.52,12134.1],[-6391.32,12136.73]),
  section([-6391.92,12121.05],[-6391.25,12118.91],[-6394.68,12132.81],[-6395.38,12134.69],road),
];
export const avenueTrees:LongchuanReach['trees']=[];
export function along(a:Walk,b:Walk,t:number,w:number):Point {
  const c=between(a.curb,b.curb,t),e=between(a.edge,b.edge,t);
  return between(c,e,w/length(c,e));
}
for(const side of ['north','south'] as const){
  let next=side==='north'?13.6:9.2;
  for(let j=1;j<verges.length;j++){
    const a=verges[j-1][side],b=verges[j][side],span=length(a.curb,b.curb);
    while(next<span){
      if(a.y===foot&&b.y===foot) {
        const p=along(a,b,next/span,.695),turn=p[0]*.351+p[1]*.172;
        const north=side==='north';
        avenueTrees.push({p,y:foot,turn,evergreen:!north,h:(north?6.15:8.38)+Math.cos(turn)*.694,
          r:(north?1.89:2.67)+Math.sin(turn)*.225});
      }
      next+=side==='north'?13.67:9.51;
    }
    next-=span;
  }
}

export function baiseFrontage(keys:ReadonlySet<string>):ShanghaiPolygon[]{
  if(!keys.has(baiseWestKey))return [];
  return avenueTrees.map(({p:[x,z],h},i)=>({kind:'building',id:baiseWestKey+'/tree/'+i,height:h*.56,
    points:[[x-.164,z-.164],[x+.164,z-.164],[x+.164,z+.164],[x-.164,z+.164],[x-.164,z-.164]]}));
}
export function paveBaise(terrain:ShanghaiTerrain,keys:ReadonlySet<string>){
  if(!keys.has(baiseWestKey))return;
  for(let i=1;i<verges.length;i++){
    const a=verges[i-1],b=verges[i];
    const quad:Plan=[a.north.curb,b.north.curb,b.south.curb,a.south.curb];
    terrain.addPaving(quad,()=>road);
    walkway(terrain,a.north,b.north);
    walkway(terrain,a.south,b.south);
  }
}
