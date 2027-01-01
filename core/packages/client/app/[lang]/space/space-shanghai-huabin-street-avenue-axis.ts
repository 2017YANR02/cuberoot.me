import type { Plan, Point } from './space-shanghai-block';
import { approachEnds, bridgehead, spanWalkWidth, type SpanSide } from './space-shanghai-huabin-street-span-plan';

// The two mapped carriageways and cycle tracks turn at separate points.
// Work in world Z so a kerb, a shop apron and the cycle lane can all
// share the same cross section, even at the kink before Longrui Road.
// Keep the same Float32 origin along edges shared with riverside paving.
export const avenueOrigin:Point=[-4630,12418];
export const parkRoadCuts=[12264.5,12351.4] as const;
const westDrive: Plan=[[-4679.3,12105.3],[-4636.7,12317.7],[-4617.1,12402.7],[-4598.3,12475.2],[-4582.3,12533.5]];
const eastDrive: Plan=[[-4657.8,12169.7],[-4628.6,12320.4],[-4610.1,12400.6],[-4574,12536.2]];
const westBike: Plan=[[-4687.5,12107.6],[-4663.7,12230.1],[-4646.1,12320.8],[-4625.9,12405.5]];
const eastBike: Plan=[[-4651.7,12170.3],[-4628,12296.8],[-4607.3,12388.1],[-4604.4,12399],[-4577.2,12500.5]];
export const avenueStart=approachEnds.south;
export const avenueKnots=Array.from(new Set([westDrive,eastDrive,westBike,eastBike]
  .flatMap(p=>p.map(([,z])=>z)).filter(z=>z>avenueStart))).sort((a,b)=>a-b);

function profile(line:Plan,z:number) {
  let i=1;
  while(i<line.length-1&&z>line[i][1])i++;
  const [x,a]=line[i-1],[u,b]=line[i],slope=(u-x)/(b-a);
  return {x:x+(z-a)*slope,slope,scale:Math.hypot(1,slope)};
}
export function avenueSection(side:SpanSide,z:number) {
  if(z<=avenueStart)return bridgehead(side,true,z);
  const motor=profile(side<0 ? westDrive : eastDrive,z);
  const bike=profile(side<0 ? westBike : eastBike,z);
  const driveEdge=motor.x+side*4*motor.scale,cycleEdge=bike.x-side*bike.scale;
  const sidewalk=(d:number):Point=>[bike.x+side*(bike.scale+d),z];
  return {motor,bike,driveEdge,cycleEdge,sidewalk,width:side*(cycleEdge-driveEdge)};
}
export const avenueWalk=(side:SpanSide,z:number,d=spanWalkWidth)=>avenueSection(side,z).sidewalk(d);
export const avenueWalkY=(z:number)=>-.64+.085*Math.min(1,Math.abs(z-avenueStart)/4);
