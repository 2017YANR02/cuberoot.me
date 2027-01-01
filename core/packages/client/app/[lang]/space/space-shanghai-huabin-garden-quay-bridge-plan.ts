import type { Plan, Point } from './space-shanghai-block';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { HuabinGardenRail } from './space-shanghai-huabin-garden-shore-plan';
import { pingfuAxis } from './space-shanghai-huabin-juxin-plan';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between } from './space-xuhui-survey';

// Pingfu Road, OSM 1077374330 -> 232168648 -> 232168647. The southern
// road swings slightly at the head of the riverside stair, before the gate.
const north:Point=[-5323.73,12641.03],south:Point=[-5315.27,12668.26];
export const span=Math.hypot(8.46,27.23),tail=span+Math.hypot(1.47,4.73);
export const kerbLine=6.65,pavement=9.85,bridgeLevel=1.085,walkRise=.145;
const lane=-.632,run=27.36;
const spanPoint=(u:number,v:number):Point=>[
  north[0]+(27.23*u+8.46*v)/span,north[1]+(-8.46*u+27.23*v)/span,
];
export function pingfuPoint(u:number,v:number):Point {
  if(v<=span)return spanPoint(u,v);
  if(v>=tail)return pingfuAxis(v-tail,u);
  return between(spanPoint(u,span),pingfuAxis(0,u),(v-span)/(tail-span));
}
const northRun=-run,southRun=span+run;
export const bridgeStart=northRun-5,bridgeEnd=tail+81.66;
const entryStart=tail+39.5,entryEnd=tail+48.5;
const westEntry=tail+55.66,westExit=tail+65.86;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const taper=(v:number)=>clamp(Math.min(v-bridgeStart,bridgeEnd-v)/3);
export const pingfuRoadY=(v:number)=>lane-.098*(1-taper(v))
  +(bridgeLevel-lane)*clamp(Math.min(v-northRun,southRun-v)/run);
function rise(side:number,v:number) {
  // The vehicle entry drops across the full sidewalk. Its back edge has
  // the same endpoints and height as the paving within the property.
  const gate=side<0 ? clamp(Math.max(westEntry-v,v-westExit)/1.8) : clamp(Math.max(entryStart-v,v-entryEnd)/1.8);
  return walkRise*Math.min(taper(v),gate);
}
export const pingfuWalkY=(side:number,v:number)=>pingfuRoadY(v)+rise(side,v);
export const sidewalkJoints=[bridgeStart,bridgeStart+3,northRun,0,span,tail,southRun,entryStart-1.8,
  entryStart,entryEnd,entryEnd+1.8,westEntry-1.8,westEntry,westExit,westExit+1.8,bridgeEnd-3,bridgeEnd];
export const bridgeTops:StreetGrade[]=[],walkTops:StreetGrade[]=[],bridgeSides:StreetGrade[]=[];
export const brickTops:StreetGrade[]=[];
export const bridgeFloor=bridgeLevel-.638;
export const beamDepth=.036;
for(let i=1;i<sidewalkJoints.length;i++) {
  const a=sidewalkJoints[i-1],b=sidewalkJoints[i],above=a===0&&b===span;
  const at=(u:number,v:number,extra=0):GradeCorner=>[pingfuPoint(u,v),pingfuRoadY(v)+extra];
  bridgeTops.push(...grades(at(-kerbLine,a),at(kerbLine,a),at(kerbLine,b),at(-kerbLine,b)));
  for(const side of [-1,1]) {
    const u=side*kerbLine,w=side*pavement;
    const c=at(u,a,rise(side,a)),d=at(u,b,rise(side,b)),e=at(w,a,rise(side,a)),f=at(w,b,rise(side,b));
    const concrete=above || (!rise(side,a)&&!rise(side,b));
    (concrete?walkTops:brickTops).push(...grades(c,d,f,e));
    if(rise(side,a)||rise(side,b)){
      kerb(bridgeSides,above?bridgeFloor:-.784,c,d,side<0);
    }
    const below=above?bridgeFloor:-1.08;
    kerb(bridgeSides,below,e,f,side>0);
  }
}

// The ground grid follows the lanes, including the dropped verge. Limit
// the extra span to overhead queries so it cannot round off the kerbs.
export const pingfuCeilings:BridgeRoadSegment[]=[{
  id:'huabinGardenQuay/232168648',a:north,b:south,from:bridgeLevel,to:bridgeLevel,
  width:2*pavement,depth:bridgeLevel-bridgeFloor+beamDepth,access:'ceiling',
}];
export const flightTop=bridgeLevel+walkRise;
export const postHeight=1.263;
export const parapetLevel=flightTop+postHeight;
// Project the 545850447 stair onto the outside edge of the sidewalk.
// The mapped line goes all the way to the road axis. Keep only the
// portion east of the parapet and use the remaining sidewalk as a landing.
const tangent=(11.85*27.23-11.67*8.46)/(11.67*27.23+11.85*8.46);
export const flightStation=(d:number)=>tail-pavement*tangent+d*Math.hypot(1,tangent);
// A white stone balustrade continues down the south approach on both
// sides. Break it at the public stair, then before each dropped driveway.
const axis=pavement-.128;
export const parapetRows=[
  {u:-axis,ends:[0,span,tail,southRun,westEntry-1.87]},
  {u:axis,ends:[0,flightStation(-1.35)]},
  {u:axis,ends:[flightStation(1.19)+.13,tail,southRun,entryStart-1.87]},
].map(({u,ends})=>{
  const stations=[ends[0]];
  for(let i=1;i<ends.length;i++){
    const a=ends[i-1],d=ends[i]-a,n=Math.max(1,Math.round(d/1.88));
    for(let j=1;j<=n;j++)stations.push(a+d*j/n);
  }
  return {u,stations,ends};
});
const parapets:HuabinGardenRail[]=parapetRows.flatMap(({u,stations})=>stations.slice(1).map((b,i)=>{
  const a=stations[i],path:Plan=[pingfuPoint(u,a),pingfuPoint(u,b)];
  const top=postHeight+Math.max(pingfuWalkY(u,a),pingfuWalkY(u,b));
  return {path,width:.246,top,bottom:b<=span?bridgeFloor:-1.08};
}));
// Short shaped terminal blocks at the two ends of the north joint.
export const endStone:Point[]=[[-1.48,.309],[-1.217,.358],[-1.095,.46],[-.965,.546],[-.826,.576],
  [-.721,.539],[-.633,.691],[-.52,.811],[-.359,.857],[-.177,.795],[-.038,.819]];
for(const u of [-axis,axis])for(let i=1;i<endStone.length;i++){
  const [a,h]=endStone[i-1],[b,k]=endStone[i];
  parapets.push({path:[pingfuPoint(u,a),pingfuPoint(u,b)],width:.221,bottom:-1.08,
    top:Math.max(pingfuWalkY(u,a)+h,pingfuWalkY(u,b)+k)});
}
export const pingfuLamps:[number,number][]=[[-7.18,2.27],[7.18,tail+11.76]];
export const hydrant:Point=[7.046,tail+6.7];
// The exposed faces of the raised approaches are retaining walls. Support
// a foot along the sidewalk, but do not let someone simply walk in from
// the lawn one metre below. The only opening here is the surveyed stair.
const wingWalls:HuabinGardenRail[]=[];
for(const side of [-1,1])for(const end of [-1,1]){
  const start=end<0 ? 0 : side<0 ? span : flightStation(1.19);
  const n=12;
  for(let i=0;i<n;i++){
    const a=start+end*1.87*i,b=a+end*1.87,u=side*(pavement-.043);
    const top=Math.min(pingfuRoadY(a),pingfuRoadY(b))+walkRise-.012;
    wingWalls.push({path:[pingfuPoint(u,a),pingfuPoint(u,b)],top,bottom:-1.08,width:.086});
  }
}
export function pingfuPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>) {
  registerGradedMesh(terrain,[...bridgeTops,...walkTops,...brickTops]);
  terrain.addLowRails([...parapets,...wingWalls]);
}
