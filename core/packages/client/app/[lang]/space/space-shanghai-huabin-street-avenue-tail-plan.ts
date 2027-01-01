import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueSection, avenueWalk } from './space-shanghai-huabin-street-avenue-axis';
import { avenueCentre } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { junctionEnd, westStrip } from './space-shanghai-huabin-street-junction-plan';
import { spanSides, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const avenueTailKey='huabinLongtengTail';
// The two original ways end in staggered square caps. Keep their angles
// through the last lip, then ease the kerbs back to the photographed width.
const motorJoint=12538.82,cycleJoint=12502.67;
export const medianEnd=12602.83,vergeEnd=12615.27,fall=12619.1,avenueLimit=12623.37;
export const tailStations=[
  junctionEnd,cycleJoint,12514.85,12525.3,12533.5,12536.2,motorJoint,12551,12564,12576,
  12586,12596,12599.4,medianEnd,vergeEnd,fall,avenueLimit,
];
function ease(z:number,a:number,b:number){
  const t=Math.min(1,Math.max(0,(z-a)/(b-a)));
  return t*t*(3-2*t);
}
function section(side:SpanSide,z:number) {
  const motor=ease(z,motorJoint,12576),bike=ease(z,cycleJoint,12564);
  const {x,r}=avenueCentre(z),axis=x-.782*motor;
  const s=avenueSection(side,z);
  const track=side<0 ? westStrip(z,0)[0] : s.cycleEdge;
  const adapt=(a:number,to:number,t:number)=>a*(1-t)+(axis+side*to)*t;
  const walk=adapt(avenueWalk(side,z,-.012)[0],13.8,bike);
  // At the cropped end, draw the verge back far enough for the front
  // overhang of a turning tractor, without narrowing either cycleway.
  const clearance=(side<0?.42:1.82)*ease(z,12586,12599.4);
  return {
    axis,divider:adapt(x+side*r,1.142,motor),drive:adapt(s.driveEdge,8.55+clearance,motor),
    cycle:adapt(track,11.45,bike),walk,back:walk+side*2.532,
  };
}
type Edge=keyof ReturnType<typeof section>;
const sections=spanSides.map(side=>tailStations.map(z=>section(side,z)));
export function tailPoint(side:SpanSide,z:number,edge:Edge):Point {
  const row=sections[side<0 ? 0 : 1];
  let i=1;
  while(i<tailStations.length-1&&z>tailStations[i])i++;
  const a=tailStations[i-1],b=tailStations[i];
  return [row[i-1][edge]+(row[i][edge]-row[i-1][edge])*(z-a)/(b-a),z];
}
export function tailLevel(z:number,start:number) {
  return start+(-.73-start)*Math.max(0,(z-fall)/(avenueLimit-fall));
}
export const tailMotor:StreetGrade[]=[],tailTracks:StreetGrade[]=[],tailWalks:StreetGrade[]=[],tailKerbs:StreetGrade[]=[];
export const avenueTailSolids:ShanghaiPolygon[]=[];
const point=(side:SpanSide,z:number,edge:Edge,level=-.64):GradeCorner=>[tailPoint(side,z,edge),tailLevel(z,level)];
const street=(p:Point):GradeCorner=>[p,-.64];
function driveJoint(){
  const west=12533.5,east=12536.2;
  const w=avenueSection(-1,west).motor,e=avenueSection(1,east).motor;
  const cap=(q:typeof w,z:number,d:number)=>street([q.x+d/q.scale,z-d*q.slope/q.scale]);
  // Clip the west cap against the inside of the continuing east way.
  // The overlap would otherwise leave a narrow wedge of double asphalt.
  const u=(avenueSection(1,west).motor.x-4*e.scale-w.x)*w.scale/(1+w.slope*e.slope);
  const corner=cap(w,west,u),eastInner=cap(e,east,-4);
  const left=point(-1,motorJoint,'drive'),right=point(1,motorJoint,'drive');
  tailMotor.push(...grades(corner,eastInner,left),...grades(corner,left,cap(w,west,-4)),
    ...grades(eastInner,cap(e,east,4),right,left));
  const end=12500.5,q=avenueSection(1,end).bike;
  tailTracks.push(...grades(cap(q,end,-1),cap(q,end,1),point(1,cycleJoint,'walk'),point(1,cycleJoint,'cycle')));
}
driveJoint();
for(let i=1;i<tailStations.length;i++){
  const a=tailStations[i-1],b=tailStations[i];
  if(a>=motorJoint)tailMotor.push(...grades(point(-1,a,'drive'),point(-1,b,'drive'),
    point(1,b,'drive'),point(1,a,'drive')));
  for(const side of spanSides){
    const front=(z:number)=>point(side,z,'walk',-.555),back=(z:number)=>point(side,z,'back',-.555);
    tailWalks.push(...grades(front(a),front(b),back(b),back(a)));
    kerb(tailKerbs,-.812,front(a),front(b),side<0);
    kerb(tailKerbs,-.812,back(b),back(a),side<0);
    if(side>0&&a<cycleJoint)continue;
    const h=a===junctionEnd?-.643:-.64;
    tailTracks.push(...grades(point(side,a,'cycle',h),point(side,b,'cycle'),
      point(side,b,'walk'),point(side,a,'walk',h)));
    // Both cycleways remain rideable where the short planting strips
    // end at the southern map crop. The last paving slopes to city grade.
    if(a>=vergeEnd)tailMotor.push(...grades(point(side,a,'drive'),point(side,b,'drive'),
      point(side,b,'cycle'),point(side,a,'cycle')));
  }
}
export const tailBeds:Plan[]=[];
function strip(id:string,limit:number,a:(z:number)=>number,b:(z:number)=>number) {
  const cuts=tailStations.filter(z=>z<=limit);
  const side=(f:(z:number)=>number)=>cuts.map((z):Point=>[f(z),z]);
  const points=[...side(a),...side(b).reverse()];
  tailBeds.push(points);
  avenueTailSolids.push({id:avenueTailKey+'/'+id,kind:'building',points:[...points,points[0]],height:.574});
}
strip('median',medianEnd,z=>tailPoint(-1,z,'divider')[0],z=>tailPoint(1,z,'divider')[0]);
for(const s of spanSides){
  const left=s<0?'cycle':'drive',right=s<0?'drive':'cycle';
  const gap=s<0?.025:.028;
  strip('verge/'+s,vergeEnd,z=>tailPoint(s,z,left)[0]+gap,z=>tailPoint(s,z,right)[0]-gap);
}
export function avenueTailPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const face of [...tailMotor,...tailTracks,...tailWalks])registerGrade(t,face);
  for(const bed of tailBeds)t.addPaving(bed,()=>-.53);
}
