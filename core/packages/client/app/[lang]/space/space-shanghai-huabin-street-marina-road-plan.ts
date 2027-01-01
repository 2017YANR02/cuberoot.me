import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { postRing } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  marinaAngle, marinaCrossings, marinaCuts, marinaDrops, marinaLanes, marinaLateral, marinaLip, marinaPoint, marinaWalkY,
} from './space-shanghai-huabin-street-marina-axis';
import { quayStart } from './space-shanghai-huabin-street-shore-quay-plan';
import { bankX } from './space-shanghai-huabin-street-shore-reach-axis';
import {
  approachEnds, bridgehead, spanSides, spanWalkWidth, type SpanSide,
} from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const marinaRoadKey='huabinLongtengXitai';
export const marinaRoadSolids:ShanghaiPolygon[]=[];
export const marinaKerbs:StreetGrade[]=[];
type Cover='walk'|'patch'|'cycle';
export const marinaPaving:{cover:Cover;face:StreetGrade}[]=[];
function lay(cover:Cover,...corners:GradeCorner[]){
  for(const face of grades(...corners))marinaPaving.push({cover,face});
}

// The two mapped carriageways overlap north of the bend, as do the
// cycle and motor lanes between the courts. Never put a raised island
// through either centreline. The road markings can taper independently.
const [west,east]=marinaLanes;
const toe=approachEnds.north;
export const crossN=marinaCrossings[0][0],crossS=marinaCrossings[1][1];
const narrow=[35.4,186.8];
export function marinaLane(v:number) {
  const a=bankX(west.car,v),b=bankX(east.car,v),c=bankX(west.cycle,v),d=bankX(east.cycle,v);
  const gap=b-a,half=Math.max(.164,(gap-8.05)*.5),mid=(a+b)*.5;
  const outer=Math.max(b+3.474,Math.min(b+3.967,d-1.792));
  // At the courts the mapped axes are only 3.35 m apart. Keep the two
  // cycle tracks inside the stripe as it tapers into the shared surface.
  const remote=Math.max(b+2.82,d-1);
  return {a,b,c,d,mid,half,outer,remote};
}
export const marinaStop=210;
const allStations=[quayStart,quayStart+3.9,...marinaDrops,...narrow,marinaStop,
  -16.26,-14.49,-5.7,-3.31,3.31,5.7,8.119,10.01,139,148.5,207.55];
for(const axis of [west.cycle,west.car,east.car,east.cycle,marinaLip]){
  for(const [,v] of axis)if(v>quayStart&&v<marinaStop)allStations.push(v);
}
export const marinaStations=marinaCuts(allStations);
function cross(v:number){
  const {a,c,d,mid,half,outer,remote}=marinaLane(v);
  // A 3 mm reveal keeps the tapered ends off the base road at the
  // crossings and bridge without a full-height kerb across a cycle path.
  const w=Math.max(-.637,Math.min(marinaWalkY(v),-.64+.085*Math.max(0,Math.min(1,(Math.abs(v)-3.31)/2.39))));
  const bike=-.637+.015*Math.max(0,Math.min(1,Math.abs(v-quayStart)/3.9,(marinaStop-v)/2.45,
    Math.max(v-crossS,crossN-v)/1.82));
  const at=(u:number,y:number):GradeCorner=>[marinaPoint(u,v),y];
  return {
    v,
    westWalk:[at(c-1-spanWalkWidth,w),at(c-.988,w)],
    westBike:[at(c-1,bike),at(c+1,bike)],
    eastBike:[at(remote,bike),[marinaLateral(marinaLip,v),bike] as GradeCorner],
    west:[marinaPoint(c+1.025,v),marinaPoint(a-3.975,v)],
    east:[marinaPoint(outer,v),marinaPoint(d-1.025,v)],
    centre:[marinaPoint(mid-half,v),marinaPoint(mid+half,v)],
  };
}
export {cross as marinaRow};
const rows=marinaStations.map(cross);
// End each strip at the actual bridge approach. Its original end cap is
// parallel to world X, not to Xitai Branch Road.
const w=bridgehead(-1,false,toe),e=bridgehead(1,false,toe);
const corner=(d:number):GradeCorner=>[w.sidewalk(d),-.64];
const foot=(x:number):Point=>[x,toe];
rows.push({
  v:marinaStop+6,westWalk:[corner(spanWalkWidth),corner(-.012)],
  westBike:[corner(0),[foot(w.cycleEdge),-.64]],eastBike:[[foot(e.cycleEdge),-.64],[e.sidewalk(-.012),-.64]],
  west:[foot(w.cycleEdge+.025),foot(w.driveEdge-.025)],
  east:[foot(e.driveEdge+.025),foot(e.cycleEdge-.025)],
  centre:[foot(w.motor.x+4*w.motor.scale+.025),foot(e.motor.x-4*e.motor.scale-.025)],
});
for(let i=1;i<rows.length;i++){
  const s=rows[i-1],t=rows[i],v=(s.v+t.v)/2;
  if(Math.abs(v)>3.31){
    lay('walk',s.westWalk[0],t.westWalk[0],t.westWalk[1],s.westWalk[1]);
    kerb(marinaKerbs,-.64,s.westWalk[1],t.westWalk[1],true);
  }
  if(v<crossN||v>crossS){
    if(t.v<=marinaStop)for(const k of ['westBike','eastBike'] as const)
      lay('cycle',s[k][0],t[k][0],t[k][1],s[k][1]);
  }
  // Leave the existing surface of 235166758 uppermost across the T.
  const low=(p:Point):GradeCorner=>[p,-.644];
  if(v>=crossN&&v<=crossS&&Math.abs(v)>3.31){
    lay('patch',low(s.westBike[0][0]),low(t.westBike[0][0]),low(t.west[1]),low(s.west[1]));
  }
  if((v>narrow[0]&&v<narrow[1])||(v>=crossN&&v<=crossS)){
    const start=(u:number)=>marinaPoint(marinaLane(u).b+3.92,u);
    const open=(u:number)=>marinaLane(u).remote>marinaLane(u).b+3.92;
    if(open(s.v)||open(t.v)){
      const close=(u:number)=>marinaPoint(Math.max(marinaLane(u).remote,marinaLane(u).b+3.929),u);
      lay('patch',low(start(s.v)),low(start(t.v)),low(close(t.v)),low(close(s.v)));
    }
  }
}

type Island='west'|'east'|'centre';
export const marinaHedges:{side:Island;edges:Point[][];ring:Plan}[]=[];
export function marinaStrip(key:string,solids:ShanghaiPolygon[],sections:typeof rows,side:Island) {
  const edges=sections.map(row=>row[side]);
  const ring=[...edges.map(pair=>pair[0]),...edges.map(pair=>pair[1]).reverse()];
  solids.push({id:key+'/'+side+'/'+sections[0].v,kind:'building',height:.591,points:[...ring,ring[0]]});
  return {side,edges,ring};
}
function hedge(side:Island,a:number,b=Infinity) {
  marinaHedges.push(marinaStrip(marinaRoadKey,marinaRoadSolids,rows.filter(({v})=>v>=a&&v<=b),side));
}
hedge('west',quayStart,crossN);
hedge('west',crossS);
hedge('east',quayStart,crossN);
hedge('east',crossS,narrow[0]);
hedge('east',narrow[1]);
hedge('centre',quayStart,crossN);
hedge('centre',-16.26,-14.49);
hedge('centre',8.119,10.01);
hedge('centre',crossS);

export function marinaPost(key:string,solids:ShanghaiPolygon[],side:SpanSide,v:number,i:number,lamp:boolean){
  const [q,r]=cross(v)[side<0?'west':'east'];
  const point:Point=[(q[0]+r[0])*.5,(q[1]+r[1])*.5];
  const axis=(side<0?west:east).cycle;
  const [x,z]=marinaLateral(axis,v),[u,a]=marinaLateral(axis,v+.1);
  const angle=Math.atan2(x-u,a-z);
  const ring=postRing(point,lamp?.141:.205);
  solids.push({id:key+'/post/'+side+'/'+i,kind:'building',
    height:lamp?8.71:3.17,points:[...ring,ring[0]]});
  return {point,lamp,angle,side};
}
export const marinaTreesByRoad:ReturnType<typeof marinaPost>[]=[];
for(const side of spanSides){
  const sites=side<0?[-31,24.7,35,45.3,55.6,65.9,76.2,86.5,96.8,107.1,117.4,127.7,138,148.3,158.6,168.9,179.2,189.5,199.8,210.1]
    :[-29.48,19.9,29.2,192.91,209.81];
  for(const [i,v] of sites.entries()){
    const lamp=side<0?i%4===0:i===0||i===3;
    marinaTreesByRoad.push(marinaPost(marinaRoadKey,marinaRoadSolids,side,v,i,lamp));
  }
}

export const marinaSignals={
  bearing:marinaAngle,reach:2.775,
  throughSignals:spanSides.map(side=>{
    const v=side<0?8.52:-14.92;
    const {mid}=marinaLane(v);
    const at=side<0?crossS+1.15:crossN-1.17;
    const [a,b]=cross(at)[side<0?'west':'east'];
    const outer:Point=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
    return {side,median:marinaPoint(mid,v),outer};
  }),
  turnSignal:marinaLateral(marinaLip,-2.75,.175),
  footSignals:spanSides.flatMap(side=>[crossN-1.02,crossS+.973].map(v=>{
    const {c}=marinaLane(v);
    const pt=side<0?marinaPoint(c-1.272,v):marinaLateral(marinaLip,v,.176);
    return {side,across:false,pt};
  })),
};
export const marinaPlate=marinaLateral(marinaLip,5.42,2.39);
export const marinaTower=marinaLateral(marinaLip,-3.527,.175);
for(const [i,pt] of [...marinaSignals.throughSignals.flatMap(s=>[s.median,s.outer]),
  marinaSignals.turnSignal,marinaTower,marinaPlate,...marinaSignals.footSignals.map(s=>s.pt)].entries()){
  const ring=postRing(pt,i<6?.148:.069);
  marinaRoadSolids.push({id:marinaRoadKey+'/signal/'+i,kind:'building',
    height:i<5?6.793:pt===marinaTower?9.12:3.161,points:[...ring,ring[0]]});
}
export function marinaRoadPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  registerGradedMesh(t,marinaPaving.filter(({cover})=>cover!=='patch').map(({face})=>face),5);
}
