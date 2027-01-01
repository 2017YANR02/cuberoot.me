import type { Plan, Point } from './space-shanghai-block';
import { quay, quayWalk } from './space-shanghai-huabin-garden-bank-plan';
import {
  flightStation, flightTop, parapetLevel, pavement, pingfuPoint as at, span, tail,
} from './space-shanghai-huabin-garden-quay-bridge-plan';
import {
  bankEdge, bankPavingLevel, canalSection, quayReturn, southCut,
  waterfrontStone, type HuabinGardenRail,
} from './space-shanghai-huabin-garden-shore-plan';
import { juxinBoundary } from './space-shanghai-huabin-juxin-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { between } from './space-xuhui-survey';

// Continue from the exact mitres of the cropped street mesh. Offsetting
// a single new line across the old cut leaves a wedge at either end.
const join=quayReturn[quayReturn.length-1];
const upper:Plan=[at(pavement,0),at(19.77,-3.41),join];
export function pingfuWest(d:number) {
  return [
    at(pavement,-d*Math.hypot(1,3.41/(19.77-pavement))),
    offsetPoint(upper,1,-d),quay(d)[0],
  ];
}
const bend:Point=[-5259.6,12628.2],next:Point=[-5240.6,12617.3];
const cropped:Plan=[southCut(next,bend),next,[-5228.6,12607.9]];
const full:Plan=[[-5313.8,12672.99],[-5302.13,12661.14],[-5289.56,12648.89],
  [-5276.99,12639.53],bend,cropped[0]];
export function pingfuEast(d:number):Plan {
  return [1,2,3,4].map(i=>offsetPoint(full,i,d)).concat([bankEdge(cropped,d)[0]]);
}
export const flightPoint=(d:number)=>at(pavement,flightStation(d));
const waterSide=-1.35,rail=pingfuEast(waterSide);

// The next turn of 544043620 remains visible between the bridge beams.
// Keep the coping square to the west fascia, not to the river centreline.
function beyond(side:number,v:number,u1:number,v1:number,rest:Plan) {
  const line=[at(-pavement,v),at(u1,v1),...rest];
  const scale=Math.hypot(1,(v1-v)/(u1+pavement));
  return (d:number)=>line.map((_,i)=>i?offsetPoint(line,i,-side*d):at(-pavement,v+side*d*scale));
}
export const outsideNorth=beyond(-1,3.38,-16.7,7.67,[
  [-5347.64,12669.41],[-5353.55,12680.32],[-5361.79,12697.16],
  [-5365.25,12699.61],[-5367.83,12708.87],[-5370.12,12717.2],
]);
export const outsideSouth=beyond(1,span-.96,-15.75,29.21,[
  [-5336.1,12684.07],[-5337.04,12689.48],[-5342.8,12703.34],
  [-5349.5,12713.74],[-5353.8,12723.82],
]);
export const pingfuBanks:Plan=[
  ...upper.slice(0,-1).reverse(),...outsideNorth(0),...outsideSouth(0).reverse(),
  flightPoint(waterSide),...rail.slice(0,-1),
];

export const pingfuCanals=[pingfuWest,outsideNorth,outsideSouth].map(canalSection);
const upperBand=(a:number,b:number)=>[...pingfuWest(a),...pingfuWest(b).reverse()];
const lowerBand=(a:number,b:number)=>[...pingfuEast(a),...pingfuEast(b).reverse()];
const section=(key:string,points:Plan,level:number,bottom=-.847)=>({key,points,level,bottom});
const estate=juxinBoundary.slice(2);
const corner=southCut(estate[0],juxinBoundary[1]);
const inland:Plan=[...pingfuWest(3.4),southCut(at(pavement,-7),at(pavement,-16))];
const lowerGrass:Plan=[...pingfuEast(.98),corner,...estate,at(pavement,tail+4.17),flightPoint(.98)];
export const pingfuStone=pingfuCanals.flatMap(({lawn,body,cap})=>[
  {key:'grass',...lawn},{key:'quay-stone',...body},{key:'curb',...cap},
]);
export const pingfuGround=[
  section('grass',inland,-.716),
  // The planted triangle on the southwest abutment stops at the
  // oblique edge of the paved yard. Match the toes of both retaining walls.
  section('grass',[...outsideSouth(3.4).slice(0,4),[-5326.42,12686.54],
    at(-pavement,47.31),at(-pavement,tail)],-.716),
  section('flags',upperBand(3.36,5.52),quayWalk),
  section('curb',upperBand(3.28,3.42),quayWalk+.005),
  section('curb',upperBand(5.49,5.62),quayWalk+.005),
  section('seat',lowerBand(waterSide-.321,-1.13),waterfrontStone.level,waterfrontStone.bottom),
  section('flags',lowerBand(-1.019,1.019),bankPavingLevel),
  section('curb',lowerBand(-1.132,-.93),bankPavingLevel+.004),
  section('curb',lowerBand(.93,1.19),bankPavingLevel+.004),
  section('shoulder',lowerGrass,-.7,-.984),
];

// The stair clears the abutment. Each riser is also the physical support
// of that tread. Only the riverside parapet turns upwards beside the flight.
const count=13,rise=(flightTop-bankPavingLevel)/count;
const betweenSteps=(d:number,index:number)=>between(flightPoint(d),pingfuEast(d)[0],index/count);
export const pingfuSteps=Array.from({length:count},(_,i)=>{
  const path=(d:number)=>[betweenSteps(d,i),betweenSteps(d,i+1)];
  const band=(a:number,b:number)=>[...path(a),...path(b).reverse()];
  const level=flightTop-rise*i;
  const top=parapetLevel+(waterfrontStone.top-parapetLevel)*i/count;
  const end=parapetLevel+(waterfrontStone.top-parapetLevel)*(i+1)/count;
  return {
    tread:section('flags',band(-1.132,1.19),level),
    side:section('seat',band(waterSide-.321,-1.13),level+.15,waterfrontStone.bottom),
    // Keep the entire 61 mm strip on the tread it belongs to. Centring
    // the trim on the riser would leave an unsupported lip below it.
    path:path(waterSide),nose:[betweenSteps(-1.122,i+.824),betweenSteps(1.174,i+.824)] as Plan,
    garden:path(1.083),top,end,
  };
});
export const pingfuRails:HuabinGardenRail[]=[
  {path:rail,bottom:waterfrontStone.bottom,top:waterfrontStone.top,width:waterfrontStone.width},
  ...pingfuSteps.map(({path,top})=>({path,top,bottom:waterfrontStone.bottom,width:waterfrontStone.width})),
  ...pingfuSteps.map(({garden,top})=>({path:garden,top:top-.19,bottom:-.847,width:.084})),
];
const west=pingfuWest(2.05),east=pingfuEast(3.31);
const grove=outsideSouth(2.06);
const tree=(row:Plan,i:number,t:number,h:number,r:number):[number,number,number,number]=>
  [...between(row[i],row[i+1],t),h,r];
export const pingfuTrees:[number,number,number,number][]=[
  tree(west,0,.34,6.31,2.81),tree(west,0,.94,6.87,2.47),tree(west,1,.55,6.75,2.65),
  tree(east,0,.12,6.58,2.49),tree(east,0,.53,5.79,2.19),tree(east,0,.86,5.72,2.23),
  tree(east,1,.4,4.93,1.73),tree(east,1,.85,4.72,1.76),
  tree(east,2,.32,4.14,1.53),tree(east,2,.74,4.73,1.77),tree(east,3,.55,5.21,1.89),
  tree(grove,0,.72,6.22,2.56),tree(grove,1,.51,6.68,2.91),tree(grove,2,.39,6.45,2.75),
  tree(grove,3,.32,6.97,3.12),tree(grove,3,.8,7.26,3.29),tree(grove,4,.42,7.53,3.27),
  tree(grove,5,.14,6.87,3.06),tree(grove,5,.78,6.51,3.02),
  [-5327.9,12681.26,7.32,3.16],
];
