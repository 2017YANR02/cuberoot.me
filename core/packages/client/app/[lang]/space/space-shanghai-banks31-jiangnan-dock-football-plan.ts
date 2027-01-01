import { smallGoal } from './space-shanghai-banks31-jiangnan-football';

// Shanghai SASAC, December 2025. Four 6–8-a-side fields between the
// paired membrane and the riverside cycle path. Approximate the lines
// in the shipyard frame from the ends of the two roofs and their masts.
// https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20251208/3aab4bacd9954f37ae6c7f4a6c10a5db.html
// https://www.gzw.sh.gov.cn/cmsres/3c/3c4d16d058344d3295c7c45f1bf61ff5/ee6df7033a974fd2d6b73e2297a56fc1.png
export const footballKey = 'jiangnanDockFootball';
export const footballKiosk = { x: 119.49, z: 57.845, w: 8.663, d: 4.348, h: 3.316, angle: 0 };
const west = 115.198, east = 190.041, divide = 143.647;
const north = 57.525, south = 162.232, breakNorth = 111.341, breakSouth = 113.685;
const gate = 2.756;

// Pull in the north-west end nets so they fit under the sagging
// membrane. Keep all tall floodlights on the open sides of the park.
function pitch(left: number, right: number, top: number, bottom: number, covered = false) {
  return { x: (left+right)/2, z: (top+bottom)/2, left, right, top, bottom, covered,
    halfWidth: (right-left)/2-1.769, halfDepth: (bottom-top)/2-2.214 };
}
export const dockFields = [
  pitch(west, divide, 63.573, 107.625, true),
  pitch(divide, east, north, breakNorth),
  pitch(west, divide, breakSouth, south),
  pitch(divide, east, breakSouth, south),
];

const width = .132;
function side(x: number, start: number, end: number, centre: number, h: number) {
  return [[start,centre-gate/2],[centre+gate/2,end]].map(([a,b])=>({
    x,z:(a+b)/2,w:width,d:b-a,h,angle:0,
  }));
}
export const footballFences = [
  ...dockFields.flatMap(({left,right,top,bottom,x,covered}) =>
    [top,bottom].map(z=>({x,z,w:right-left,d:width,h:covered ? 4.022 : 5.688,angle:0}))),
  ...side(west,dockFields[0].top,dockFields[0].bottom,dockFields[0].z,4.354),
  ...side(divide,north,breakNorth,dockFields[0].z,6.017),
  ...side(east,north,breakNorth,dockFields[0].z,6.017),
  ...[west,divide,east].flatMap(x=>side(x,breakSouth,south,dockFields[2].z,5.716)),
];

export const footballGoals = dockFields.flatMap(({x,z,halfDepth})=>
  [-1,1].map(s=>({ x,z:z+s*(halfDepth+smallGoal.d/2),w:2*smallGoal.half,d:smallGoal.d,
    h:smallGoal.h,angle:0,s })));
export const footballLights = [
  ...[divide,east].flatMap(x=>[66.83,98.866].map(z=>({x,z}))),
  ...[west,divide,east].flatMap(x=>[120.786,155.068].map(z=>({x,z}))),
];

export const footballBlocks = [...footballFences,...footballGoals,footballKiosk];
