import type { Plan, Point } from './space-shanghai-block';
import type { HuabinGardenRail } from './space-shanghai-huabin-garden-shore-plan';
import {
  pingfuApron, pingfuNorth, pingfuSouth, terraces, whiteHouse,
} from './space-shanghai-huabin-pingfu-plan';

// The white building and the stepped red towers have different bearings.
// Cut the two yards against their existing aprons, never across the walls.
const upper=pingfuApron(pingfuNorth),lower=pingfuApron(pingfuSouth);
export const schoolVerge=terraces.world([
  [-4.24,23.31],[5.7,27.2],[16.9,31.8],[28.8,15.8],[43.4,3.6],[42.45,-2.74],
]);
const upperGround=[...upper.slice(1,-1),...schoolVerge,...terraces.world([[30.364,-2.31]])];
const lowerGround=[...lower.slice(3,8).reverse(),...whiteHouse.world([
  [27.3,3.475],[27.17,17.5],[24.98,31.26],[19.9,36.8],[-3.8,36.8],[-3.78,23.53],
])];
export const schoolVergeRail:HuabinGardenRail={
  path:schoolVerge,top:.569,bottom:-.797,width:.147,
};
const surface=(key:string,points:Plan,level:number)=>({key,points,level});
export const northCourtY=-.68,southCourtY=-.674;
export const quayCourtGround=[
  surface('field',upperGround,northCourtY),
  surface('soft-court',lowerGround,southCourtY),
  surface('flags',[upper[0],upper[1],...terraces.world([[30.364,-2.31],[-.317,-2.97]])],-.689),
  surface('flags',[lower[9],lower[8],lower[7],...whiteHouse.world([
    [-3.78,23.53],[-3.87,12.31],[1.64,11.54],
  ])],-.698),
  surface('grass',whiteHouse.world([[-3.8,36.8],[19.9,36.8],[20.54,39.34],[-3.88,39.34]]),-.716),
];
export const quayCourtTrees:[number,number,number,number][]=whiteHouse.world([
  [-.92,38.12],[5.26,38.14],[11.35,38.09],[17.72,38.11],
]).map(([x,z],i)=>[x,z,6.03+i*.224,2.566+i*.131]);

// In the aerial view, four circles are on the ground. The round mark
// farther west is up on the roof of 426 and belongs to that terrace.
export const circleCentres:Plan=[[27.47,13.62],[32.93,8.46],[32.86,2.42],[39.41,2.13]];
export const lowBars=[
  ...[0,1,2].map(i=>({key:'ochre',u:18.47+1.09*i,v:21.04-.47*i,w:.311,d:3.14})),
  {key:'hydrant',u:9.64,v:24.56,w:.37,d:2.41},
  {key:'ochre',u:10.91,v:24.37,w:.423,d:2.53},
].map(({key,u,v,w,d})=>{
  const rect:Point[]=[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
  return surface(key,terraces.world(rect),northCourtY+.082);
});
