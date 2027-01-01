import { localFace, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, registerGrade, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import { tianAngle, tianLocal, tianPoint } from './space-shanghai-huabin-street-tian-axis';
import { tianBranchEdges, tianOldEdge } from './space-shanghai-huabin-street-tian-crossing-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The southern end steps back one balcony depth. The other four
// gables are just under 15 m apart in the three overlapping street views.
export const frontKey='huabinTianyaoqiaoFront';
export const frontWay=865171702;
export const frontOrigin=tianPoint(-20.614,-15.296);
export const frontYaw=tianAngle-Math.PI/2-Math.atan(.0467);
export const frontPitch=14.838;
export const frontSpan=frontPitch*5+2.723;
export const frontJog=2.804;
export const frontDepth=10.844;
export const frontTop=13.824;
const face=localFace(...frontOrigin,frontYaw);
export const frontPoint=(u:number,d:number)=>planPoint(face,u,d);
const outline:Plan=[
  [0,-frontDepth-frontJog],[frontPitch,-frontDepth-frontJog],[frontPitch,-frontDepth],
  [frontSpan,-frontDepth],[frontSpan,0],[frontPitch,0],[frontPitch,-frontJog],[0,-frontJog],
];
export const frontRing=outline.map(([u,d])=>frontPoint(u,d));

const road=[...tianOldEdge,...tianBranchEdges[0].slice(0,-1).reverse()];
const outer=road.map(([p])=>p);
const yard=-.73;
const lip=road.map((_,i):GradeCorner=>[offsetPoint(outer,i,1.56),yard]);
export const frontSlopes:StreetGrade[]=[];
for(let i=1;i<road.length;i++){
  frontSlopes.push(...grades(road[i-1],road[i],lip[i],lip[i-1]));
}
export const frontLawn:Plan=[
  ...lip.map(([p])=>p),tianPoint(-53.25,-21.932),tianPoint(-35.686,-20.73),
  frontRing[0],...frontRing.slice(4).reverse(),frontPoint(frontSpan+4.042,-.283),
];
const fenceStart=-92.161;
const fenceEdge=lip.findIndex(([p])=>tianLocal(p)[1]>fenceStart);
const [u,a]=tianLocal(lip[fenceEdge-1][0]),[w,b]=tianLocal(lip[fenceEdge][0]);
export const frontFence:Plan=[
  tianPoint(u+(w-u)*(fenceStart-a)/(b-a),fenceStart),...lip.slice(fenceEdge).map(([p])=>p),
];
export const frontSolids:ShanghaiPolygon[]=[];
export const frontTrees=[
  [1.915,2.784],[6.471,4.39],[11.875,3.192],[19.757,2.751],
  [34.497,3.229],[42.826,2.935],[57.273,3.991],[70.413,4.327],[76.442,3.927],
].map(([u,d],i)=>{
  const point=frontPoint(u,d);
  bankFixture(frontSolids,frontKey+'/tree/'+i,{point,angle:frontYaw,y:yard},.253,.253,3.582);
  return point;
});
export function frontPaving(t:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>) {
  for(const face of frontSlopes)registerGrade(t,face);
  t.addLowRails([{path:frontFence,bottom:yard-.146,top:1.212,width:.286}]);
}
