import { siteAxis, type Axis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { driveY, parkingAxis } from './space-shanghai-banks31-nanmatou-runmao-apron-plan';
import type { Plan, Point } from './space-shanghai-block';

export const hallKey='nanmatouPumingHall';
export const canopyKey='nanmatouPumingAtrium';
export const grandStairKey='nanmatouPumingStair';
export const weddingLawnKey='nanmatouPumingLawn';

// The east elevation of No. 5 is perpendicular to the shared lane of
// No. 3. Align the barrel vault to the transverse glass roof, not to
// the 67.37 m height of tile 2435, feature 615062.
const court=siteAxis(parkingAxis);
export const hallAxis:Axis=[court(-15.49,68.19),court(-15.49,148.19)];
export const hallPoint=siteAxis(hallAxis);
export const hallWay=1005505131;
export const hallFloor=driveY;
export const hallEaves=12.262;
export const hallWidth=77.738;
export const hallRear=22.621;
export const hallPlan:Plan=[
  [.329,0],[hallWidth,0],[hallWidth,hallRear],[33.314,hallRear],[33.314,23.631],
  [1.127,23.631],[.329,22.935],
];
export const canopyCentre=26.853;
export const atriumRadius=4.278;
export const stairCentre=11.993;

// Treads face the east forecourt. The public deck stops at the two
// sets of doors. It does not open a passage through the event rooms.
type Tread={shape:Plan;near:number;far:number;y:number;half:number};
function flight(u:number,half:number,rows:number[],rise:number,end:number) {
  let far=end-rows.reduce((s,d)=>s+d,0);
  return rows.map((depth,i):Tread=>{
    const near=far+depth;
    const step={shape:[[u-half,far],[u+half,far],[u+half,near],[u-half,near]] as Plan,
      near,far,y:hallFloor+rise*(i+1),half};
    far=near;
    return step;
  });
}
export const doorSteps=flight(canopyCentre,4.286,[.378,.378,.378,2.668],.139,-.227);
const short=Array<number>(10).fill(.315);
export const grandSteps=flight(stairCentre,1.943,[...short,1.094,...short,1.321],.191,-.158);
export const upperDoor=grandSteps[grandSteps.length-1].y;
export const lowerDoor=doorSteps[doorSteps.length-1].y;
export const hallPiers=[canopyCentre-3.939,canopyCentre+3.939];
export const stairPiers=[stairCentre-4.467,stairCentre+4.467];

// Low parapets and their contact strips run outside the clear width.
export const stairEdges=[-1,1].map(s=>stairCentre+s*1.859);
// At the southern half of the building the existing court turned
// inland. Continue its outer edge along the two-metre cycleway while
// retaining the older pavement under the eastern windows.
export const riverSkirt:Plan=[
  [36.185,27.921],[58.366,27.978],[67.935,27.879],[78.792,27.633],
  [79.237,-8.974],[76.853,-8.966],[77.14,-1.514],[72.899,9.92],
  [42.027,18.618],[36.132,27.415],
];
export const skirtY=-.612;
export const cycleApron:Plan=[[-2.115,27.27],[78.712,27.132],[78.705,28.87],[-2.119,29.706]];
export const cycleApronY=-.669;
export const doorPots:Point[]=[
  [9.36,-8.465],[14.633,-8.465],[21.717,-4.065],[31.988,-4.065],[17.369,-1.053],
];
export const weddingBeds:Plan[]=[
  [[32.514,-7.731],[38.097,-7.817],[38.066,-.419],[32.514,-.419]],
  [[38.859,-7.866],[45.463,-8.058],[45.463,-.409],[38.842,-.409]],
  [[46.237,-8.069],[64.989,-8.368],[64.989,-.324],[46.223,-.324]],
  [[70.51,-7.681],[76.78,-7.629],[76.78,-.28],[70.495,-.28]],
];
export const weddingTrees:Point[]=[
  [35.518,-4.316],[41.996,-4.016],[48.964,-4.18],[55.834,-4.283],[62.544,-4.271],[73.719,-4.263],
];

export function bindHallPaving(terrain:Paving,keys:ReadonlySet<string>) {
  const pave=(shape:Plan,y:number)=>terrain.addPaving(pavingJoint(shape).map(q=>hallPoint(...q)),()=>y);
  if (keys.has(canopyKey)) for (const {shape,y} of doorSteps) pave(shape,y);
  if (keys.has(grandStairKey)) for (const {shape,y} of grandSteps) pave(shape,y);
  if (keys.has(weddingLawnKey)) {
    for (const bed of weddingBeds) pave(bed,hallFloor+.094);
    pave(riverSkirt,skirtY);
    pave(cycleApron,cycleApronY);
  }
}
export function bindHallGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(hallKey)) site(hallKey,hallAxis).wall(hallEaves+1.732,hallPlan);
  if (keys.has(canopyKey)) {
    const {box}=site(canopyKey,hallAxis);
    for (const u of hallPiers) box(u,-1.416,.899,1.492,11.221);
    box(canopyCentre,23.991,8.781,.72,11.221);
    box(canopyCentre,-.165,7.728,.33,9.867);
  }
  if (keys.has(grandStairKey)) {
    const {box}=site(grandStairKey,hallAxis);
    for (const u of stairPiers) box(u,-.594,.686,1.188,10.83);
    for (const u of stairEdges) box(u,-4.482,.147,8.612,5.167);
    box(stairCentre,-.091,3.881,.182,7.597);
  }
  if (keys.has(weddingLawnKey)) {
    const {box}=site(weddingLawnKey,hallAxis);
    for (const [u,v] of weddingTrees) box(u,v,.496,.497,2.139);
    for (const [u,v] of doorPots) box(u,v,.661,.66,.934);
  }
}
