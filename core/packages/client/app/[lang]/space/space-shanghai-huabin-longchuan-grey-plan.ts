import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { along, passageNorth, passageMouth } from './space-shanghai-huabin-longchuan-passage-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const greyKey='huabinLongchuanGreyRows';
export const greyOrigin:Point=[-6287.6,11689.44];
function row(east:Point,width:number,depth:number,degrees:number,pitch:number){
  const yaw=degrees*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(x:number,z:number):Point=>[east[0]+x*c+z*s,east[1]-x*s+z*c],d=depth*.5;
  return {points:[p(-width,-d),p(0,-d),p(0,d),p(-width,d)],
    width,depth,pitch,eave:pitch*6+.33};
}
// The profile of the east gables varies. Keep the service strip behind
// the small shops clear of their nearest corners.
export const greyRows=[
  row([-6262.34,11647.41],34.62,11.73,19.26,3.024),
  row([-6262.99,11678.59],73.13,13.22,20.14,3.092),
  row([-6263.76,11710.39],28.66,11.86,19.18,3.072),
];
const shop=(t:number,depth=0):Point=>[-6256.14-.02*(t-11639)-depth,t-depth*.02];
export const shoppingStrip:Plan=[shop(11638.47),shop(11724.72),shop(11724.72,3.426),shop(11638.47,3.426)];
export const shopGrade=-.604;
export const greyLawn:Plan=[
  [-6293.57,11642.11],[-6253.3,11628.25],[-6255,passageMouth[0]],along(1.15,-4.84),passageNorth,
  [-6352.51,11697.73],[-6306.04,11673.85],
];
export const greyWalk:Plan=[shop(11636.931,-1.429),shop(11725.013,-1.429),shop(11725.013,4.3),shop(11636.931,4.3)];
export const greyTrees:Plan=[
  [-6266.93,11636.31],[-6276.97,11640.17],[-6284.12,11641.61],
  [-6266.37,11661.22],[-6281.27,11667.76],[-6290.38,11670.89],[-6301.81,11676.77],
  [-6313.62,11683.56],[-6319.21,11686.22],[-6331.05,11692.81],
  [-6268.52,11696.12],[-6274.7,11698.39],[-6282.55,11701.39],[-6298.12,11704.76],
  [-6305.91,11708.85],[-6318.11,11716.27],[-6331.03,11719.09],[-6343.43,11721.44],
  [-6277.18,11725.74],[-6288.77,11730.64],
];

export function greyPaving(t:ShanghaiTerrain){
  t.addPaving(greyLawn,()=>-.679);
  t.addPaving(greyWalk,()=>shopGrade);
}
export function greyLots():ShanghaiPolygon[]{
  const lot=(id:string,points:Plan,height:number):ShanghaiPolygon=>({
    id:greyKey+'/'+id,kind:'building',points:[...points,points[0]],height,
  });
  return [
    ...greyRows.map(({points,eave},i)=>lot('gable'+i,points,eave+1.651)),
    lot('shops',shoppingStrip,3.764),
    ...greyTrees.map(([x,z],i)=>lot('tree'+i,[[x-.163,z-.163],[x+.163,z-.163],[x+.163,z+.163],[x-.163,z+.163]],3.59)),
  ];
}
