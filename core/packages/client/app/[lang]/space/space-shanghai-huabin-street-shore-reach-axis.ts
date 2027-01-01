import type { Plan } from './space-shanghai-block';
import type { GradeCorner } from './space-shanghai-huabin-street-grade';
import { northHead, northWall } from './space-shanghai-huabin-street-shore-north-plan';
import { northApproach } from './space-shanghai-huabin-street-span-plan';
import { offsetPoint } from './space-shanghai-plan-path';

// In the north, 1119094372 runs beside the avenue and 730656915 turns
// across the park. Only the latter bends west into the paved court.
const marinaCycle=northApproach[1].cycle;
export const marinaWalk:Plan=[
  [-4608.3,11729.7],[-4636.3,11847.5],[-4656.1,11853.7],[-4665.8,11925.8],[-4668,11982.4],
];
export const alongBank=(plan:Plan,d:number)=>plan.map((_,i)=>offsetPoint(plan,i,d));
export function bankX(plan:Plan,z:number) {
  let i=1;
  while(i+1<plan.length&&plan[i][1]<z)i++;
  const [x,a]=plan[i-1],[u,b]=plan[i];
  return x+(u-x)*(z-a)/(b-a);
}
const coast:Plan=[[-4581.2,11720.7],[-4596.4,11811],[-4578.4,11815.4],[-4610.5,11966.1],[-4629.6,11964.7]];
export const bankLevel=northWall[0][1][1];
export const reachWall:GradeCorner[][]=[1,2,3].map(i=>
  [.026,.672].map((d):GradeCorner=>[offsetPoint(coast,i,d),bankLevel]));
reachWall.push(northWall[0]);
export const reachStart=reachWall[0][1][0][1];
export const reachEnd=northHead[0][0][1];

// Follow the red strip beside the pale riverside walk. Widen as it
// approaches the bridge, sharing the full last section with the ramp.
export const reachRun:Plan=[
  [-4606.34,reachStart],[-4607.38,11819.14],[-4608.91,11828.67],[-4611.77,11840.51],
  [-4616.429,11851.5],[-4619.31,11861.23],[-4621.17,11874.1],[-4624.1,11888.427],
  [-4627.3,11904.8],[-4629.79,11922.7],[-4632.27,11935.8],[-4633.91,11944.4],
  [-4635.27,11952.1],[-4635.81,11956.1],[-4636.795,11960.1],[(northHead[3][0][0]+northHead[4][0][0])/2,reachEnd],
];
export const marinaCurb=alongBank(marinaCycle,-1);
export const marinaLeft=alongBank(marinaWalk,1.471);
export const marinaRight=alongBank(marinaWalk,-1.471);
