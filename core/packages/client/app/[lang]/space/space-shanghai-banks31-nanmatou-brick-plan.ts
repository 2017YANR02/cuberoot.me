import { siteAxis, type Axis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import type { Plan } from './space-shanghai-block';

// Local u follows service road 1518639308 away from the river. Positive v
// faces the car park under Nanpu Bridge. The two bridge legs are fixed.
export const brickAxis:Axis=[[392,5157.3],[468.7,5185.3]];
export const atBrick=siteAxis(brickAxis);
export const brickKey='nanmatouNanpuBrick';
export const brickRoofKey='nanmatouNanpuBrickRoof';
export const brickFloor=-.566;
export const courseY=2.786,storey=3.471;
export const brickFourth=courseY+3*storey;
export const brickFifth=brickFourth+storey;
export const brickWest=2.553,brickStep=19.761,brickEast=52.612;
export const southFace=15.355,courtFace=14.568,stairFace=12.621,streetFace=3.054;
export const recessWest=29.178,recessEast=33.793,returnEast=50.813;

export const westPlan:Plan=[
  [brickWest,4.171],[13.744,4.171],[13.744,3.334],[brickStep,3.334],
  [brickStep,southFace],[brickWest,southFace],
];
export const eastPlan:Plan=[
  [brickStep,3.334],[21.122,3.334],[21.122,streetFace],[brickEast,streetFace],
  [brickEast,9.477],[returnEast,9.477],[returnEast,courtFace],[recessEast,courtFace],
  [recessEast,stairFace],[recessWest,stairFace],[recessWest,southFace],[brickStep,southFace],
];
export const fifthPlan:Plan=[...eastPlan.slice(0,8),[recessEast,southFace],eastPlan[11]];
export const brickPlan:Plan=[...westPlan.slice(0,3),...eastPlan,westPlan[5]];
export const westDoor=11.104,eastDoor=41.49;
export const windowCentres=(a:number,b:number,n:number)=>
  Array.from({length:n},(_,j)=>a+(b-a)*(j+.5)/n);

export function bindNanpuBrickGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if(!keys.has(brickKey))return;
  const {wall}=site(brickKey,brickAxis);
  wall(brickFourth+.65,westPlan);
  wall(brickFifth+.65,eastPlan);
}
