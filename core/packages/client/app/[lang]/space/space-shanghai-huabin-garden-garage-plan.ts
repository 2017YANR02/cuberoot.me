import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { levelCorner } from './space-shanghai-huabin-garden-elbows';
import { border, drives, lane, lawn, width } from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { grades, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { between, cubic, heading } from './space-xuhui-survey';

// The curved mouth east of the turnaround is visible in the 2018 nadir
// and the oblique view from the canal. Only the exposed arc is modelled.
// Hold it above the continuous city ground and close it at the grass roof.
const road=drives[3], origin=road.at(-2)!;
const yaw=heading(origin,road.at(-1)!), at=frame(origin,yaw), turn=.416;
export const garageYaw=yaw+turn;
export const garageSegments=20, halfDrive=2.82, halfSill=3.015, halfWall=3.24;
export const garageRim=lane+1.28;
export const roofDepth=3.71;
const c=Math.cos(turn),s=Math.sin(turn),r=6.82,gate=10.42;
const verge=width(3)/2-.014,v=width(3)/2+.27+halfWall*s;
const centre=frame(at(gate-r*c,v-r*s),garageYaw);
export const garageRoof=frame(centre(0,r),garageYaw);
export function rampPoint(i:number,d:number) {
  // Project the angled throat onto the straight edge of the through drive.
  if(i<0) return at(gate+(v-verge)*s/c+d/c,verge);
  const t=Math.PI*i/(2*garageSegments);
  return centre((r+d)*Math.cos(t),(r+d)*Math.sin(t));
}
export const rampLevel=(i:number)=>i<0?lane+.003:lane+.028-.038*i/garageSegments;
export const wallLevel=(i:number)=>lane+.182+(garageRim-lane-.182)*i/garageSegments;
export const rampFaces:StreetGrade[]=[];
export const rampSolids:ShanghaiPolygon[]=[];
const solid=(points:Plan,top:number)=>{
  rampSolids.push({id:'huabinGardenCourts/ramp/'+rampSolids.length,kind:'building',
    points:[...points,points[0]],minHeight:lawn-.03,height:top});
};
const edge=(i:number,d:number):GradeCorner=>[rampPoint(i,d),rampLevel(i)];
for(let i=0;i<=garageSegments;i++) {
  for(const side of [-1,1]) {
    const d=side*halfDrive;
    rampFaces.push(...grades(edge(i-1,0),edge(i,0),edge(i,d),edge(i-1,d)));
  }
  // The rail sits on the same chord as the coping. Keep the entrance
  // apron clear right up to the first post.
  if(i>0) for(const side of [-1,1]) {
    const [a,b]=[side*halfDrive,side*halfWall];
    solid([rampPoint(i-1,a),rampPoint(i,a),rampPoint(i,b),rampPoint(i-1,b)],wallLevel(i)+.819);
  }
}
solid([garageRoof(-roofDepth,-halfWall),garageRoof(0,-halfWall),
  garageRoof(0,halfWall),garageRoof(-roofDepth,halfWall)],garageRim+.061);

// A second lane follows the vestibules of 544164099. It runs between
// the covered end and the entrance beds, then passes between two trees
// before merging into the eastern street.
const split=cubic(road.at(-4)!,at(-53.54,-1.3),at(-54.49,2.05),at(-46.5,3.06),10);
const rear=cubic(at(-11.6,7.005),at(-3.67,7.94),at(-7.3,15.22),at(1.63,15.29),13);
const east=between(drives[4][3],drives[4][4],.395);
const exit=cubic(rear.at(-1)!,at(7.85,15.35),at(11.2,12.56),east,11);
export const rearLane=[...split,...rear,...exit.slice(1)];
export const rearSpan=4.36;
const span=rearSpan,branch={path:rearLane,span};
const mouth={path:[rampPoint(-1,0),rampPoint(0,0)],span:halfDrive*2};
const kerbEdge=(path:Plan,i:number,d:number,t:number)=>
  between(offsetPoint(path,i,d),offsetPoint(path,i+1,d),t);
const mainLip=(t:number)=>kerbEdge(road,road.length-3,width(3)/2-.01,t);
const rearLip=(t:number)=>kerbEdge(rearLane,split.length-1,-span/2+.01,t);
// In the stitched image two hardstandings break up the median. The
// visible ends fit in the scene. Keep them unnumbered and off the lanes.
export const pullIns=[
  [mainLip(.044),mainLip(.264),rearLip(.635),rearLip(.422)],
  [mainLip(.383),mainLip(.604),rearLip(.964),rearLip(.75)],
];
const cheeks=[-1,1].map(sign=>{
  const a=sign*halfDrive,b=sign*halfWall;
  return [rampPoint(-1,a),rampPoint(0,a),rampPoint(0,b),rampPoint(-1,b)];
});
const turns=[
  levelCorner([3,road.length-2,1],[mouth,0,-1],1.33),
  levelCorner([3,road.length-2,1],[mouth,0,1],.37),
  ...([-1,1] as const).map(s=>levelCorner([4,3,1],[branch,rearLane.length-2,s],1.87)),
];
export const rearSurfaces=[
  {key:'asphalt',points:border(rearLane,span),level:lane-.004},
  {key:'curb',points:border(rearLane,span+.412),level:lane-.014},
  ...pullIns.map(points=>({key:'parking',points,level:lane-.009})),
  ...cheeks.map(points=>({key:'curb',points,level:lane-.015})),
  ...turns.flatMap(({road,curb})=>[
    {key:'asphalt',points:road,level:lane-.008},
    {key:'curb',points:curb,level:lane-.016},
  ]),
];

export const rampTrees=[
  {pt:at(-4.63,5.08),h:6.24,r:2.33},
  {pt:at(4.18,4.456),h:5.26,r:1.72},
];
for(const {pt,h} of rampTrees) {
  const trunk=frame(pt,0);
  solid(Array.from({length:8},(_,i)=>trunk(.021*h*Math.cos(i*Math.PI/4),.021*h*Math.sin(i*Math.PI/4))),h*.32);
}
export const divideBeds=[
  [at(-45.42,.18),at(-41.62,.55),.29],
  [at(-38.19,.883),at(-33.18,1.363),.37],
  [at(-23.83,2.061),at(-21.53,2.332),.486],
  [at(-12.36,3.482),at(-9.16,3.802),.57],
  [at(-7.18,4.234),at(-4.12,5.427),.812],
] as const;

// Keep the sprays attached to the two existing verge trees where the
// spur meets the eastern drive, without reseeding the rest of the garden.
export function rearGroundCover(pt:Point):Point {
  const dx=pt[0]-origin[0],dz=pt[1]-origin[1];
  const u=dx*Math.cos(yaw)+dz*Math.sin(yaw),v=dz*Math.cos(yaw)-dx*Math.sin(yaw);
  if(u<11.7 || u>17.5 || v<8.34 || v>18.36) return pt;
  return v<13.46
    ? at(14.89+(u-14.64)*.58,9.5+(v-10.6)*.39)
    : at(13.8+(u-13.98)*.73,17.51+(v-16.41)*.41);
}
