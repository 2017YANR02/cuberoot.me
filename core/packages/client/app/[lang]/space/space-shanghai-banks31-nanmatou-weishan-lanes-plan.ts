import { siteAxis, type Axis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan } from './space-shanghai-block';

// Runmao Road has a long, straight eastern arm. This is also the most
// convenient datum for the village entrance, its two alleys and yards.
export const runmaoAxis:Axis=[[639.918,4819.277],[820.188,4836.331]];
export const laneKey='nanmatouWeishanLanes';
export const laneLevel=-.601;
export const westWalk:Plan=[
  [30.699,5.921],[35.723,5.921],[35.723,55.129],[30.256,71.286],
  [30.256,90.493],[40.574,98.114],[40.574,142.538],[45.186,151.352],
  [45.186,166.761],[40.162,166.761],[40.162,152.428],[35.649,143.721],
  [35.649,100.662],[25.184,92.641],[25.184,70.512],[30.699,54.162],
];
const eastWalk:Plan=[[90.118,6.553],[93.404,6.553],[93.404,85.313],[90.118,85.313]];
// x start and end, then v at each of the four corners. The street-facing
// edge in each passage follows the varying setback of its own front door.
export const courtRuns=[
  [93.404,151.136,6.553,6.553,11.405,12.428],
  [35.723,90.118,15.014,13.693,20.154,21.715],
  [93.404,151.136,34.241,33.919,40.133,40.536],
  [35.723,90.118,44.644,43.584,50.028,51.079],
  [93.404,137.743,63.754,62.841,69.23,70.116],
  [30.256,90.118,71.994,71.523,77.709,78.358],
  [40.574,94.908,98.996,99.228,105.396,105.091],
  [40.574,94.908,127.704,127.213,133.143,133.858],
  [45.186,94.908,153.611,153.638,159.684,159.669],
] as const;
export const doorRows:Plan[]=courtRuns.map(([a,b,v0,v1,v2,v3])=>[[a,v0],[b,v1],[b,v2],[a,v3]]);
export const villageWalks=[westWalk,eastWalk,...doorRows];
export const villageCarKey='nanmatouWeishanBays';
export const villageRows=[
  // Leave frequent openings between parked cars. Shared pitch also
  // locates the painted divisions and wheel stops in unoccupied spaces.
  {x:99.476,v:30.126,count:17,slots:[1,3,4,5,8,9,10,12,13,16]},
  {x:47.164,v:39.696,count:14,slots:[1,3,4,9,10,12]},
  {x:98.247,v:59.584,count:13,slots:[4,5,8,9,11]},
  {x:50.194,v:68.441,count:13,slots:[1,4,5,10]},
  {x:45.133,v:95.374,count:15,slots:[1,2,3,6,7]},
  {x:50.141,v:124.519,count:13,slots:[0,1,7,9]},
  {x:52.661,v:150.627,count:10,slots:[0,1,4,8]},
];
export const weishanPitch=2.631;
export const villageCars=villageRows.flatMap(({x,v,slots},i)=>slots.map(j=>({
  u:x+weishanPitch*j,v,width:1.809+.049*(j%3),length:4.414+.147*((i+j)%4),
  height:j%3===0?1.712:1.513,facing:(i+j)%4?1:-1,
})));
export const villageParks:Plan[]=villageRows.map(({x,v,count},i)=>{
  const a=x-weishanPitch*.5,b=a+weishanPitch*count;
  const [l,r,u,t]=courtRuns[i+2];
  const curb=(x:number)=>u+(t-u)*(x-l)/(r-l);
  return [[a,v-2.637],[b,v-2.637],[b,curb(b)],[a,curb(a)]];
});

export const entranceKey='nanmatouWeishanGate';
const [gateWest,alleyEnd,vWest,vEnd]=courtRuns[1];
const gateEast=74.417;
const vEast=vWest+(vEnd-vWest)*(gateEast-gateWest)/(alleyEnd-gateWest);
export const gateApron:Plan=[[gateWest,westWalk[1][1]],[gateEast,westWalk[1][1]],
  [gateEast,vEast],[gateWest,vWest]];
export const gateColumns=[30.388,36.034,39.315];
export const lodgeWalls=[
  [40.151,6.451,50.675,13.832,4.781],
  [50.675,7.512,74.166,13.551,4.213],
  [152.654,22.042,162.179,39.493,5.458],
  [96.205,88.816,105.118,105.413,4.624],
] as const;

export function bindWeishanPaving(terrain:Paving,keys:ReadonlySet<string>) {
  const at=siteAxis(runmaoAxis);
  if (keys.has(entranceKey)) terrain.addPaving(gateApron.map(q=>at(...q)),()=>laneLevel);
  if (keys.has(laneKey)) for (const ring of villageWalks)
    terrain.addPaving(ring.map(q=>at(...q)),()=>laneLevel);
  if (keys.has(villageCarKey)) for (const ring of villageParks)
    terrain.addPaving(ring.map(q=>at(...q)),()=>laneLevel+.024);
}

export function bindWeishanBays(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(entranceKey)) {
    const {box,block}=site(entranceKey,runmaoAxis);
    for (const [a,b,c,d,h] of lodgeWalls) block(a,b,c,d,h);
    block(28.48,6.283,30.388,6.627,2.46);
    for (const u of gateColumns) box(u,7.172,.573,.614,2.418);
    box(35.344,8.593,.358,.433,1.173);
    box(36.471,8.842,.206,.231,1.089);
    box(39.202,8.842,.206,.231,1.089);
    box(38.818,11.994,.867,.624,.872);
    for (const u of [35.844,36.855,38.965]) box(u,7.796,.311,.379,1.626);
  }
  if (keys.has(villageCarKey)) {
    const {box}=site(villageCarKey,runmaoAxis);
    for (const car of villageCars) box(car.u,car.v,car.width+.043,car.length+.061,car.height);
  }
}
