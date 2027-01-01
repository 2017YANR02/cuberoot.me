import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { gardenWorld } from './space-shanghai-huabin-botany-bridges-plan';

// Bearings from four panoramas put the west ridge of the red building
// at (-6207.62,11816.94). Align the walls to the roof line of 645285.
// The shorter north-south wing is visible over the wall as a single
// storey. The raw height in record 645271 does not fit the photographs.
export const lodgeRoofs=[
  {x:0,z:-4.79,w:36.99,d:9.58,eave:8.08,top:10.73},
  {x:-6.83,z:4.64,w:6.24,d:16.66,eave:5.017,top:6.769},
  {x:-.59,z:6.62,w:25.33,d:10.28,eave:4.438,top:5.997},
];
const [red,front,back]=lodgeRoofs;
const wing=front.x+front.w,south=back.z+back.d;
const redFoot:Plan=[[0,red.z],[red.w,red.z],[red.w,-red.z],[0,-red.z]];
const blueFoot:Plan=[
  [front.x,front.z],[wing,front.z],[wing,back.z],[back.x+back.w,back.z],
  [back.x+back.w,south],[wing,south],[wing,front.z+front.d],[front.x,front.z+front.d],
];
export const westLodge={
  key:'huabinBotanyWestLodge',origin:[-6212.14,11817.43] as Point,yaw:6.88*Math.PI/180,
  ways:[],trees:[],stands:[],grade:.021,
  bodies:[{points:redFoot,height:red.top},{points:blueFoot,height:front.top}],
  // Stop at the edge of the original two-metre walk, OSM 152592175.
  paving:[[
    [-14.53,-5.81],[-1.65,-4.992],[-.16,-5.981],[37.68,-5.981],[37.68,5.97],
    [25.61,5.97],[25.61,17.67],[-.07,17.67],[-.07,22.17],[-7.86,22.17],
    [-7.86,5.78],[-12.8,4.66],[-16.03,-2.26],
  ]] as Plan[],
};

// Use the same outlines for the western tree stand and pedestrian solids.
export const lodgeLots:ShanghaiPolygon[]=westLodge.bodies.map(({points,height},i)=>({
  id:westLodge.key+'/'+i,kind:'building',height,
  points:gardenWorld(westLodge,[...points,points[0]]),
}));
