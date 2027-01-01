import { localFace, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { dockAngle, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';

export const busKey='jiangnanLonghuaBus', depotKey='jiangnanLonghuaDepot';

// The covered islands sit between the four mapped service lanes. Match
// their individual bearings, including the split 45 / 327 boarding area.
// https://www.openstreetmap.org/relation/15541928
export const islands=[
  {x:-5.217,z:-99.841,angle:-.002,west:'',east:'浦西滨江1路'},
  {x:-5.135,z:-90.061,angle:-.025,west:'',east:'915路'},
  {x:-4.961,z:-79.261,angle:-.043,west:'327路',east:'45路'},
  {x:-4.815,z:-65.438,angle:-.022,west:'',east:'66路'},
];
export const half=27.441, ramp=1.349, edge=1.756, kerb=.118;
export const hall={x:37.356,z:-84.587,w:8.841,d:24.174,h:7.924,angle:0};
export const gates=[
  {x:-43.222,z:-123.46,w:2.053,d:2.364,h:2.727,angle:.021},
  {x:31.7,z:-112.746,w:2.086,d:2.366,h:2.817,angle:-.017},
];
export const cabin={u:6.043,v:.473,w:4.137,d:1.934,h:2.642};
export const hangers=[3.116,14.067,24.977];
export const stops={u:26.224,v:.238,h:3.139};
export const rails={u:16.559,v:1.509,w:14.51,h:1.079};
export const seat={u:16.987,v:1.018,w:3.733,d:.591,h:.889};
export const shelters=islands.flatMap(({x,z,angle})=>{
  const axis=localFace(x,z,angle);
  return [-1,1].flatMap(s=>{
    function footprint(u:number,v:number,w:number,d:number,h:number) {
      const [a,b]=planPoint(axis,s*u,v);
      return {x:a,z:b,w,d,h,angle};
    }
    return [
      footprint(cabin.u,cabin.v,cabin.w,cabin.d,cabin.h),
      ...hangers.map(u=>footprint(u,.994,.235,.237,u===hangers[2]?9.03:5.812)),
      footprint(stops.u,stops.v,.243,.264,stops.h),
      footprint(rails.u,rails.v,rails.w,.075,rails.h),
      footprint(seat.u,seat.v,seat.w,seat.d,seat.h),
    ];
  });
});

// Surveyed parking on the west edge. All display vehicles are off
// the through lanes. The same records drive the bodies and obstacles.
export const stallX=-67.627, stallStart=-96.918, stallPitch=3.492;
export const coaches=[1,2,6].map(i=>({
  x:stallX-(.277*i)%1,z:stallStart+(i+.5)*stallPitch,w:11.849,d:2.543,h:3.281,angle:0,
}));
export const parkPitch=2.659;
export const carRows=[
  {x:-90.842,z:-118.673,count:27,used:[1,3,4,6,8,10,11,13,16,21,22,25]},
  {x:-80.128,z:-107.368,count:16,used:[0,2,6,7,11,14]},
];
export const depotCars=carRows.flatMap(({x,z,used})=>used.map(i=>({
  x,z:z+parkPitch*(i+.5),w:1.824+.035*(i%3),d:4.419+.157*(i%3),h:i%4===0?1.697:1.525,
  face:i%3===0?-1:1,
})));
export const backRow={x:-70.624,z:-59.372,n:39};
export const crossCars=[2,4,11,13,16,27,28,32,35,36].map(i=>({
  x:backRow.z,z:-(backRow.x+parkPitch*(i+.5)),w:1.816+.041*(i%3),d:4.425+.147*(i%3),
  h:i%3===0?1.629:1.47,face:i%2===0?1:-1,
}));
export const depotLights=[
  {x:-46.63,z:-109.244,w:.419,d:.42,h:11.882,angle:0},
  {x:31.463,z:-101.177,w:.421,d:.424,h:11.882,angle:0},
];
export const depotFeet=[
  ...depotLights,
  ...coaches,
  ...depotCars.map(({x,z,d,w,h})=>({x,z,w:d,d:w,h,angle:0})),
  ...crossCars.map(({x,z,d,w,h})=>({x:-z,z:x,w,d,h,angle:0})),
];

// Two shallow kerb cuts at each island. Use the same stations and
// absolute height as the visible stone, leaving both sides walkable.
export function paveIslands(t:ShanghaiTerrain) {
  const world=localFace(...dockOrigin,dockAngle);
  for(const {x,z,angle} of islands) {
    const [a,b]=planPoint(world,x,z);
    const f=localFace(a,b,angle+dockAngle);
    const c=Math.cos(angle+dockAngle),s=Math.sin(angle+dockAngle);
    const n=half+ramp;
    const border:Plan=[[-n,-edge],[n,-edge],[n,edge],[-n,edge]];
    t.addPaving(border.map(([x,z])=>planPoint(f,x,z)),(x,z)=>{
      const u=(x-a)*c+(z-b)*s;
      return -.65+kerb-(kerb+.028)*Math.max(0,Math.abs(u)-half)/ramp;
    });
  }
}
