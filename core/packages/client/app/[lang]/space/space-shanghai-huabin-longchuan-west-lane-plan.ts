import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bankSouthEnd, quayStart, shoreTurn, southCorner, southFoot, southPad } from './space-shanghai-huabin-longchuan-foot-plan';
import { bridgeWorld, longchuanSection } from './space-shanghai-huabin-longchuan-span-plan';

export const westBank='huabinLongchuanWestBank',westLane='huabinLongchuanWestLane';
// Keep every original corner for the old skyline and the new base. The
// staggered riverside wing contains five successive roof offsets.
export const westOriginals:{id:string;key:string;height:number;points:Plan}[]=[
  {id:'way/1395635479',key:westBank,height:12,points:[
    [-6386.7,11570.4],[-6405.7,11576.6],[-6407,11572.9],[-6412.3,11574.7],
    [-6414.9,11566.7],[-6409.9,11565],[-6409.3,11567],[-6389.9,11560.6],
  ]},
  {id:'way/1395635478',key:westBank,height:12,points:[
    [-6463.9,11583.3],[-6474.1,11587.8],[-6475.8,11584.2],[-6481.3,11586.6],
    [-6486,11576.1],[-6468.6,11568.4],[-6466.8,11572.4],[-6456.9,11568],
    [-6455.1,11572.1],[-6444.8,11567.5],[-6442.9,11571.7],[-6432.8,11567.2],
    [-6431.1,11571.1],[-6421,11566.7],[-6414.4,11581.5],[-6425.1,11586.3],
    [-6426.9,11582.1],[-6437.8,11587],[-6439.8,11582.5],[-6449.3,11586.8],
    [-6451.3,11582.4],[-6462.1,11587.2],
  ]},
  {id:'way/1395635471',key:westLane,height:12,points:[
    [-6454.5,11620.9],[-6461.8,11623.8],[-6462.8,11621.3],[-6464.8,11622.1],
    [-6468.3,11613.4],[-6438.2,11601.4],[-6437.4,11603.4],[-6421.9,11597.2],
    [-6417.2,11609],[-6425.4,11612.2],[-6426.1,11610.5],[-6428.8,11611.5],
    [-6428,11613.4],[-6433.5,11615.5],[-6434.6,11612.7],[-6438,11613.1],
    [-6451.5,11619.7],[-6452.1,11618.4],[-6455.1,11619.6],
  ]},
  {id:'way/1395635470',key:westLane,height:12,points:[
    [-6442.5,11647.6],[-6449.8,11650.5],[-6450.8,11648],[-6452.8,11648.8],
    [-6456.3,11640.1],[-6426.1,11628.1],[-6425.3,11630.1],[-6409.9,11623.9],
    [-6405.2,11635.7],[-6413.4,11638.9],[-6414.1,11637.2],[-6416.7,11638.2],
    [-6416,11640.1],[-6421.4,11642.2],[-6422.5,11639.4],[-6425.9,11639.8],
    [-6439.5,11646.4],[-6440,11645.1],[-6443,11646.3],
  ]},
  {id:'way/1395635472',key:westLane,height:12,points:[
    [-6425.3,11660],[-6408.8,11653.9],[-6404.5,11665.7],[-6420.9,11671.7],
  ]},
];
function house(i:number,levels:number,pitch:number,rise:number,yaw:number){
  const {id,key,points}=westOriginals[i];
  return {id,key,points,levels,pitch,eave:.29+levels*pitch,rise,yaw:-yaw*Math.PI/180};
}
export const bankHouses=[
  house(0,6,2.936,1.824,18.48),house(1,7,3.047,2.234,23.96),
  house(2,6,3.062,2.091,21.74),house(3,6,2.955,1.978,21.74),house(4,3,3.159,1.995,20.08),
];
export type BankHouse=typeof bankHouses[number];

// The stone bridge balustrade ends a few metres short of the shop.
// A simple metal rail separates that part of the sidewalk from the bank.
const section=longchuanSection;
export const railA=bridgeWorld(-section.post,section.length/2+.187);
export const railB:Point=[-6267.939,11550.298];
export const courtSplit:Point=[-6411.6,11644.13],southExit:Point=[-6376.9,11705.33];
const between=([x,z]:Point,[u,v]:Point,t:number):Point=>[x+(u-x)*t,z+(v-z)*t];
const sectionA=southFoot,sectionB=southPad;
const bendA:Point=[-6311.82,11552.16],bendB:Point=[-6308.602,11552.16];
export const bendHead=[bendA,bendB];
export const bankWalk:Plan=[
  sectionA,[-6379.92,11551.28],[-6356.9,11550.28],[-6327.15,11548.72],[-6309.56,11547.81],
  [-6296.2,11546.823],[-6285.02,11546.501],[-6275.6,11545.611],[-6269.1,11545.621],
  [-6268.82,11547.721],[-6275.6,11547.093],[-6285.02,11549.147],[-6296.2,11550.21],
  bendB,bendA,[-6327.15,11552.02],[-6356.9,11553.83],[-6379.92,11554.741],sectionB,
];

// Keep a narrow continuous line from the river round the short block
// to the three walks between the longer rows on the east.
const centre:Plan=[
  [-6418.369,11563.792],[-6416.008,11571.42],[-6412.528,11577.78],[-6411.842,11581.29],
  [-6410.84,11586.31],[-6410.737,11590.09],[-6409.76,11598.22],[-6408.21,11606.16],
  [-6406.511,11616.328],[-6405.713,11619.553],[-6403.587,11624.273],
  [-6400.413,11636.863],[-6400.591,11641.56],[-6401.84,11652.217],
  [-6398.616,11662.345],[-6394.776,11675.279],[-6393.562,11678.464],[-6388.46,11691.61],
];
const left=centre.map(([x,z]):Point=>[x-1.524,z]),right=centre.map(([x,z]):Point=>[x+1.524,z]);
const split=between(shoreTurn,courtSplit,.36),end=between(courtSplit,southExit,.82);
const elm:Point=[-6473.8,11606.991];
const lane=(a:number,b:number):Plan=>[
  ...left.slice(a,b+1),...right.slice(a,b+1).reverse(),
];
const corner:Plan=[
  sectionA,southCorner,[-6420.331,11560.482],left[0],right[0],[-6416.393,11559.436],sectionB,
];
const westYards=[
  {
    key:westBank,
    points:[quayStart,shoreTurn,split,elm,[-6488.6,11608.4],[-6489.76,11566.45],bankSouthEnd] as Plan,
    paths:[
      corner,lane(0,5),
      [left[4],left[5],[-6454.24,11606.324],[-6464.37,11608.409],[-6465.13,11605.657],[-6454.817,11603.471]],
    ] as Plan[],
    trees:[
      [-6427.64,11563.73],[-6436.86,11564.38],[-6444.81,11564.97],[-6454.78,11565.72],
      [-6462.29,11566.96],[-6470.668,11566.341],[-6479.39,11570.475],[-6411.98,11559.73],
      [-6426.25,11589.316],[-6438.42,11593.147],[-6446.6,11591.513],[-6455.819,11589.555],
      [-6465.894,11592.864],[-6472.45,11593.545],[-6480.453,11590.138],[-6482.432,11600.687],
    ] as Plan,
  },
  {
    key:westLane,
    points:[split,courtSplit,end,[-6424.277,11694.161],[-6438.447,11665.039],[-6465.884,11643.118],elm] as Plan,
    paths:[
      lane(5,17),[left[8],left[9],[-6453.703,11636.803],[-6454.816,11633.834]],
      [left[12],left[13],[-6423.523,11657.389],[-6424.77,11654.183],[-6407.316,11647.82]],
    ] as Plan[],
    trees:[
      [-6418.939,11600.274],[-6413.22,11604.772],[-6420.676,11614.594],[-6429.833,11618.117],
      [-6440.349,11622.224],[-6450.438,11626.223],[-6459.13,11629.775],[-6434.287,11648.924],
      [-6423.68,11646.191],[-6414.712,11643.078],[-6407.45,11642.721],[-6429.972,11660.146],
      [-6402.431,11661.367],[-6405.297,11669.425],[-6412.712,11672.112],[-6420.064,11675.438],
      [-6420.539,11684.073],[-6402.99,11682.183],[-6394.139,11688.674],
    ] as Plan,
  },
];

// Both ends of each cross-path use the actual edge of the adjoining
// polygon so the paving and terrain meet without overlaid caps.
export function joinWest(upper:Plan,lower:Plan,bank:Plan){
  const links:Plan[][]=[
    [[right[2],right[3],bank[0],bank[3]]],
    [[right[8],right[9],upper[1],upper[2]],[right[15],right[16],lower[1],lower[2]]],
  ];
  return westYards.map((yard,i)=>({...yard,paths:yard.paths.concat(links[i])}));
}
export function bankFootprints(keys:ReadonlySet<string>,includeRail:boolean){
  const out:ShanghaiPolygon[]=[];
  for(const {key,id,points,eave,rise}of bankHouses){
    if(keys.has(key))out.push({id,kind:'building',height:eave+rise,points:[...points,points[0]]});
  }
  if(includeRail){
    const at=([x,z]:Point,s:number):Point=>[x+s*.091,z-s*.021];
    out.push({id:'longchuanQuayRail',kind:'building',height:1.183,
      points:[at(railA,-1),at(railB,-1),at(railB,1),at(railA,1),at(railA,-1)]});
  }
  return out;
}
