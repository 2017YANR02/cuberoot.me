import { verges } from './space-shanghai-baise-west-plan';
import { walkway } from './space-shanghai-huabin-longchuan-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between, front, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Paired rows on Baise Road. Preserve the actual baked rings for exact
// wall/roof retirement. Align the ground-floor shopfronts separately:
// pitched roofs appear displaced from the kerb in oblique aerial views.
function shopRow(key:string, id:number, points:Plan, a:Point, b:Point, depth:number, bays:number, north:boolean) {
  const f=front(a,b), w=length(a,b),r=w/2;
  const outline:Plan=[a,b,planPoint(f,-r,-depth),planPoint(f,r,-depth)];
  return {id:'way/'+id,points,height:12,key:'huabinLongchuan'+key,outline,w,depth,bays,north};
}
export const baiseArcades=[
  shopRow('BaiseShops',1215497459,[[-6342.2,12135.4],[-6339.1,12122.6],[-6287.1,12132.8],[-6289.1,12144.4]],
    [-6289.1,12141.55],[-6341.81,12131.43],11.91,16,true),
  shopRow('BaiseMarket',1215497460,[[-6392.7,12120.9],[-6388,12106.2],[-6347.6,12119.5],[-6349.9,12133.3]],
    [-6350.81,12129.94],[-6392.21,12117.07],12.56,12,true),
  shopRow('BaiseCourt',1194290350,[[-6331.4,12163],[-6283.6,12172.3],[-6286,12185.7],[-6333.8,12175.9]],
    [-6331.4,12159.58],[-6283.86,12168.37],12.68,14,false),
  shopRow('BaiseLane',1194290349,[[-6385.5,12160.4],[-6381.7,12148.7],[-6344.3,12160.9],[-6348.7,12173.2]],
    [-6381.7,12145.14],[-6344.69,12156.99],12.24,12,false),
];
export type BaiseArcade=typeof baiseArcades[number];
export const podium=3.96, storey=2.867, eave=podium+5*storey;
export function baiseBuildings(keys:ReadonlySet<string>):ShanghaiPolygon[] {
  return baiseArcades.filter(row=>keys.has(row.key)).map(({id,outline})=>({
    kind:'building',id,height:eave+2.08,points:[...outline,outline[0]],
  }));
}

// Cut each apron where the existing footway changes gradient. At the
// loading bays the shop sill remains at 17 cm even as the pavement falls.
type Landing={curb:Point;edge:Point;y:number};
export function aprons(row:BaiseArcade){
  const [a,b]=row.outline,side=row.north?'north':'south';
  const panels:[Landing,Landing][]=[];
  for(let i=1;i<verges.length;i++){
    const u=verges[i-1][side],v=verges[i][side];
    const east=Math.min(u.edge[0],Math.max(a[0],b[0]));
    const west=Math.max(v.edge[0],Math.min(a[0],b[0]));
    if(east-west<.012)continue;
    const landing=(x:number):Landing=>{
      const t=(x-u.edge[0])/(v.edge[0]-u.edge[0]);
      const curb=between(u.edge,v.edge,t),edge=between(a,b,(x-a[0])/(b[0]-a[0]));
      return {curb,edge,y:u.y+(v.y-u.y)*t};
    };
    const first=landing(east),last=landing(west);
    const gap=({curb,edge}:Landing)=>(curb[1]-edge[1])*(row.north?1:-1);
    const f=gap(first),l=gap(last);
    if(f<=0&&l<=0)continue;
    const cross=()=>landing(east+(west-east)*f/(f-l));
    panels.push([f<0?cross():first,l<0?cross():last]);
  }
  return panels;
}
export function paveAprons(terrain:ShanghaiTerrain,keys:ReadonlySet<string>) {
  for(const row of baiseArcades)if(keys.has(row.key)){
    for(const [a,b] of aprons(row))walkway(terrain,a,b);
  }
}
