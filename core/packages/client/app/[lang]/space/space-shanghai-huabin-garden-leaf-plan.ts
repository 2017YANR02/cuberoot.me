import type { Plan, Point } from './space-shanghai-block';
import {
  aprons, bayApproach, bayPad, border, drives, lane, type ParkingRow, paving, walks,
} from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { contains } from './space-shanghai-sightlines';
import { between, cubic, heading, pathDistance } from './space-xuhui-survey';

// The two 2018 nadirs show an asymmetric widening and two benches along
// its short arc. The longer path through it stays on the original curve.
export const pocketOrigin:Point=[-5185.322,12352.91];
const at=frame(pocketOrigin,-.76);
const left=at(-7.206,.023),right=at(7.267,.194);
export const pocket:Plan=[
  ...cubic(left,at(-3.384,-4.988),at(2.429,-5.262),right,18),
  ...cubic(right,at(2.78,2.948),at(-2.89,3.01),left,18).slice(1,-1),
];
const ring=[pocket[pocket.length-1],...pocket,pocket[0]];
export const pocketField=pocket.map((_,i)=>offsetPoint(ring,i+1,.184));
export const pocketLevel=paving+.006;
// Carry the small, paved corner through to the junction at the east tip.
export const pocketJoin=[at(5.021,-.834),at(5.732,-1.904),at(8.469,-1.733),at(7.267,.194),at(6.085,.112)];
export const pocketJoinLevel=paving-.019;
export const pocketSeats=[25,33].map(i=>{
  const centre=offsetPoint(ring,i+1,-.359);
  const yaw=heading(ring[i+2],ring[i]),edge=frame(centre,yaw);
  return {centre,yaw,points:border([edge(-1.149,0),edge(1.149,0)],.963),
    footprint:border([edge(-1.034,.028),edge(1.034,.028)],.613)};
});

// The end of the northern path disappears behind the roof. Join the
// surveyed apron around the west wall, clear of the projecting stair.
const front=aprons.find(a=>a.way===1302204175)!.points;
const apronEdge=between(front[0],front[front.length-1],.181);
const endpoint=between(apronEdge,front[2],.022);
export const pocketNorth=[
  ...cubic(walks[9][7],[-5179.29,12342.17],[-5180.94,12337.94],[-5179.67,12334.19],8),
  ...cubic([-5179.67,12334.19],[-5178.04,12329.12],[-5186.072,12333.53],[-5185.789,12326.85],12).slice(1),
  ...cubic([-5185.789,12326.85],[-5186.227,12323.82],[-5187.542,12317.192],endpoint,9).slice(1),
];
export const pocketWest=cubic(at(-5.75,-.302),[-5194.75,12358.15],[-5196.582,12359.61],[-5196.79,12364.228],12);
export const pocketWalks=[{path:pocketNorth,span:1.906},{path:pocketWest,span:1.712}];
export const pocketPathLevel=paving-.029;
export const padAngle=heading(pocketNorth[2],pocketNorth[4])+Math.PI/2;
const pad=frame(offsetPoint(pocketNorth,3,2.403),padAngle);
export const pocketPad=[pad(-1.426,-1.486),pad(1.426,-1.486),pad(1.426,1.486),pad(-1.426,1.486)];
export const pocketPadLevel=paving-.015;
export const pocketSeatLevel=paving-.008;

// Cars stand at right angles to the short aisle in the west view. Tie
// its southern edge directly into the side of the existing access lane.
export const pocketParking:ParkingRow=[[-5191.43,12362.738],[-5188.783,12374.842],5,6.074,7.252];
const bay=bayPad(pocketParking),aisle=bayApproach(pocketParking);
const [a,b,c,d]=aisle;
const [west,east]=[drives[8][2],drives[8][1]];
const edge=(x:number)=>between(west,east,(x-west[0])/(east[0]-west[0]));
const back=bay.slice(0,2);
export const pocketPaths=[
  {key:'asphalt',points:[between(d,a,.014),between(c,b,.018),edge(-5191.04),edge(-5199.89),[-5200.18,12369.91]] as Plan,level:lane-.008},
  {key:'stone',points:border(back.map((_,i)=>offsetPoint(back,i,-.034)),.142),level:lane+.007},
  ...pocketWalks.flatMap(({path,span})=>[
    {key:'stone',points:border(path,span+.219),level:pocketPathLevel-.014},
    {key:'flags',points:border(path,span),level:pocketPathLevel},
  ]),
  {key:'stone',points:pocketPad,level:pocketPadLevel},
  ...pocketSeats.map(({points})=>({key:'curb',points,level:pocketSeatLevel})),
];
export const pocketBays=[{points:bay,level:lane-.009},{points:aisle,level:lane-.014}];

const clearances=[...pocketBays,...pocketPaths].map(({points})=>[...points,points[0]]);
function clear([x,z]:Point,r:number) {
  if(x< -5204 || x> -5172 || z<12311 || z>12378) return true;
  return clearances.every(p=>!contains(p,x,z) && pathDistance(x,z,p)>r);
}
export function pocketTree(pt:Point):Point {
  return contains(bay,...pt)?[-5193.02,12360.79]:pt;
}
const planting:Plan=[
  [-5183.93,12338.245],[-5182.631,12343.437],[-5187.627,12331.667],[-5176.51,12336.44],
  [-5197.218,12358.183],[-5192.981,12360.767],[-5186.937,12363.349],[-5185.764,12368.331],
  [-5202.645,12370.633],[-5201.863,12362.834],[-5172.914,12345.785],
];
export function pocketCover(pt:Point):Point {
  if(clear(pt,1.028)) return pt;
  const error=([x,z]:Point)=>(x-pt[0])**2+(z-pt[1])**2;
  const centre=planting.reduce((a,b)=>error(a)<error(b)?a:b);
  const result=between(centre,pt,.12);
  return clear(result,1.067)?result:centre;
}
