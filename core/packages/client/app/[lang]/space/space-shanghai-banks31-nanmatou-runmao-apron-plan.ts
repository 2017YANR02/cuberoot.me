import { localStation, siteAxis, type Axis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { entranceLimit, runmaoWest, runmaoY } from './space-shanghai-banks31-nanmatou-runmao-plan';
import { runmaoAxis } from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import type { Plan, Point } from './space-shanghai-block';

// The north end of the private lane in the older survey stops at No. 8.
// Way 1596593160 continues the same lane north into Runmao Road. The
// points at the right kerb are shared by the two building approaches.
export const parkingAxis:Axis=[[604.3,4790.7],[638.6,4808.1]];
export const driveY=-.581;
const fromStreet=siteAxis(runmaoAxis),toLane=localStation(parkingAxis);
const street=(u:number,v=entranceLimit)=>toLane(...fromStreet(u,v));
const bend:Point=[47.473,21.488],mid:Point=[47.607,43.226],end:Point=[47.71,60.372];
const east:Point=[89.86,41.6],west=street(runmaoWest-2.214),notch=street(runmaoWest-2.214,-8.566);
const junction=street(runmaoWest),corner=street(30.154);
const left:Point=[42.246,58.159],right:Point=[47.695,58.159];
const driveRim:Plan=[notch,west,bend,mid,right,left,[42.246,59.939]];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const toStreet=localStation(runmaoAxis);
export const driveRamps=[
  {plan:[notch,street(runmaoWest,-8.566),junction,west],
    level:(x:number,z:number)=>runmaoY+(driveY-runmaoY)*clamp((runmaoWest-toStreet(x,z)[0])/2.214)},
  {plan:[left,right,end,[left[0],end[1]]],
    level:(x:number,z:number)=>runmaoY+(driveY-runmaoY)*clamp((end[1]-toLane(x,z)[1])/(end[1]-left[1]))},
] satisfies {plan:Plan;level:(x:number,z:number)=>number}[];
export const pumingAsphalt:Plan=[
  [1.82,-7.78],[10.46,-9.57],[20.53,-.83],...driveRim,
  [36.19,59.96],[35.71,33.56],[28.51,23.81],[8.71,28.53],
];
export const hotelCourt:Plan=[mid,east,[89.71,72.36],[47.96,71.16],end];
export const cornerCourt:Plan=[west,junction,corner,east,mid,bend];
const paving:Plan[]=[
  // Follow the south and north walls rather than paving a solid
  // building. This leaves the courtyard mouth and the hotel lane open.
  [west,junction,corner,[76.062,6.752],[74.346,7.091],[59.014,15.538],
    [56.429,15.51],[52.123,17.697],[50.976,21.447],[51.945,24.675],[53.553,26.326],
    [53.317,40.481],[82.871,41.107],[82.969,41.692],mid,bend],
  [[76.062,6.752],east,[82.969,41.692],[82.871,41.107],[81.904,28.284],
    [69.038,28.768],[69.517,21.181],[78.369,17.821],[74.414,7.129]],
  [mid,east,[89.786,60.161],[85.402,60.185],[85.326,50.662],[52.153,51.463],
    [52.376,60.332],[51.113,62.266],[51.166,64.076],[53.917,66.574],[54.704,66.605],
    [57.361,65.638],[61.604,66.496],[80.16,66.444],[80.168,60.208],[89.786,60.201],
    [89.71,72.36],[47.96,71.16],end],
];
export const pumingCourt:Plan=[[-43.71,65.91],[42.46,64.67],[44.8,128.16],[40.31,143.97],
  [-14.14,145.51],[-25.66,141.22],[-34.27,110.41],[-43.43,104.66]];
export const courtIsland=[6.91,28.7] as const;
const [startIsland,endIsland]=courtIsland;
export const courtTrees:Point[]=[
  ...Array.from({length:3},(_,i):Point=>[startIsland+(endIsland-startIsland)*(i+.46)/3,70.97]),
  ...Array.from({length:9},(_,i):Point=>[39.28,75.76+i*7.51]),
];

export const pumingPoles:Point[]=[[-37.7,59.28],[32.1,59.28],[48.545,55.31]];
export const hotelTrees=[
  [55.76,45.97,6.47,2.17],[64.19,45.84,7.91,2.81],[75,45.44,6.13,2.66],
] as const;
export const returnKey='nanmatouRunmaoWall';
export const returnLine=29.591;
export const returnEnds=[6.644,45.917];
export const returnBed:Plan=[[19.108,20.903],[26.929,20.973],[26.844,29.438],[16.893,25.912]];
export const returnBeds:Plan[]=[returnBed,
  [[-8.214,31.55],[-4.433,22.143],[-2.007,22.992],[-5.544,31.497]],
];
export const returnTrees=[[22.272,23.572,5.489,1.914],[-5.119,26.846,5.611,1.822]] as const;
export const returnFloor=-.568;

export function bindPumingPaving(terrain:Paving,keys:ReadonlySet<string>,axis:Axis) {
  if (keys.has('nanmatouPuming')) {
    const at=siteAxis(axis);
    // Stop east of the older parking stalls to leave their physical
    // occupancy and the old building switch independent of this lane.
    const drive:Plan=[[39.258,-.231],...driveRim,[39.261,59.949]];
    terrain.addPaving(pavingJoint(drive).map(q=>at(...q)),()=>driveY);
    terrain.addPaving(pavingJoint(pumingCourt).map(q=>at(...q)),()=>driveY);
    for (const {plan,level} of driveRamps) terrain.addPaving(pavingJoint(plan).map(q=>at(...q)),level);
    for (const shape of paving) terrain.addPaving(pavingJoint(shape).map(q=>at(...q)),()=>returnFloor);
  }
  if (keys.has(returnKey)) {
    const at=siteAxis(runmaoAxis);
    for (const shape of returnBeds) terrain.addPaving(shape.map(q=>at(...q)),()=>-.486);
  }
}

export function bindPumingGround(site:SiteWriter,keys:ReadonlySet<string>,axis:Axis) {
  if (keys.has('nanmatouPuming')) {
    const {box}=site('nanmatouPuming',axis);
    for (const [u,v,h] of hotelTrees) box(u,v,h*.043,h*.043,h*.45);
    for (const [u,v] of pumingPoles) box(u,v,.172,.172,5.696);
    for (const [u,v] of courtTrees) box(u,v,.463,.463,2.417);
  }
  if (keys.has(returnKey)) {
    const {box,block}=site(returnKey,runmaoAxis);
    block(returnLine-.213,returnEnds[0],returnLine+.213,returnEnds[1],3.173);
    for (const [u,v,h] of returnTrees) box(u,v,h*.048,h*.048,h*.461);
  }
}
