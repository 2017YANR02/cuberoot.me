import type { Plan, Point } from './space-shanghai-block';
import { bailongRampEdge } from './space-shanghai-huabin-bocui-plan';
import { campusGrade, campusPoint, huabinCampuses } from './space-shanghai-huabin-campus-plan';
import { fieldLot, baiseCarpark, meadow, southBelt, westPad } from './space-shanghai-huabin-garden-baise-plan';
import { grades, kerb, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { longwuPoint } from './space-shanghai-huabin-street-longwu-plan';
import { huabinBusStop } from './space-shanghai-huabin-street-plan';
import { baiseBranchEntrance } from './space-shanghai-huabin-yuannan-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { between } from './space-xuhui-survey';

// The three road edges come from the mapped carriageways, not the parcel
// walls. The ends of the two offset bands are mitred at every OSM corner.
export const northLane:Plan=[
  [-5341.6,12193],[-5325.5,12186],[-5309.5,12180],[-5288.5,12173.2],
  [-5248,12161.2],[-5225.5,12153.6],[-5197.6,12143.1],[-5082.3,12096.5],
  [-5062.2,12088.4],[-5050.3,12081.5],[-5041.2,12071.8],
];
export const southLane:Plan=[
  [-5259.5,12202],[-5218.3,12179.1],[-5127.9,12132.6],[-5085.4,12116.6],
  [-5056.7,12108.3],[-5048.5,12108.4],[-5038.4,12114.7],
];
export const baise:Plan=[[-5402.7,12029.4],[-5384.2,12023.5],[-5373.7,12020.1],
  [-5317.9,12003.1],[-5064.8,11926.1],[-5048.9,11924.2]];
export const branch:Plan=[[-5402.7,12029.4],[-5396.7,12049.1],[-5387.5,12076.4],
  [-5377.4,12103.9],[-5341.6,12193]];

export const flagsY=huabinBusStop.walkLevel-.65;
export const cycleY=-.601;
type Section=[Point,Point];
type Surface='flags'|'cycle'|'grass'|'verge'|'sand'|'median';
export const flats:{points:Plan;finish:Surface;y:number}[]=[];
export const ramps:StreetGrade[]=[];
export const kerbFaces:StreetGrade[]=[];
export const kerbs:Plan[]=[];
export const crossings:Section[]=[];
function flat(points:Plan,finish:Surface='flags',y=flagsY) {
  flats.push({points,finish,y});
}
function band(log:Section[],finish:Surface='flags',y=flagsY) {
  const near=log.map(p=>p[0]),far=log.map(p=>p[1]);
  flat([...near,...far.reverse()],finish,y);
  if (finish==='flags') kerbs.push(log.map(([a,b])=>between(a,b,.053)));
}
function run(p:Plan,from:number,to:number,d:number,w=2.91):Section[] {
  const cuts:Section[]=[];
  for(let i=from;i<=to;i++) cuts.push([offsetPoint(p,i,d),offsetPoint(p,i,d+Math.sign(d)*w)]);
  return cuts;
}
// A pair of lowered kerbs is perpendicular to each lane. The two
// crossings change bearing on the triangular refuge, as in the image.
function crossing(p:Plan,i:number,d:number) {
  const [x,z]=p[i],[u,v]=p[i+1];
  const a=Math.atan2(v-z,u-x), c=Math.cos(a),s=Math.sin(a);
  const at=(t:number,w:number):Point=>[x+c*(d+t)-s*w,z+s*(d+t)+c*w];
  const lane=p===branch?3.01:5.51;
  crossings.push([at(0,.34-lane),at(0,lane-.34)]);
  const flank=(side:number):[Section,Section]=>{
    const width=p===branch?(side<0?2.71:1.88):2.91;
    const edges:Section[]=[-3.56,-1.82,1.82,3.56].map(t=>[at(t,side*lane),at(t,side*(lane+width))]);
    // The southern landing spans the entire short section between two
    // bends. Finish the ramp wings at the actual kerb mitres.
    if(p===southLane && side>0) [edges[0],edges[3]]=run(p,i,i+1,5.51);
    if(p===southLane && side<0) edges[0]=run(p,i,i,-5.51)[0];
    const y=[flagsY,-.6315,-.6315,flagsY];
    for(let k=1;k<edges.length;k++){
      const [a,b]=edges[k-1],[c,d]=edges[k];
      ramps.push(...grades([a,y[k-1]],[b,flagsY],[d,flagsY],[c,y[k]]));
      kerb(kerbFaces,-.65,[a,y[k-1]],[c,y[k]],side<0);
    }
    return [edges[0],edges[3]];
  };
  return [flank(-1),flank(1)] as const;
}
const [outerN,islandN]=crossing(northLane,8,4.4);
const [islandS,outerS]=crossing(southLane,4,3.37);

// Shangzhong Road. The walk follows the carriageway and narrows at
// the school corner. The eastern section joins the existing bridge.
const branchEnd:Section=[[-5340.79,12186.64],[-5339.6,12183.99]];
export const northCuts=run(northLane,1,7,-5.51);
band([branchEnd,...northCuts,outerN[0]]);
export const southCuts=run(southLane,0,3,5.51);
band([...southCuts,outerS[0]]);
// Carry the pavement past the last trees, then taper back into the
// mapped shoulder. Keep the end within its 2.3 m walkable verge.
const tip=(d:number)=>between(southCuts[0][0],southCuts[0][1],d/2.91);
const tail=(d:number):Point=>{
  const [x,z]=tip(d);
  return [x-3.93,z+2.36];
};
ramps.push(...grades([tip(0),flagsY],[tip(2.91),flagsY],[tail(2.14),-.6315],[tail(0),-.6315]));
const join=(w:number)=>longwuPoint(-1,12121,w);
flat([outerS[1][0],[-5048.84,12114.68],[-5048.51,12117.54],join(3.55),join(7.51),outerS[0][1],outerS[1][1]]);
flat([[-5048.84,12114.68],[-5045.29,12117.23],join(0),join(3.55),[-5048.51,12117.54]],'cycle',cycleY);
// The little kerb island lies between the two crossing ramps. A planted
// pocket occupies the wider, west end. The landing remains unobstructed.
flat([islandN[0][1],islandN[1][1],islandN[1][0],[-5049.17,12088.88],[-5048.61,12090.17],
  [-5048.06,12100.34],[-5048.53,12102.17],islandS[1][0],islandS[1][1],islandS[0][1]]);
export const refugeBed:Plan=[islandN[0][0],islandN[0][1],islandS[0][1],islandS[0][0],[-5066.16,12104.89],
  [-5067.34,12103.62],[-5067.85,12100.4],[-5066.71,12097.6]];
flat(refugeBed,'verge',-.538);

// West side of Longwu Road. Keep its real bend at Z=12009.1. The widths
// at the long straight section match the 3.55 m and 7.51 m bridge offsets.
export const longwu:Plan=[[-5048.9,11924.2],[-5043.9,12009.1],[-5041.2,12071.8]];
function lw(z:number,d:number):Point {
  const [i,j]=z<12009.1?[0,1]:[1,2];
  const [x,a]=offsetPoint(longwu,i,7+d),[u,b]=offsetPoint(longwu,j,7+d);
  return [x+(u-x)*(z-a)/(b-a),z];
}
const bike=(z:number):Section=>[lw(z,.012),lw(z,3.55)];
export const walk=(z:number):Section=>[lw(z,3.55),lw(z,7.51)];
const bends=[11946,12009.1,12056];
const throat:Section=[[-5058.91,11933.41],[-5059.5,11936.08]];
const toe:Section=[[-5054.68,12077.31],[-5055.08,12076.88]];
band([throat,[[-5056.81,11936.25],[-5059.12,11937.98]],[[-5055.5,11940.54],[-5058.85,11941.46]],
  ...bends.map(bike),bike(12065),[[-5049.57,12071.51],[-5052.63,12069.96]],toe],'cycle',cycleY);
const baiseTop:Section=[[-5076.83,11933.95],[-5075.86,11937.15]];
const northBend:Section[]=[baiseTop,[[-5067.72,11931.53],[-5066.82,11935.5]],[[-5062.11,11931.92],[-5064.5,11936.16]],
  [throat[0],[-5062.96,11937.58]],[throat[1],[-5062.51,11939.39]],
  [[-5059.12,11937.98],[-5062.36,11940.4]],[[-5058.85,11941.46],[-5062.13,11942.68]]];
const southBend:Section[]=[walk(12065),[[-5052.63,12069.96],[-5056.99,12069.45]],
  [toe[1],[-5058.31,12073.64]],[toe[0],[-5059.13,12075.25]],outerN[1]];
// The crossing lands in front of the rounded Bailong arcade. Project
// both ends of its dropped kerb onto the opposite, slightly skew edge.
const [nearA,nearB]=bailongRampEdge;
const across=(p:Point)=>(p[0]-nearA[0])*(nearB[0]-nearA[0])+(p[1]-nearA[1])*(nearB[1]-nearA[1]);
const [westEnd,eastEnd]=northBend;
const cornerStart=across(westEnd[0]),runLength=across(eastEnd[0])-cornerStart;
function projectCorner(p:Point):Section {
  const t=(across(p)-cornerStart)/runLength;
  return [between(westEnd[0],eastEnd[0],t),between(westEnd[1],eastEnd[1],t)];
}
const corners=[westEnd,projectCorner(nearA),projectCorner(nearB),eastEnd];
const levels=[flagsY,-.6315,-.6315,flagsY];
for(let i=1;i<corners.length;i++){
  const [a,b]=corners[i-1],[c,d]=corners[i];
  ramps.push(...grades([a,levels[i-1]],[b,flagsY],[d,flagsY],[c,levels[i]]));
  kerb(kerbFaces,-.65,[a,levels[i-1]],[c,levels[i]],true);
}
export const baiseCrossing:Section=[between(nearA,nearB,.5),between(corners[1][0],corners[2][0],.5)];
band([...northBend.slice(1),...bends.map(walk),...southBend]);

// Lower the Baise Road sidewalk across the existing parking mouth. Share
// the exact two outside corners of the drive with the parking surface.
const [a,b,c,d]=fieldLot.slice(1,5);
const driveA:Section=[b,between(b,a,.5)], driveB:Section=[c,between(c,d,.5)];
const ease=(edge:Section,t:number):Section=>edge.map(([x,z])=>[x+.957*t,z-.291*t]) as Section;
for(const [cut,other] of [[driveA,ease(driveA,-2.74)],[driveB,ease(driveB,2.74)]]) {
  ramps.push(...grades([cut[0],baiseCarpark],[cut[1],baiseCarpark],[other[1],flagsY],[other[0],flagsY]));
}
const baiseWest:Section=[[-5390.86,12029.86],[-5389.97,12033.03]];
const baiseCuts=run(baise,1,3,4.01,3.23);
band([baiseWest,...baiseCuts,ease(driveA,-2.74)]);
band([ease(driveB,2.74),baiseTop]);

// Baise Branch Road leads from the small school crossing to the north
// carriageway. Keep the wall and the running track clear of both bands.
const [branchEast,branchWest]=crossing(branch,0,13.26);
const [bx,bz]=branch[3],dx=branch[4][0]-bx,dz=branch[4][1]-bz;
const span=Math.hypot(dx,dz);
const [southEast,southWest]=crossing(branch,3,span-15.67);
const east:Section[]=[branchEast[1],...run(branch,1,3,-3.01,2.71),
  [[-5341.88,12184.14],[-5339.31,12183.02]]];
// The first metre of the driveway is already part of No. 133. Meet
// its actual swept polygon, including the skew corners in the walk.
const {points:mouth,top}=baiseBranchEntrance,landing=top-.65;
const dist=([x,z]:Point)=>((x-bx)*dx+(z-bz)*dz)/span;
const eastOffset=([x,z]:Point)=>((x-bx)*dz-(z-bz)*dx)/span;
const along=(u:number,d:number):Point=>[bx+(dx*u+dz*d)/span,bz+(dz*u-dx*d)/span];
function wing(i:number,sign:number) {
  const a=mouth[i],b=mouth[i-sign],d=eastOffset(a);
  const far=between(a,b,(5.72-d)/(eastOffset(b)-d));
  const u=dist(a)+sign*.21;
  const toe=along(u,3.01);
  const pair:Section=[along(u+sign*2.39,3.01),along(u+sign*2.39,5.72)];
  ramps.push(...grades([pair[0],flagsY],[pair[1],flagsY],[far,landing],[a,landing],[toe,-.6315]));
  kerb(kerbFaces,-.65,[pair[0],flagsY],[toe,-.6315],sign<0);
  return {a,toe,pair};
}
const entryA=wing(0,-1),entryB=wing(mouth.length-1,1);
ramps.push(...grades([entryA.toe,-.6315],[entryA.a,landing],[entryB.a,landing],[entryB.toe,-.6315]));
kerb(kerbFaces,-.65,[entryA.toe,-.6315],[entryB.toe,-.6315],true);
band([...east.slice(0,4),entryA.pair]);
band([entryB.pair,southEast[0]]);
band([southEast[1],east[4]]);
flat([branchEast[0][0],[-5396.73,12035.68],[-5394.78,12032.71],baiseWest[0],baiseWest[1],[-5392.77,12034.87],branchEast[0][1]]);
flat([...east[east.length-1],branchEnd[1],branchEnd[0]]);
const turn:Section=[[-5348.46,12184.01],[-5350.16,12184.67]];
const west:Section[]=[branchWest[1],...run(branch,1,3,3.01,1.88),turn];
const school=huabinCampuses[1],yard=campusGrade.yard-.65;
// At No. 35 the gate is only 0.5–0.8 m behind the pavement. Lower the
// full 1.88 m width for the driveway, returning to kerb height at both
// wings. Project the school stations onto the two actual road offsets.
const station=([x,z]:Point)=>(z-school.anchor[1])*Math.cos(school.angle)-(x-school.anchor[0])*Math.sin(school.angle);
const bend=station(west[2][1]);
function entrance(v:number) {
  const edge=(side:number)=>{
    if(v===bend)return west[2][side];
    const i=v<bend?1:2,a=west[i][side],b=west[i+1][side];
    return between(a,b,(v-station(a))/(station(b)-station(a)));
  };
  const [a,b,c]=school.grounds,[first,last]=v<b[1]?[a,b]:[b,c];
  const land=campusPoint(school,between(first,last,(v-first[1])/(last[1]-first[1])));
  const t=Math.min(1,Math.max(0,(-34.8-v)/2.67,(v+25.26)/2.67));
  const kerb=-.6315+(flagsY+.6315)*t;
  const inner=edge(0),outer=edge(1),span=Math.hypot(inner[0]-land[0],inner[1]-land[1]);
  const walk=kerb+(yard-kerb)*(1-t)*1.88/span;
  return {inner,outer,land,kerb,walk};
}
const drive=[-37.47,bend,-35,-34.8,-25.26,-22.59].map(entrance);
const first=drive[0],last=drive[drive.length-1];
band([...west.slice(0,2),[first.inner,first.outer]]);
band([[last.inner,last.outer],west[3],southWest[0]]);
band([southWest[1],turn]);
for(let i=1;i<drive.length;i++) {
  const a=drive[i-1],b=drive[i];
  ramps.push(...grades([a.inner,a.kerb],[a.outer,a.walk],[b.outer,b.walk],[b.inner,b.kerb]),
    ...grades([a.outer,a.walk],[a.land,yard],[b.land,yard],[b.outer,b.walk]));
  kerb(kerbFaces,-.65,[a.inner,a.kerb],[b.inner,b.kerb]);
}
flat([...branchWest[0],[-5406.17,12038.97],[-5408.25,12038.98],[-5411.2,12039.97],
  [-5412.16,12036.6],[-5407.56,12035.14],[-5404.21,12035.91]]);

// School entrance on way 1270942535. Run a short paved apron from
// the street to the actual break between the two walls.
const road=northLane[0];
const angle=Math.atan2(58.3,-111),co=Math.cos(angle),si=Math.sin(angle);
export const schoolPoint=(u:number,v:number):Point=>[road[0]+co*u-si*v,road[1]+si*u+co*v];
const schoolEdge=(s:number):Section=>[schoolPoint(s,5.51),schoolPoint(s,8.16)];
// End at the west lip of the school drive, before the turning lane
// at Pingfu Road. Both sidewalks and the gate ramp share this edge.
export const schoolLimit=106;
export const schoolEnd=schoolEdge(schoolLimit);
flat([turn[0],[-5347.89,12186.62],[-5348.21,12188.53],[-5349.73,12190.72],
  ...schoolEdge(10),[-5351.55,12189.28],[-5349.39,12188.22],[-5349.48,12186.9],turn[1]]);
band([schoolEdge(10),schoolEnd]);
const [start,end]=school.grounds.slice(2,4);
const gate=(u:number)=>campusPoint(school,between(start,end,(u-start[0])/(end[0]-start[0])));
const gateA=gate(-34.64),gateB=gate(-44.38);
ramps.push(...grades([schoolPoint(96,8.16),flagsY],[schoolEnd[1],flagsY],
  [gateB,yard],[gateA,yard]));
flat([schoolPoint(13,8.16),schoolPoint(96,8.16),gateA,gate(44)],'grass',-.635);

// Fill only the strips between the sidewalk and the visible frontage.
// Keep the narrow access lane of the existing housing compound clear.
flat([baiseCuts[2][1],ease(driveA,-2.74)[1],driveA[1],a,fieldLot[0],meadow[0],
  between(westPad[0],westPad[1],.16)],'sand',-.64);
flat([driveB[1],ease(driveB,2.74)[1],...northBend.map(s=>s[1]),
  walk(11946)[1],walk(11951.7)[1],meadow[7],meadow[6],meadow[5],
  fieldLot[5],d],'sand',-.64);
flat([east[1][1],east[2][1],[-5382.26,12069.26],[-5382.26,12050.19],[-5372.21,12035.81],
  [-5368.63,12032.2],[-5371.59,12027.2],baiseCuts[0][1],baiseWest[1],[-5392.77,12034.87],
  branchEast[0][1],branchEast[1][1]],'grass',-.628);
flat([...northCuts.slice(3).map(s=>s[1]),outerN[0][1],...southBend.slice().reverse().map(s=>s[1]),
  walk(12056)[1],walk(12054.8)[1],...southBelt.slice(2),northCuts[2][1]],'grass',-.685);
flat([east[2][1],east[3][1],entryA.pair[1],entryB.pair[1],southEast[0][1],southEast[1][1],
  east[4][1],[-5339.26,12183.2],[-5331.05,12158.05],
  [-5338.11,12147.87],[-5349.07,12146.22],[-5381.96,12069.77]],'grass',-.628);
flat([branchWest[0][1],...west.slice(0,2).map(s=>s[1]),first.outer,first.land,
  campusPoint(school,school.grounds[0]),[-5411.2,12039.97],[-5408.25,12038.98],[-5406.17,12038.97]],'grass',-.658);
flat([last.outer,west[3][1],southWest[0][1],southWest[1][1],turn[1],[-5349.48,12186.9],campusPoint(school,school.grounds[2]),
  last.land],'grass',-.658);
