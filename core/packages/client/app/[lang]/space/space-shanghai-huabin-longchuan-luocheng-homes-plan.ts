import type { Plan, Point } from './space-shanghai-block';
import { luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { hallPoint } from './space-shanghai-huabin-longchuan-north-hall-plan';
import { roofRow } from './space-shanghai-huabin-longchuan-upper-plan';

export const luochengHomesKey='huabinLongchuanLuochengHomes';
export const luochengWallKey='huabinLongchuanLuochengWall';
export const luochengHomesOrigin=hallPoint([-36.4,-97.4]);
// Only the old skyline shell uses the fallback heights. Six storeys,
// projecting salmon-coloured bays and the hipped roofs are visible
// in the street and aerial views on either side of the alley.
export const luochengHomesOriginals:{id:string;key:string;points:Plan;height:number}[]=[
  {id:'way/1293818040',key:luochengHomesKey,height:12,points:[
    [-6486.5,11358.7],[-6448.3,11342.8],[-6442.4,11357.1],[-6480.6,11372.9],
  ]},
  {id:'way/1293818041',key:luochengHomesKey,height:12,points:[
    [-6540,11380.8],[-6501.8,11365],[-6495.9,11379.3],[-6534.1,11395.1],
  ]},
];
export const luochengHomes=[
  roofRow(hallPoint([15.813,-101.131]),59.41,13.26,22.87,3.055,[]),
  roofRow(hallPoint([-50.402,-100.973]),44.22,13.458,22.492,3.068,[],3),
];
const at=luochengPoint;
export const luochengHomesWall={
  start:118.56,end:236.17,offset:-7.414,
  points:[at(118.334,-7.173),at(236.384,-7.173),at(236.384,-7.655),at(118.334,-7.655)] as Plan,
};
export const luochengHomesGround={
  key:luochengWallKey,
  points:[at(118.022,-6.581),at(236.52,-6.581),at(236.52,-34.337),at(118.022,-34.337)],
  paths:[
    [at(118.932,-29.669),at(235.434,-29.669),at(235.434,-32.65),at(118.932,-32.65)],
    [at(183.844,-29.669),at(188.941,-29.669),at(188.941,-10.611),at(183.844,-10.611)],
  ],
  trees:[132.16,143.61,154.19,169.47,178.06,194.54,207.4,220.62,230.39]
    .map((u,i):Point=>at(u,-9.024-.548*Math.sin(i*4.874))),
};

