import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longruiBearing, longruiMap, longruiOrigin, schoolFence } from './space-shanghai-huabin-neighbors-plan';
import { grades, registerGrade, type GradeCorner } from './space-shanghai-huabin-street-grade';
import { longwuSchoolFront, longwuSchoolTail } from './space-shanghai-huabin-street-longwu-plan';
import { huabinBusPoint, huabinBusStop } from './space-shanghai-huabin-street-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Only the northern part of Xuhui Experimental Primary School is on the
// city map. The southern classrooms and gate are beyond 31.14° N.
export const shiyanKey = 'huabinShiyanSchool';
export const shiyanWay = 558003843;
export const shiyanDatum = -.624;
export const shiyanFieldLevel = -.551;
export const shiyanTop = 15.27;
export const shiyanOrigin: Point = [-4862.4,12590.4];
export const shiyanBearing = Math.atan2(-12.9,39);
const [x0,z0] = shiyanOrigin, c = Math.cos(shiyanBearing), s = Math.sin(shiyanBearing);
const limit = 12623.5;
export const shiyanCut = (u: number) => (limit-z0-s*u)/c;
export const shiyanPoint = (u: number,v: number): Point => [x0+c*u-s*v,z0+s*u+c*v];
export const shiyanMap = (plan: Plan) => plan.map(([u,v]) => shiyanPoint(u,v));
export const yingtaiCut = (u:number): Point =>
  [u,(limit-longruiOrigin[1]-Math.sin(longruiBearing)*u)/Math.cos(longruiBearing)];

// The nursery already owns the fence from schoolFence[3] to [4].
// Give the remaining two sides exactly the same endpoints as the estate.
export const shiyanCourtEdge = [schoolFence[4],...longruiMap([[53.38,96.57],yingtaiCut(59.96)])];
const sw: Point = [schoolFence[3][0]+(limit-schoolFence[3][1])*30.5/89.8,limit];
export const shiyanGround = [schoolFence[3],...shiyanCourtEdge,sw];
export const shiyanWalls = [[sw,schoolFence[3]],shiyanCourtEdge.slice(0,2),shiyanCourtEdge.slice(1)];

// Match the brick hall and the long teaching wing with their individual
// roof spans, instead of carrying the full gym width up to the trees.
export const shiyanGym = { left:.18, right:40.08, front:5.34, back:27.82 };
export const shiyanAnnexes = [
  {left:3.98,right:10.164,nose:2.811,height:3.24},
  {left:15.947,right:25.087,nose:2.521,height:3.42},
];
const gym = shiyanGym;
export const shiyanWing: Plan = [
  [41.38,gym.back],[41.38,shiyanCut(41.38)],[29.16,shiyanCut(29.16)],[29.16,gym.back],
];
export const shiyanHall: Plan = [
  [gym.left,gym.front],
  ...shiyanAnnexes.flatMap(({left,right,nose}):Plan=>[
    [left,gym.front],[left,nose],[right,nose],[right,gym.front],
  ]),
  [gym.right,gym.front],[gym.right,gym.back],...shiyanWing,[gym.left,gym.back],
];
export const shiyanCourt = shiyanMap([
  [-1.22,-4.55],[46.18,-4.55],[46.18,shiyanCut(46.18)],[25.22,shiyanCut(25.22)],
  [25.22,31.91],[-1.22,31.91],
]);
export const shiyanRunning = { u:75.27, v:29.9, radius:15.8, lane:1.035, lanes:4 };
export const shiyanPitch = { width:30.44, length:49.25, mouth:5.04, net:1.19 };
export const shiyanField = shiyanMap([
  [51.64,-15.59],[97.22,-15.59],[97.22,shiyanCut(97.22)],[51.64,shiyanCut(51.64)],
]);

// West of the track, a tiled platform with a flight at either end.
// Its position follows the blue field, not the former red one.
const trackEdge=shiyanRunning.u-shiyanRunning.radius-shiyanRunning.lanes*shiyanRunning.lane;
const right=trackEdge-.879, left=right-4.37, centre=shiyanRunning.v+.83;
const rise=.161, run=.351, steps=5, deck=3.616, span=deck+(steps-1)*run;
export const shiyanStand = { left,right,centre,deck,span,rise,run,steps };
export const shiyanTreads = Array.from({length:2*steps-1},(_,i)=>{
  const j=i-steps+1;
  const v0=centre+(j<0 ? -deck+j*run : j>0 ? deck+(j-1)*run : -deck);
  const v1=v0+(j ? run : 2*deck);
  return {
    v0,v1, top:shiyanDatum+(steps-Math.abs(j))*rise,
    points:shiyanMap([[left,v0],[right,v0],[right,v1],[left,v1]]),
  };
});

// The strip beside Longwu Road rises out of the zebra crossing in
// two short ramps. Keep the tree bed flat behind the sloping verge.
const {end,back,verge,turf} = huabinBusStop;
export const shiyanVergeLevel = turf-.65;
const edge = [huabinBusPoint(end,back),...longwuSchoolFront,...longwuSchoolTail];
const levels = [shiyanVergeLevel,-.487,-.6315,-.6315,-.487,-.487,-.73];
const inner = edge.map(([x,z],i):Point => i ? [x+2.24,z] : huabinBusPoint(end,back-2.39));
export const shiyanBank = edge.flatMap((p,i) => {
  if (!i) return [];
  const a: GradeCorner = [edge[i-1],levels[i-1]], b: GradeCorner = [p,levels[i]];
  return grades(a,b,[inner[i],shiyanVergeLevel],[inner[i-1],shiyanVergeLevel]);
});
export const shiyanVerge = [huabinBusPoint(end,verge),...inner,sw,schoolFence[3]];

// The west path is only four metres wide. Use the narrow crowns seen
// between the hall and its fence, leaving the glazing clear of branches.
const innerTrees:Plan=[
    [-2.94,-9.88],[-2.93,-2.12],[-2.91,6.3],[-2.88,15.12],[-2.85,24.4],[-2.84,31.64],
    [3.52,-10.21],[9.66,-9.32],[14.07,-12.36],[20.41,-9.92],[27.1,-11.72],
    [33.89,-9.24],[39.55,-12.42],[46.31,-9.66],[49.38,-1.63],
    [49.19,5.83],[49.31,13.21],[49.42,22.42],[49.04,37.49],[49.34,43.8],
    [5.9,34.7],[17.4,35.4],[98.46,-8.31],[98.92,4.65],[99.2,19.17],[99.42,33.63],
    [99.69,47.85],[99.98,60.95],
];
export const shiyanTrees = [
  ...innerTrees.map(([x,z]) => ({point:shiyanPoint(x,z),level:shiyanDatum,narrow:x<0})),
  ...shiyanMap([[-9.21,-9.7],[-9.39,-2.41],[-9.7,5.13],[-8.83,12.5],[-9.28,20],[-10.64,27.01]])
    .map(point => ({point,level:shiyanVergeLevel,narrow:false})),
].map(({point,level,narrow},i) => ({
  point,level,h:narrow ? 5.62+(i*31%13)*.066 : 8.4+(i*31%13)*.148,
  r:narrow ? 1.32+(i*11%7)*.029 : 2.81+(i*11%7)*.211,
}));

export function shiyanExtras(): ShanghaiPolygon[] {
  const solid = (label:string,points:Plan,height:number):ShanghaiPolygon => ({
    id:shiyanKey+'/'+label,kind:'building',points:[...points,points[0]],height,
  });
  const walls = shiyanWalls.map(([[x,z],[u,v]],i) => {
    const d = .128/Math.hypot(x-u,z-v), a = (v-z)*d, b = (x-u)*d;
    return solid('wall/'+i,[[x-a,z-b],[u-a,v-b],[u+a,v+b],[x+a,z+b]],i ? 3.86 : 1.92);
  });
  const {u,v} = shiyanRunning, {mouth,length,net} = shiyanPitch;
  for (const [label,x,h] of [['back',left+.058,1.83],['front',right-.058,.94]] as const) {
    const a=centre-span, b=centre+span;
    walls.push(solid('stand/'+label,shiyanMap([[x-.058,a],[x+.058,a],[x+.058,b],[x-.058,b]]),h));
  }
  for (const side of [-1,1]) {
    const a=v+side*length/2, b=a+side*net;
    const l=u-mouth/2, r=u+mouth/2;
    walls.push(solid('goal/'+side,shiyanMap([
      [l-.06,a],[l-.06,b+.06*side],[r+.06,b+.06*side],[r+.06,a],
      [r-.06,a],[r-.06,b-.06*side],[l+.06,b-.06*side],[l+.06,a],
    ]),2.13));
  }
  return walls.concat(shiyanTrees.map(({point:[x,z],h},i) =>
    solid('tree/'+i,Array.from({length:5},(_,j):Point =>
      [x-.041*h*Math.cos(j*2*Math.PI/5),z+.041*h*Math.sin(j*2*Math.PI/5)]),.426*h)));
}

export function shiyanPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>) {
  terrain.addPaving(shiyanGround,() => shiyanDatum);
  terrain.addPaving(shiyanField,() => shiyanFieldLevel);
  for (const tread of shiyanTreads) terrain.addPaving(tread.points,() => tread.top);
  terrain.addPaving(shiyanVerge,() => shiyanVergeLevel);
  for (const face of shiyanBank) registerGrade(terrain,face);
}
