import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longruiBearing, longruiOrigin } from './space-shanghai-huabin-neighbors-plan';
import { avenueSection, avenueWalk } from './space-shanghai-huabin-street-avenue-axis';
import { avenueCentre, avenueEnd, avenueLine, avenueSections, avenueWest, postRing, stopRing } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { spanSides, spanWalkWidth, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const junctionKey='huabinLongtengJunction';
export { avenueOrigin as junctionOrigin } from './space-shanghai-huabin-street-avenue-axis';
const [x0,z0]=longruiOrigin,c=Math.cos(longruiBearing),s=Math.sin(longruiBearing);
export const ruiPoint=(u:number,v:number):Point=>[x0+c*u-s*v,z0+s*u+c*v];
export const ruiLocal=([x,z]:Point):Point=>[c*(x-x0)+s*(z-z0),c*(z-z0)-s*(x-x0)];

// Longrui Road turns another half degree at the last map node before
// the shops. Match the existing straight paving exactly at station 126.
export const ruiTurn=Math.hypot(97.8,26.3);
const [bikeU,bikeV]=ruiLocal([-4625.9,12405.5]);
export const ruiCentre=(u:number)=>Math.max(0,u-ruiTurn)*bikeV/(bikeU-ruiTurn);
export const ruiFront=(side:SpanSide,u:number,d=0):Point=>{
  const t=Math.min(1,Math.max(0,(u-126)/6));
  return ruiPoint(u,t*ruiCentre(u)+side*(3.04-.053*t+d));
};
export const zebra={west:218.515,north:-18.956,south:17.678,half:2.074};
export const junctionEnd=12497.57;
export const westBikeEnd=12405.5;
export const junctionSolids:ShanghaiPolygon[]=[];
function solid(id:string,points:Plan,height:number) {
  junctionSolids.push({id:junctionKey+'/'+id,kind:'building',points:[...points,points[0]],height});
}

// Locate an intersection between a crosswalk and any of the mapped
// curves. The east and west ramps are skewed by almost seven metres.
export function atDepth(v:number,curve:(z:number)=>Point) {
  let z=ruiPoint(244,v)[1];
  for(let i=0;i<4;i++)z+=(v-ruiLocal(curve(z))[1])*.966;
  return z;
}
// Split even an individual painted dash at the streaming boundary.
// Both street segments must carry the same pitch and phase.
export function junctionDashes(side:SpanSide,a:number,b:number) {
  const v=zebra.south+(side<0?2.664+.042:3.478+.201);
  const first=atDepth(v,z=>avenueLine(side,z,'divider'))+(side<0?1.84:28.35+3);
  const dashes:[number,number][]=[];
  for(let z=first;z<b;z+=6)if(z+2.95>a)dashes.push([Math.max(z,a),Math.min(z+2.95,b)]);
  return dashes;
}
const edge=(side:SpanSide,z:number)=>avenueWalk(side,z,-.012);
const edgeAt=(side:SpanSide,v:number)=>atDepth(v,z=>edge(side,z));
export const junctionWalks:StreetGrade[]=[];
export const marketWalk:StreetGrade[]=[],arcadeWalk:StreetGrade[]=[];
export const junctionKerbs:StreetGrade[]=[];
const lip=-.632, terrace=-.555, shops=-.487, back=spanWalkWidth;
function ramp(x:number) {
  return Math.min(1,Math.max(0,(Math.abs(x)-zebra.half-.15)/1.456));
}
type Strip=[GradeCorner,GradeCorner,GradeCorner];
function sidewalk(rows:Strip[],reverse:boolean,surface=junctionWalks) {
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    for(const j of [0,1])surface.push(...grades(a[j],b[j],b[j+1],a[j+1]));
    kerb(junctionKerbs,-.812,a[0],b[0],reverse);
    kerb(junctionKerbs,-.812,b[2],a[2],reverse);
  }
}
function avenueRow(side:SpanSide,z:number):Strip {
  const pt=edge(side,z),v=ruiLocal(pt)[1],t=Math.min(ramp(v-zebra.north),ramp(v-zebra.south));
  return [[pt,lip+t*(terrace-lip)],[avenueWalk(side,z,1.49),terrace],[avenueWalk(side,z),terrace]];
}
const curbOffsets=[-3.68,-2.224,2.224,3.68];
export const riverShopWalk:GradeCorner[]=[];
export const riverGardenWalk:GradeCorner[]=[];
for(const side of spanSides){
  const cuts=[zebra.north,zebra.south].flatMap(v=>curbOffsets.map(d=>edgeAt(side,v+d)));
  const slices=side<0 ? [[avenueEnd,edgeAt(side,-11.18)],[edgeAt(side,13.72),junctionEnd]]
    : [[avenueEnd,junctionEnd]];
  for(const [a,b] of slices){
    const rows=avenueSections(a,b,...cuts).map(z=>avenueRow(side,z));
    if(side<0&&b===junctionEnd)riverShopWalk.push(...rows.map(row=>row[2]));
    if(side>0)riverGardenWalk.push(...rows.map(row=>row[2]));
    sidewalk(rows,side<0);
  }
}
// The residential entrances are opposite different stretches of the
// street. Keep the shop-side edge level and lower only the outer 1.49 m.
const southApron=[119,120.58,134.613,136.143] as const;
const northApron=[174.39,175.631,184.535,185.816] as const;
export const ruiStations=[126,132,...southApron.slice(2),...northApron,...curbOffsets.map(d=>zebra.west+d)];
export const ruiBend=ruiStations[ruiStations.length-1];
function driveway(side:SpanSide,u:number) {
  const [a,b,c,d]=side<0?northApron:southApron;
  return Math.min(1,Math.max(0,(b-u)/(b-a),(u-c)/(d-c)));
}
const frontRow=(side:SpanSide,u:number):Strip=>[
  [ruiFront(side,u),lip+Math.min(ramp(u-zebra.west),driveway(side,u))*(shops-lip)],
  [ruiFront(side,u,1.49),shops],[ruiFront(side,u,back),shops],
];
export const ruiCorners:{north:Strip[];south:Strip[]}={north:[],south:[]};
// The last shop on the existing commercial block ends at u=126.
// Its paving still covers the rear portion behind this short ramp.
const entry=[southApron[0],southApron[1],ruiStations[0]].map(u=>frontRow(1,u));
for(let i=1;i<entry.length;i++){
  const a=entry[i-1],b=entry[i];
  marketWalk.push(...grades(a[0],b[0],b[1],a[1]));
  kerb(junctionKerbs,-.812,a[0],b[0],false);
}
// Continue the clear driveway to the 22.1 m station where the housing
// estate takes over. Its western neighbour covers the first lane.
export const yingtaiApronEnd=135.3,yingtaiApronDepth=22.1;
const entryRows=[...ruiStations.filter(u=>u<yingtaiApronEnd),yingtaiApronEnd];
for(let i=1;i<entryRows.length;i++){
  const u=entryRows[i-1],v=entryRows[i];
  marketWalk.push(...grades(frontRow(1,u)[2],frontRow(1,v)[2],
    [ruiPoint(v,yingtaiApronDepth),shops],[ruiPoint(u,yingtaiApronDepth),shops]));
}
for(const side of spanSides) {
  const rows=ruiStations.map(u=>frontRow(side,u));
  const a=rows[rows.length-1],v=side<0 ? -11.18 : 13.72;
  const b=avenueRow(-1,edgeAt(-1,v));
  const corners=side<0 ? ruiCorners.north : ruiCorners.south;
  corners.push(a);
  for(let i=1;i<12;i++){
    const t=i/12,angle=t*Math.PI/2;
    const corner=(j:number):GradeCorner=>{
      const [u0,v0]=ruiLocal(a[j][0]),[u1,v1]=ruiLocal(b[j][0]);
      return [ruiPoint(u0+(u1-u0)*Math.sin(angle),v1+(v0-v1)*Math.cos(angle)),a[j][1]+t*(b[j][1]-a[j][1])];
    };
    corners.push([corner(0),corner(1),corner(2)]);
  }
  corners.push(b);
  sidewalk(rows,side>0,side>0?marketWalk:arcadeWalk);
  sidewalk(corners,side>0);
}

// Keep the three arms open all the way across the central landing.
// The mapped carriageways already consume most of the photographed
// refuge width. Use the remaining space instead of moving traffic.
export const medianPoint=(z:number):Point=>[avenueCentre(z).x,z];
export const refugePoint=(v:number)=>medianPoint(atDepth(v,medianPoint));
export const refugePosts=[zebra.north,zebra.south].flatMap(v=>[-2.069,2.069].map(d=>refugePoint(v+d)));
export const islands:Plan[]=[];
export const junctionHedges:Plan[]=[];
const westStation=(v:number)=>atDepth(v,avenueWest);
export const junctionGreenStart=westStation(zebra.south+3.21);
export const junctionGreenEnd=westStation(zebra.north-3.27);
// The southbound boarding island replaces the planting between the
// two short hedges. The cycle track continues behind the bus stop.
export const platformStart=12440.61,platformEnd=12486.27;
const trackEdge=(z:number)=>{
  const t=Math.min(1,Math.max(0,(z-westBikeEnd)/(junctionGreenStart-westBikeEnd)));
  return avenueSection(-1,z).cycleEdge+t*1.98;
};
export function westStrip(z:number,t=.5):Point {
  const left=trackEdge(z);
  return [left+(avenueSection(-1,z).driveEdge-left)*t,z];
}
function divider(a:number,b:number,west:boolean,paved=false) {
  const cuts=avenueSections(a,b);
  const points=(margin:number)=>{
    const flank=(s:SpanSide)=>cuts.map((z):Point=>{
      if(west){
        return [s<0 ? trackEdge(z)+.025+margin : avenueSection(-1,z).driveEdge-.025-margin,z];
      }
      const {x,r}=avenueCentre(z);
      return [x+s*r,z];
    });
    return [...flank(-1),...flank(1).reverse()];
  };
  const ring=points(0);
  if(!paved){
    if(west)junctionHedges.push(ring);
    else islands.push(ring);
    solid('island/'+a,points(west?.413:0),.574);
  }
  return ring;
}
for(const [a,b] of [[avenueEnd,junctionGreenEnd],[junctionGreenStart,platformStart],[platformEnd,junctionEnd]])
  divider(a,b,true);
export const westPlatform=divider(platformStart,platformEnd,true,true);
export const westStop=westStrip(platformEnd-2.13,.782);
solid('west-stop',stopRing(-1,westStop),3.887);
for(const [a,b] of [
  [avenueEnd,refugePoint(zebra.north-2.47)[1]],
  [refugePoint(zebra.north+2.5)[1],refugePoint(zebra.north+4.46)[1]],
  [refugePoint(zebra.south-4.46)[1],refugePoint(zebra.south-2.5)[1]],
  [refugePoint(zebra.south+2.47)[1],junctionEnd],
])divider(a,b,false);
export const junctionMedianTrees:Plan=[],junctionWestTrees:Plan=[];
for(const z of [junctionGreenStart+3.21,12437.76,12491.58])junctionWestTrees.push(westStrip(z));
for(let z=refugePoint(zebra.south+4.77)[1];z<junctionEnd-1;z+=9.254)junctionMedianTrees.push(medianPoint(z));
export const junctionLights=[12455.32,12487.64].map(z=>westStrip(z,.687));
export const eastStart=atDepth(zebra.south+2.82,z=>[avenueSection(1,z).cycleEdge,z]);
const eastCuts=avenueSections(eastStart,junctionEnd);
export const eastBorder:Plan=[
  ...eastCuts.map((z):Point=>[avenueSection(1,z).driveEdge+.028,z]),
  ...eastCuts.reverse().map((z):Point=>[avenueSection(1,z).cycleEdge-.028,z]),
];
export function eastStrip(z:number):Point {
  const {driveEdge,cycleEdge}=avenueSection(1,z);
  return [(driveEdge+cycleEdge)/2,z];
}
solid('east',eastBorder,.574);
export const junctionEastTrees:Plan=[];
export const ruiGuide=ruiFront(1,184.61,.223);
export const northGuide=eastStrip(atDepth(64.62,eastStrip));
export const avenuePlate=avenueWalk(-1,edgeAt(-1,-14.552),.237);
for(let z=eastStart+1.27;z<junctionEnd-2;z+=8.233)
  if(Math.abs(z-northGuide[1])>3.57)junctionEastTrees.push(eastStrip(z));
export const throughSignals=spanSides.map(side=>{
  const v=side<0?zebra.south:zebra.north;
  return {
    side, median:refugePoint(v+side*3.418),
    outer:side<0 ? westStrip(westStation(v+4.176),.631) : eastStrip(atDepth(v-3.91,eastStrip)),
  };
});
export const turnSignal=avenueWalk(1,edgeAt(1,1.17),.236);
export const footSignals=spanSides.flatMap(side=>[
  {side,across:false,pt:avenueWalk(side,edgeAt(side,zebra.north-3.216),.239)},
  {side,across:false,pt:avenueWalk(side,edgeAt(side,zebra.south+3.215),.239)},
  {side,across:true,pt:ruiFront(side,zebra.west-3.541,.224)},
]);
export const ruiRails=([
  [-1,126.07,132],[-1,132,174.39],[-1,185.816,214.08],
  [1,136.293,184.172],[1,185.016,214.104],
] as const).map(([side,a,b],i)=>{
  // The north rail sits on the outer kerb, with the hydrant tucked
  // immediately behind it. Keep both clear of the narrowest walking line.
  const at=(u:number,d=0)=>ruiFront(side,u,(side<0?.181:.318)+d);
  solid('rail/'+i,[at(a,-.051),at(b,-.051),at(b,.051),at(a,.051)],1.018);
  return {from:at(a),to:at(b),sharesPost:a===132};
});
const junctionObjects={
  refuge:{points:refugePosts,r:.073,h:.871},westTree:{points:junctionWestTrees,r:.764,h:2.46},
  lamp:{points:junctionLights,r:.158,h:8.67},
  guide:{points:[ruiGuide,northGuide],r:.168,h:7.951},
  plate:{points:[avenuePlate],r:.062,h:2.968},
  signal:{points:[...throughSignals.flatMap(a=>[a.median,a.outer]),turnSignal],r:.138,h:6.793},
  pedestrian:{points:footSignals.map(s=>s.pt),r:.089,h:3.114},
};
for(const [id,{points,r,h}] of Object.entries(junctionObjects))for(const [i,point] of points.entries())
  solid(id+'/'+i,postRing(point,r),h);

// Cycleway 1119094367 ends on the centre line of Longrui. Continue
// the same tangent to the south where the imagery shows the track.
export const junctionFill:StreetGrade[]=[],junctionCycle:StreetGrade[]=[];
const low=(p:Point):GradeCorner=>[p,-.643];
function join(deck:StreetGrade[],a:number,b:number,left:(z:number)=>Point,right:(z:number)=>Point) {
  const cuts=avenueSections(a,b,junctionGreenStart);
  for(let i=1;i<cuts.length;i++){
    const u=cuts[i-1],v=cuts[i];
    deck.push(...grades(low(left(u)),low(left(v)),low(right(v)),low(right(u))));
  }
}
// The generic cycleway material would otherwise end in a pale,
// square-ended tongue halfway across the blacktop at the junction.
// Carry a thin wear course across the whole mouth. Return to the
// normal depth after the final corner of Longrui's original slab.
const bikeCuts=avenueSections(junctionGreenEnd,junctionEnd,junctionGreenStart,westBikeEnd+4.57,westBikeEnd+6.12);
const cap=(z:number,east:boolean):GradeCorner=>[
  east ? [trackEdge(z),z] : edge(-1,z),z<=westBikeEnd+4.57 ? -.6335 : -.643,
];
for(let i=1;i<bikeCuts.length;i++) {
  const a=bikeCuts[i-1],b=bikeCuts[i];
  junctionCycle.push(...grades(cap(a,false),cap(b,false),cap(b,true),cap(a,true)));
}
for(const side of spanSides) {
  const corners=side<0 ? ruiCorners.north : ruiCorners.south;
  const drive=(z:number):Point=>[avenueSection(side,z).driveEdge,z];
  const track=(z:number):Point=>[side<0?trackEdge(z):avenueSection(side,z).cycleEdge,z];
  if(side<0)join(junctionFill,junctionGreenEnd,junctionGreenStart,track,drive);
  else join(junctionFill,avenueEnd,junctionEnd,drive,track);
  let pivot=edge(-1,westBikeEnd);
  for(let i=0;i<3;i++)pivot=edge(-1,edgeAt(-1,ruiCentre(ruiLocal(pivot)[0])+side*2.987));
  junctionFill.push(...grades(low(pivot),...corners.map(row=>low(row[0][0]))));
}
// The original shop paving ends square to the first run of Longrui.
// Patch only the slim gap left by the second run pointing further south.
for(const side of spanSides)junctionFill.push(...grades(low(ruiPoint(0,side*3.04)),low(ruiPoint(0,side*3)),
  low(ruiPoint(ruiTurn,side*3)),low(ruiPoint(ruiTurn,side*3.04))));
junctionFill.push(...grades(low(ruiPoint(ruiTurn,-3.04)),low(ruiPoint(ruiTurn,-3)),
  low(ruiPoint(126,ruiCentre(126)-3)),low(ruiFront(-1,126))));
junctionFill.push(...grades(low(ruiPoint(ruiTurn,3)),low(ruiPoint(ruiTurn,3.04)),
  low(ruiPoint(ruiTurn+.04*(bikeU-ruiTurn)/bikeV,3.04))));
junctionFill.push(...grades(low(ruiFront(-1,126)),low(ruiFront(-1,132)),low(ruiPoint(126,ruiCentre(126)-3))));
export function junctionPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const walk of [junctionWalks,marketWalk,arcadeWalk])for(const tri of walk)registerGrade(t,tri);
  for(const tri of junctionFill)registerGrade(t,tri);
  for(const tri of junctionCycle)registerGrade(t,tri);
  t.addPaving(westPlatform,()=>-.53);
  for(const ring of [...islands,...junctionHedges,eastBorder])t.addPaving(ring,()=>-.53);
}
