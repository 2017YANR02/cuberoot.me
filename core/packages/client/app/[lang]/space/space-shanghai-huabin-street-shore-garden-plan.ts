import { localFace, planPoint, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueWalk } from './space-shanghai-huabin-street-avenue-axis';
import { avenueLimit, tailLevel, tailPoint, tailStations } from './space-shanghai-huabin-street-avenue-tail-plan';
import { grades, levelJoint, registerGradedMesh, stitchGrades, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { junctionEnd, riverGardenWalk } from './space-shanghai-huabin-street-junction-plan';
import { gardenStart, shoreBack, shoreCuts, shoreGrade } from './space-shanghai-huabin-street-shore-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const gardenKey='huabinLongtengEsplanade',groveKey='huabinLongtengGrove';
// West and east ends of the same transverse paths, measured separately.
// The landward sidewalk turns more sharply than the river at Longrui Road.
const controls=[
  [gardenStart,gardenStart],[12357.21,12355.5],[12372.44,12364.89],
  [12414.83,12404.47],[12582.6,12574.2],[12611.92,12606.48],[avenueLimit,avenueLimit],
];
function along(z:number,reverse=false){
  const j=reverse?1:0;
  let i=1;
  while(i+1<controls.length&&z>controls[i][j])i++;
  const a=controls[i-1],b=controls[i],q=(z-a[j])/(b[j]-a[j]);
  return a[1-j]+(b[1-j]-a[1-j])*q;
}
const street=(z:number)=>z>junctionEnd ? tailPoint(1,z,'back') : avenueWalk(1,z);
export function gardenStation(z:number,f:number):GradeCorner {
  const a=street(z),b=shoreBack(along(z));
  const y=tailLevel(z,-.555);
  return [[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])],y+f*(shoreGrade(b[1])-y)];
}
const paths=[
  [12353.45,12359.36],[12387.24,12392.12],[12401.54,12406.78],[12430.77,12436.21],
  [12479.88,12485.43],[12528.91,12533.31],[12581.32,12586.63],[12616.45,avenueLimit],
];
const first=12374.57,last=12419.51;
const shoreStations=shoreCuts.filter(z=>z>gardenStart&&z<avenueLimit).map(z=>along(z,true));
const walk:GradeCorner[]=[
  [street(gardenStart),-.555],...riverGardenWalk,
  ...tailStations.slice(1).map((z):GradeCorner=>[street(z),tailLevel(z,-.555)]),
];
const rows=walk.map(([[,z]])=>z);
const sections=[...new Set([...rows,first,last,...paths.flat(),...controls.map(c=>c[0]),...shoreStations])].sort((a,b)=>a-b);
const breaks=[.003,.167,.247,.442,.556,.82,.997];
type Cover='grass'|'stone'|'path'|'porch';
export const gardenGround:{cover:Cover;tri:StreetGrade}[]=[];
for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],z=(a+b)/2;
  const across=paths.some(([u,v])=>z>u&&z<v);
  const court=z>first&&z<last;
  for(let j=1;j<breaks.length;j++) {
    const u=breaks[j-1],v=breaks[j];
    const cover:Cover=court&&j===1 ? 'porch' : j===2||across ? 'stone' : j===4 ? 'path' : 'grass';
    const cell=grades(gardenStation(a,u),gardenStation(b,u),gardenStation(b,v),gardenStation(a,v));
    for(const tri of cell)gardenGround.push({cover,tri});
  }
}

export const gardenSolids:ShanghaiPolygon[]=[],groveSolids:ShanghaiPolygon[]=[];
export type BankObject={point:Point;y:number;angle:number};
export function bankFixture(solids:ShanghaiPolygon[],id:string,site:BankObject,w:number,d:number,height:number){
  const q=localFace(...site.point,site.angle);
  const points=[planPoint(q,-w,-d),planPoint(q,-w,d),planPoint(q,w,d),planPoint(q,w,-d)];
  solids.push({id,kind:'building',points:[...points,points[0]],height});
  return site;
}
function place(name:string,z:number,f:number,w:number,d:number,height:number,grove=false):BankObject {
  const [[x,a],y]=gardenStation(z,f),[[v,b]]=gardenStation(z+.1,f);
  const point:Point=[x,a],angle=Math.atan2(x-v,b-a);
  const id=(grove?groveKey:gardenKey)+'/'+name+'/'+z;
  return bankFixture(grove?groveSolids:gardenSolids,id,{point,y:f<0?-.555:y,angle},w,d,height);
}
// Leave a clear continuation through the white boxes for both zebra
// crossings and each path around the centre lawn.
export const gardenPlanters:BankObject[]=[];
for(let i=0;i<23;i++){
  const z=12376.57+i*1.891;
  if([12379.1,12389.75,12404.17,12414.91].some(t=>Math.abs(t-z)<1.64))continue;
  gardenPlanters.push(place('planter',z,.079,.337,.337,.61));
}
export const gardenBin=place('bin',12411.81,-.052,.201,.456,.981);
export const gardenSeats=[12446.31,12460.43,12495.1,12515.42,12545.21,12565.15,12601.42]
  .map(z=>place('bench',z,.295,.303,1.192,.464));
export const gardenLights=[12439.1,12469.47,12499.84,12530.21,12560.58,12590.95]
  .filter(z=>!paths.some(([a,b])=>z>a-1&&z<b+1)).map(z=>place('light',z,.347,.099,.099,3.497));

export const gardenTrees:BankObject[]=[];
for(const [t,start,pitch] of [[.073,12363.48,8.317],[.377,12364.13,8.676],[.636,12362.81,8.264],[.878,12367.54,9.123]]) {
  for(let z=start;z<12615;z+=pitch){
    if(t<.1&&z>first-1.745&&z<last+1.76)continue;
    if(paths.some(([a,b])=>z>a-2.13&&z<b+2.13))continue;
    const f=t+.011*Math.sin(z*1.61);
    const [[x,u]]=gardenStation(z,f);
    const busy=[...gardenSeats,...gardenLights].some(({point:[a,b]})=>Math.hypot(a-x,b-u)<2.31);
    if(!busy)gardenTrees.push(place('tree',z,f,.638,.633,2.33,true));
  }
}
// A straight stretch of paving can meet many shorter garden paths.
// Preserve its entire original edge: inserting more samples into a
// differently rounded line can leave visible slivers at the cycle bend.
function edging(rim:GradeCorner[],inner:GradeCorner[]) {
  for(const tri of stitchGrades(rim,inner))gardenGround.push({cover:'porch',tri});
}
const deck:GradeCorner[]=shoreCuts.filter(z=>z>=gardenStart).map(z=>[shoreBack(z),shoreGrade(z)]);
edging(walk,sections.map(z=>gardenStation(z,breaks[0])));
edging(deck,sections.map(z=>gardenStation(z,breaks[breaks.length-1])));
const streetJoint=levelJoint(walk.map(([p])=>p));
const deckJoint=levelJoint(deck.map(([p])=>p));
export function gardenPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  registerGradedMesh(t,gardenGround.map(({tri})=>tri),4);
  t.addPaving(streetJoint,(_,z)=>tailLevel(z,-.555));
  t.addPaving(deckJoint,(_,z)=>shoreGrade(z));
}
