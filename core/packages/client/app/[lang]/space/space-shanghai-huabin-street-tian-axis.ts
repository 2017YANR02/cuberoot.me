import type { Plan, Point } from './space-shanghai-block';
import { spanSides, spanWalkWidth, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { zhangNorthToe } from './space-shanghai-huabin-street-zhang-axis';
import { zhangRoadRow } from './space-shanghai-huabin-street-zhang-road-plan';

// Metres from Tianyaoqiao South Road. U runs across Longteng Avenue
// towards the water. V increases on the approach to Zhangjiatang.
export const tianOrigin:Point=[-4441.91,11276.18];
export const tianAngle=.7102;
const [x,z]=tianOrigin,c=Math.cos(tianAngle),s=Math.sin(tianAngle);
export const tianPoint=(u:number,v:number):Point=>[x+c*u-s*v,z+s*u+c*v];
export function tianLocal([a,b]:Point):Point {
  return [(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s];
}
export const tianNorth=-289.64;
export const tianFrontNorth=-104.72;
export const tianLanding=tianNorth+2.561;
export const tianCross=[-21.48,17.26];
export const tianHalf=2.079;
export const tianBranch=-25.184;
export const tianWest=-53.53;
export const tianBridge=zhangRoadRow(zhangNorthToe);
export const tianPitch=spanWalkWidth;
export function tianHeight(gap:number) {
  const delta=Math.max(0,Math.min(1,(gap-tianHalf-.218)/1.735));
  return -.64+.085*delta;
}
export const tianWalkY=(v:number)=>Math.min(tianHeight(Math.min(...tianCross.map(p=>Math.abs(p-v)))),
  -.64+.085*Math.max(0,(v-tianNorth)/(tianLanding-tianNorth)));
export const tianMouthY=(u:number)=>tianHeight(Math.abs(u-tianBranch));
export const tianDrops=(v:number)=>[-1,1].flatMap(s=>[v+s*(tianHalf+.218),v+s*(tianHalf+1.953)]);

// Each street has four separate lane profiles in the base map.
// Keep them distinct all the way to the skewed bridge seam.
function axis(points:Plan) {
  const line=points.map(tianLocal);
  const at=(v:number)=>{
    let j=1;
    while(j<line.length-1&&line[j][1]<v)j++;
    const [u,a]=line[j-1],[w,b]=line[j],slope=(w-u)/(b-a);
    return {x:u+slope*(v-a),scale:Math.hypot(1,slope),slope};
  };
  const point=(v:number,d=0):Point=>{
    const {x,scale}=at(v);
    return tianPoint(x+d*scale,v);
  };
  return {at,point,line};
}
const west=axis([[-4203.3,10984.1],[-4419.4,11243],[-4445.1,11273.8],[-4514.7,11351.5]]);
const east=axis([[-4222.6,11018.1],[-4438.7,11278.7],[-4507.9,11358]]);
const outward=axis([[-4241.6,11019.9],[-4353.6,11155.1],[-4449.9,11269.4],[-4477.5,11297.9],[-4505.7,11327],[-4521.1,11348]]);
const inward=axis([[-4223.7,11032.9],[-4290.8,11115.2],[-4400.6,11246.1],[-4433.3,11282.5],[-4476.7,11330.9],[-4517.7,11379.2]]);
export const tianAxes=spanSides.map((side,i)=>{
  const car=i?east:west,bike=i?inward:outward;
  const edge=(v:number,d=0)=>bike.point(v,side*(.993+d));
  return {side,car,bike,edge,tip:tianBridge.walk[i].map(p=>p[0])};
});
const branch=tianLocal([-4449.9,11269.4]),first=tianLocal([-4521.4,11174.6]);
const slope=(branch[1]-first[1])/(branch[0]-first[0]);
export const tianCenter=(u:number)=>branch[1]+(u-branch[0])*slope;
export const tianSide=(side:SpanSide,u:number,d=0)=>tianPoint(u,tianCenter(u)+side*(2.998+d)*Math.hypot(slope,1));

// The gap patches tuck below the original deck at the kerb returns.
// Keep tyres and feet on whichever asphalt surface is visible.
export function tianAsphalt(x:number,z:number) {
  const [u,v]=tianLocal([x,z]);
  if(u<=branch[0]&&Math.abs(v-tianCenter(u))<=3*Math.hypot(slope,1))return -.64;
  for(const {car,bike} of tianAxes){
    const a=car.at(v),b=bike.at(v);
    if(Math.abs(u-a.x)<=4*a.scale||Math.abs(u-b.x)<=b.scale)return -.64;
  }
  return -.646;
}
