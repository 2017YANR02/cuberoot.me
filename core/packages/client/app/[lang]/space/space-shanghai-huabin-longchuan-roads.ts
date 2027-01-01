import type { Plan } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';

// © OpenStreetMap contributors, ODbL 1.0. See huabin-conservatory.md.
// Projected at 0.1 m like huangpu.json. The opposing centre lines are
// 6.81 to 7.37 m apart. Estimate 6.4 m for each two-lane carriageway.
function longchuan(id:number,points:Plan,bridge=false):ShanghaiRoad {
  return {id,points,name:'龙川北路',kind:'tertiary',width:6.4,oneway:1,bridge,...(bridge?{layer:1}:{})};
}
function luocheng(id:number,points:Plan):ShanghaiRoad {
  return {id,points,name:'罗城路',kind:'residential',width:6,oneway:1,bridge:false};
}
export const longchuanRoads:ShanghaiRoad[]=[
  luocheng(1211521648,[[-6314.3,11312.2],[-6320.3,11318.6]]),
  luocheng(231946808,[[-6320.3,11318.6],[-6313.1,11319.3]]),
  longchuan(1211521651,[[-6313.1,11319.3],[-6314.3,11312.2]]),
  longchuan(1210496347,[
    [-6320.3,11318.6],[-6319.8,11321.1],[-6319,11329.8],[-6317.5,11339.1],[-6312.5,11359.2],
    [-6303.1,11395.6],[-6299.7,11406.2],[-6290.3,11433.9],[-6283.7,11454.1],[-6277.8,11474.4],
    [-6265,11520.8],
  ]),
  longchuan(232038584,[[-6265,11520.8],[-6258.5,11544.4]],true),
  longchuan(232038587,[
    [-6258.5,11544.4],[-6251.6,11570.2],[-6248.6,11584.1],[-6246.4,11597.1],[-6244.6,11611.5],
    [-6243.6,11625.7],[-6243.3,11638.6],[-6249.2,11931.3],[-6249,11954.4],[-6248,11975.9],
    [-6246.1,11994.3],[-6243.4,12011],[-6240,12027.1],[-6231.1,12064.5],[-6212.8,12129.7],
    [-6212.2,12132.1],[-6207.7,12146.4],[-6207.2,12147.9],
  ]),
  longchuan(232038588,[
    [-6200.1,12147],[-6201.6,12142.3],[-6205.4,12130.5],[-6206,12128.2],[-6226.8,12052.5],
    [-6233.2,12025.4],[-6236.6,12009.7],[-6239.2,11993.4],[-6241.1,11975.4],[-6242,11954.2],
    [-6242.2,11931.3],[-6236.3,11638.6],[-6236.6,11625.4],[-6237.7,11610.8],[-6239.4,11596],
    [-6241.7,11582.8],[-6244.8,11568.6],[-6251.4,11543.9],
  ]),
  longchuan(232038583,[[-6251.4,11543.9],[-6257.9,11520.2]],true),
  longchuan(232038585,[
    [-6257.9,11520.2],[-6271.1,11472.5],[-6277.1,11452],[-6283.7,11431.7],[-6293,11404.1],
    [-6300.7,11377.2],[-6305.7,11357.4],[-6310.6,11337.7],[-6312,11328.9],[-6313.1,11319.3],
  ]),
  {id:1270822643,name:'百色路',kind:'tertiary',lanes:2,width:8,oneway:0,bridge:false,
    points:[[-6207.2,12147.9],[-6205.9,12147.7],[-6200.1,12147]]},
  longchuan(1202851735,[
    [-6207.2,12147.9],[-6206.8,12148.9],[-6202.1,12162],[-6201.3,12164.1],[-6172.7,12234.4],
    [-6165.7,12249.5],
  ]),
  longchuan(1202851733,[[-6165.7,12249.5],[-6139.3,12312.2]]),
];
// Baise bends westward at the intersection with Longchuan. Use the
// original ordered centre line for both the traffic graph and the old
// road surface in skyline-261218 (© OpenStreetMap contributors).
export const baiseWestKey='huabinLongchuanBaiseWest';
export const baiseWestRoad:ShanghaiRoad={
  id:47006770,name:'百色路',kind:'tertiary',lanes:2,width:8,oneway:0,bridge:false,
  points:[
    [-6685.9,12057],[-6655.5,12055.8],[-6639.5,12056.4],[-6623.7,12057.7],
    [-6594,12062.9],[-6550.1,12075.9],[-6358.5,12138.8],[-6324.4,12147.7],
    [-6305.3,12150.6],[-6285.3,12152.3],[-6263.8,12152.7],[-6241.3,12151.5],[-6207.2,12147.9],
  ],
};
const anchors:[number,number,number,number][]=[
  [231946809,-1,-6314.3,11312.2],[1211521650,0,-6313.1,11319.3],
  [667543958,0,-6200.1,12147],[1270822642,-1,-6200.1,12147],
  [667543957,0,-6139.3,12312.2],
];

function match(roads:readonly ShanghaiRoad[],includeWest:boolean) {
  const byId=new Map(roads.map(road=>[road.id,road]));
  for(const [id,index,x,z] of anchors){
    const p=byId.get(id)?.points.at(index);
    if(!p||p[0]!==x||p[1]!==z)return;
  }
  const missing:ShanghaiRoad[]=[];
  for(const r of includeWest?[...longchuanRoads,baiseWestRoad]:longchuanRoads){
    const found=byId.get(r.id);
    if(!found){missing.push(r);continue;}
    if(found.width!==r.width||found.oneway!==r.oneway||found.bridge!==r.bridge||
       (found.layer??0)!==(r.layer??0)||found.points.length!==r.points.length||
       r.points.some(([x,z],i)=>found.points[i][0]!==x||found.points[i][1]!==z))return;
  }
  return missing;
}

// Retain all indices and original points. A newer or smaller base map
// can already contain some of these ways, or omit a junction entirely.
export function withLongchuanRoads(roads:ShanghaiRoad[],includeWest=true) {
  const add=match(roads,includeWest);
  return add?.length?[...roads,...add]:roads;
}
export function longchuanActive(roads:readonly ShanghaiRoad[],includeWest=false) {
  return match(roads,includeWest)?.length===0;
}
