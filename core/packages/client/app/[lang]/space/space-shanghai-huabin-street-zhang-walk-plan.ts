import type { Point } from './space-shanghai-block';
import { grades, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { marinaAngle, marinaCuts, marinaPoint } from './space-shanghai-huabin-street-marina-axis';
import { basinRun, basinTrack, basinWidth } from './space-shanghai-huabin-street-shore-basin-plan';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { zhangDeck, zhangPier, type ZhangRail, type ZhangTerrain } from './space-shanghai-huabin-street-zhang-support';
import type { Vec3 } from './space-state';

export const zhangWalkKey='huabinZhangjiatangWalk';
export const zhangWalkOrigin:Point=[-4540,11453];
export const zhangMasts=[13.85,26.4,36.85,45.6,56.05,68.6];
export const zhangLength=13.85+54.75+13.85;
const middle=zhangLength/2;
const north=41.4,south=37.67;
export const zhangFirst=-north,zhangLast=zhangLength+south;
const width=8;
const divider=width*(basinTrack/basinWidth-.5);
const base:Point=[-4540.8183,11453.196];
const bearing=.18493149,radius=97.5;
type Section={point:Point;angle:number};
function arc(t:number):Section {
  const theta=(t-middle)/radius;
  const u=radius*(1-Math.cos(theta)),v=radius*Math.sin(theta);
  const c=Math.cos(bearing),s=Math.sin(bearing);
  return {point:[base[0]+u*c-v*s,base[1]+u*s+v*c],angle:bearing-theta};
}

// A closed-form circular fit to the six surveyed mast feet. The park
// paths on either side have a different bearing. Blend the tangents,
// preserving the full shared cross section at the southern landing.
function link(a:Section,b:Section,length:number,t:number):Section {
  const f=t/length,g=1-f;
  const coordinate=(i:number,start:number,end:number)=>{
    const x=a.point[i],z=b.point[i];
    return x+(z-x)*f*f*(1+2*g)+length*f*g*(g*start-f*end);
  };
  const dx=(i:number,start:number,end:number)=>
    6*(b.point[i]-a.point[i])*f*g/length+g*(1-3*f)*start+f*(3*f-2)*end;
  const x=-Math.sin(a.angle),u=-Math.sin(b.angle),z=Math.cos(a.angle),v=Math.cos(b.angle);
  return {point:[coordinate(0,x,u),coordinate(1,z,v)],angle:Math.atan2(-dx(0,x,u),dx(1,z,v))};
}
const first={point:[-4496.682,11385.96] as Point,angle:.8151};
const [u,v]=basinRun[0];
const last={point:marinaPoint(u+basinWidth/2,v),angle:marinaAngle};
function plan(t:number) {
  if(t<0)return link(first,arc(0),north,t+north);
  if(t>zhangLength)return link(arc(zhangLength),last,south,t-zhangLength);
  return arc(t);
}

// The designer quotes about four metres over the water. The grade is
// estimated. Use one continuous tangent across both abutments, easing
// onto the flat riverside trail at the two toes and over the crown.
const crown=3.49,crest=11,toe=6;
const grade=(crown-bankLevel)/(south+middle-(toe+crest)/2);
function elevation(t:number) {
  const d=Math.abs(t-middle);
  if(d<crest)return crown-grade*d*d/(2*crest);
  if(t>=0&&t<=zhangLength)return crown-grade*(d-crest/2);
  const length=t<0?north:south,run=t<0?t+north:zhangLast-t;
  const span=Math.min(length,Math.max(0,run));
  const blend=span/length;
  const slope=span<toe?span*span/(2*toe):span-toe/2;
  return bankLevel+grade*(slope+(south-length)*blend*blend*(3-2*blend));
}
export function zhangWalkRow(t:number) {
  const {point:[x,z],angle}=plan(t),y=elevation(t);
  const approach=Math.max(0,-t/north,(t-zhangLength)/south);
  const scale=1+(basinWidth/width-1)*approach;
  const c=scale*Math.cos(angle),s=scale*Math.sin(angle);
  const at=(d:number,h=0):Vec3=>[x+d*c,y+h,z+d*s];
  const point=(d:number):Point=>[x+d*c,z+d*s];
  return {t,y,angle,scale,at,point};
}
const limits=marinaCuts([zhangFirst,0,...zhangMasts,middle,zhangLength,zhangLast]);
const stations:number[]=[zhangFirst];
for(let i=1;i<limits.length;i++){
  const a=limits[i-1],b=limits[i],count=Math.ceil((b-a)/1.907);
  for(let j=1;j<=count;j++)stations.push(j===count?b:a+(b-a)*j/count);
}
export const zhangWalkRows=stations.map(zhangWalkRow);
type Row=ReturnType<typeof zhangWalkRow>;
export const zhangWalkDeck:{finish:'run'|'path';face:StreetGrade}[]=[];
const rails:ZhangRail[]=[];
for(let i=1;i<zhangWalkRows.length;i++){
  const a=zhangWalkRows[i-1],b=zhangWalkRows[i];
  const corner=(r:Row,d:number):GradeCorner=>[r.point(d),r.y];
  for(const [l,r] of [[-4,divider],[divider,4]]){
    for(const face of grades(corner(a,l),corner(b,l),corner(b,r),corner(a,r))){
      zhangWalkDeck.push({finish:l< -3?'run':'path',face});
    }
  }
  const rail=(d:number,width:number,h:number)=>rails.push({
    path:[a.point(d),b.point(d)],width,top:Math.max(a.y,b.y)+h,bottom:Math.min(a.y,b.y)-.031,
  });
  for(const d of [-3.908,3.908])rail(d,.143,1.233);
  // The two runs of the inverted Fink truss occupy the central island.
  // Do not project a building footprint down into the navigable channel.
  if(a.t>=0&&b.t<=zhangLength)for(const d of [-.447,0,.447])rail(d,.486,1.975);
}

export const zhangWalkPiers=[zhangMasts[0],zhangMasts[5]].map(zhangWalkRow);
for(const r of zhangWalkPiers)zhangPier(rails,r.point(0),r.angle,1.943,1.368,r.y-1.13);
for(const r of [zhangWalkRow(0),zhangWalkRow(zhangLength)])zhangPier(rails,r.point(0),r.angle,7.96,.46,r.y-.324);
export function zhangWalkPaving(terrain:ZhangTerrain) {
  zhangDeck(terrain,zhangWalkDeck.map(({face})=>face),2.7,2);
  terrain.addLowRails(rails);
}
