import type { SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { diningFloor, east, pujiangCourt, sixPoint, south, west } from './space-shanghai-banks31-nanmatou-pujiang-plan';
import type { Plan } from './space-shanghai-block';

export const verandaKey='nanmatouPumingVeranda';
export const patioEnd=-21.137,patioWest=west+.127;
export const patio:Plan=[[south,east],[patioEnd,east],[patioEnd,patioWest],[south,patioWest]];
export const patioAcc=[-26.062,-23.382];
export const patioStairs=[1,2].map(i=>{
  const a=east-.367*(3-i),b=east-.367*(2-i);
  const [x,y]=patioAcc;
  return {level:pujiangCourt+i*.149,shape:[[x,a],[y,a],[y,b],[x,b]] as Plan};
});
export const patioRailTop=diningFloor+1.086;
export const patioRailLines:Plan[]=[
  [[south+.323,east+.198],[patioAcc[0],east+.198]],
  [[patioAcc[1],east+.198],[patioEnd-.181,east+.198],[patioEnd-.181,patioWest-.181],
    [south+.342,patioWest-.181]],
];

export const forecourt:Plan=[
  [-56.674,80.131],[-54.612,77.751],[-38.635,78.419],[-29.764,77.815],
  [-20.878,79.184],[-14.622,81.281],[-11.328,85.142],[-10.534,95.221],
  [-13.812,101.134],[-21.811,104.194],[-56.674,104.716],
];
export const edgePaving:Plan=[
  [-56.674,104.417],[-21.814,103.729],[-14.837,100.012],[-10.324,99.185],
  [-5.321,103.571],[-2.413,105.344],[-56.674,106.284],
];
export const edgeGrade=-.671;
export const bayFloor=-.584;
export const bayPanels:Plan[]=[
  [[-19.614,86.815],[-12.983,86.815],[-12.983,91.462],[-19.614,91.462]],
  [[-19.614,93.847],[-12.983,93.847],[-12.983,98.117],[-19.614,98.117]],
];
export const urns=[87.331,97.875];

export function bindPujiangCourt(terrain:Paving,keys:ReadonlySet<string>) {
  if(!keys.has(verandaKey))return;
  const pave=(plan:Plan,y:number)=>terrain.addPaving(pavingJoint(plan).map(q=>sixPoint(...q)),()=>y);
  pave(forecourt,pujiangCourt);
  pave(edgePaving,edgeGrade);
  for(const bay of bayPanels) pave(bay,bayFloor);
  pave(patio,diningFloor);
  for(const {shape,level} of patioStairs) pave(shape,level);
}

export function bindPujiangPots(site:SiteWriter,keys:ReadonlySet<string>) {
  if (!keys.has(verandaKey))return;
  const {box}=site(verandaKey,nanzhanAxis);
  for (const v of urns) box(-26.589,v,.704,.704,1.197);
}
