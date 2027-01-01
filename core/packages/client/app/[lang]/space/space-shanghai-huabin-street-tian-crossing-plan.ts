import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, kerb, registerGrade, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { marinaCuts } from './space-shanghai-huabin-street-marina-axis';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import { spanSides, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import {
  tianAngle, tianAsphalt, tianAxes, tianBranch, tianBridge, tianCross, tianDrops, tianFrontNorth, tianLanding, tianLocal,
  tianMouthY, tianNorth, tianPitch, tianPoint, tianSide, tianWalkY, tianWest,
} from './space-shanghai-huabin-street-tian-axis';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const tianCrossingKey='huabinTianyaoqiaoCrossing';
export const tianSolids:ShanghaiPolygon[]=[];
export const tianSidewalk:StreetGrade[]=[],tianKerbs:StreetGrade[]=[],tianFill:StreetGrade[]=[];
export const tianWestEdge:GradeCorner[]=[],tianEastEdge:GradeCorner[]=[],tianOldEdge:GradeCorner[]=[];
const turn=[-14.794,10.976],corner=-20.837;
const [west,east]=tianAxes;
const floor=(p:Point):GradeCorner=>[p,-.646];
const mouth=(s:SpanSide,u:number,d=0):GradeCorner=>[tianSide(s,u,d),tianMouthY(u)];
const edge=(i:number,v:number,d=0):GradeCorner=>[tianAxes[i].edge(v,d),tianWalkY(v)];
type Walk=[GradeCorner,GradeCorner];
function sidewalk(rows:Walk[],reverse:boolean) {
  for(let i=1;i<rows.length;i++){
    const [a,b]=rows[i-1],[c,d]=rows[i];
    tianSidewalk.push(...grades(a,b,d,c));
    kerb(tianKerbs,-.64,a,c,reverse);
  }
}
function sections(start:number,end:number,values:number[]){
  return marinaCuts([start,end,...values.filter(v=>v>start+.002&&v<end-.002)]);
}
const roadway=tianAxes.flatMap(({car,bike})=>[...car.line,...bike.line].map(p=>p[1]));
const ramps=[tianLanding,tianFrontNorth,...tianCross.flatMap(tianDrops)];
// Finish each oblique lane at the exact pair of mitered endpoints
// of the bridge approach, not at an approximate transverse station.
for(const [j,{side,tip}] of tianAxes.entries()){
  const width=(v:number):Walk=>[edge(j,v),edge(j,v,tianPitch)];
  const start=j?tianNorth:turn[1],end=j?69.63:84.32;
  const rows=sections(start,end,[...roadway,...ramps]).map(width);
  rows.push([[tip[1-j],-.555],[tip[j],-.555]]);
  sidewalk(rows,side<0);
  (j?tianEastEdge:tianWestEdge).push(...rows.map(row=>row[1]));
  if(!j){
    const north=sections(tianNorth,turn[0],[...roadway,...ramps]).map(width);
    sidewalk(north,true);
    tianOldEdge.push(...north.map(row=>row[1]).filter(([pt])=>tianLocal(pt)[1]>=tianFrontNorth-.001));
  }
}

// Tangential returns leave the west crosswalk level and clear.
const corners:Walk[][]=[];
for(const [i,side] of spanSides.entries()){
  const rows=sections(tianWest,corner,tianDrops(tianBranch)).map((u):Walk=>[mouth(side,u),mouth(side,u,tianPitch)]);
  const arc=(t:number,d:number):GradeCorner=>{
    const a=tianSide(side,corner,d),b=west.edge(turn[i],d);
    const [u]=tianLocal(b),p=tianSide(side,u,d);
    return [between(between(a,p,t),between(p,b,t),t),-.555];
  };
  for(let j=1;j<=9;j++)rows.push([arc(j/9,0),arc(j/9,tianPitch)]);
  corners.push(rows);
  sidewalk(rows,side>0);
}
export const tianBranchEdges=corners.map(list=>list.map(pair=>pair[1]));
for(const list of corners){
  const start=list.length-10;
  // The old branch has square ends at the cycleway. Fill only the
  // rounded wedge between the curb, branch edge and cycleway.
  const tip=west.edge(0);
  for(let j=start+1;j<list.length;j++){
    const a=list[j-1][0][0],b=list[j][0][0];
    tianFill.push(...grades(floor(tip),floor(a),floor(b)));
  }
}

// Planter widths vary with the measured separation of the cycleways.
// The inside strips end at the pair of red and white pedestrian refuges.
const band=(v:number,j:number,lap=0)=>{
  if(j===1){
    const a=west.car.at(v),b=east.car.at(v);
    const x=a.x+4*a.scale,w=b.x-4*b.scale,u=(x+w)/2;
    const h=Math.max(.194,(w-x)/2-.017+lap);
    return [tianPoint(u-h,v),tianPoint(u+h,v)];
  }
  const {side,car,bike}=tianAxes[j/2];
  const a=car.at(v),b=bike.at(v);
  const inner=b.x-side*(b.scale+.019-lap);
  const outer=inner-side*Math.max(.339,side*(inner-a.x)-4*a.scale-.017+lap);
  return side<0?[tianPoint(inner,v),tianPoint(outer,v)]:[tianPoint(outer,v),tianPoint(inner,v)];
};
const bedStops=[-25.086,21.071];
const last=[84.47,78.585,73.89];
export const tianBeds:Plan[]=[];
export const tianBedRows:Point[][][]=[];
for(let j=0;j<3;j++){
  const full=[...roadway,...bedStops];
  // Tuck each recessed asphalt patch under both road edges to close
  // the 17 mm reveal left beside the raised planters.
  const empty=sections(bedStops[0],bedStops[1],full).map(v=>band(v,j,.046));
  for(let i=1;i<empty.length;i++){
    const [a,b]=empty[i-1],[c,d]=empty[i];
    tianFill.push(...grades(floor(a),floor(c),floor(d),floor(b)));
  }
  for(const north of [true,false]){
    const a=north?tianNorth:bedStops[1],b=north?bedStops[0]:last[j];
    const rows=sections(a,b,full).map(v=>band(v,j));
    if(!north)rows.push(tianBridge.beds[j].map(o=>o.point));
    tianBedRows.push(rows);
    tianBeds.push([...rows.map(p=>p[0]),...rows.map(p=>p[1]).reverse()]);
  }
}

const solid=(point:Point,id:string,w=.113,h=3.053,d=w)=>{
  bankFixture(tianSolids,tianCrossingKey+'/'+id,{point,angle:tianAngle,y:-.555},w,d,h);
  return point;
};
export const tianStrip=(j:number,v:number)=>{
  const [a,b]=band(v,j);
  return between(a,b,.5);
};
const throughSignals=spanSides.map((side,i)=>({
  side,median:solid(tianStrip(1,tianCross[1-i]+side*3.542),'median/'+i,.138,5.628),
  outer:solid(tianStrip(i*2,i?bedStops[0]-.82:bedStops[1]+.819),'outer/'+i,.141,5.628),
}));
const footSignals=spanSides.flatMap((side,i)=>[
  {side,across:false,pt:solid(tianAxes[i].edge(tianCross[0]-3.294,.266),'footNorth/'+i)},
  {side,across:false,pt:solid(tianAxes[i].edge(tianCross[1]+3.297,.268),'footSouth/'+i)},
  {side,across:true,pt:solid(tianSide(side,tianBranch-3.546,.238),'footWest/'+i)},
]);
export const tianLights={throughSignals,footSignals,bearing:tianAngle,reach:1.313,
  turnSignal:solid(east.edge(8.702,.192),'side',.155,5.62)};
export const tianStreetName=solid(tianStrip(2,23.48),'plate');
export const tianBollards:Point[]=[];
for(const [i,v] of tianCross.entries()){
  const d=i?-1:1;
  for(const [j,a] of [2.776,4.064].entries()){
    for(const u of j?[.521,-.525]:[-.813,.826]){
      const point=tianStrip(1,v+d*a),x=tianLocal(point)[0]+u;
      tianBollards.push(solid(tianPoint(x,v+d*a),'bollard/'+tianBollards.length,.063,.813));
    }
  }
}
export const tianHydrant=solid(west.edge(-30.961,.246),'hydrant',.137,1.063);
export const tianLamps=[tianStrip(0,53.35),tianStrip(2,46.173)].map((p,i)=>solid(p,'lamp/'+i,.128,9.313));
export const tianGuide=solid(west.edge(-67.251,.399),'guide',.157,7.834);
export const tianNorthLights=[-91.823,-61.415,-34.491,-118.613,-147.893,-178.619,-207.315,-236.361,-263.674].map((v,i)=>
  solid(west.edge(v,.239),'light/'+i,.128,9.313));
const trees=[27.21,35.67,44.081,61.65,70.27,78.496,-29.764,-38.94,-48.423,-56.73,-62.17,-80.153,-88.664,-97.271,
  ...Array.from({length:20},(_,i)=>-103.472-i*9.472)];
export const tianPlanting=trees.map((v,i)=>solid(tianStrip(0,v),'tree/'+i,.257,3.846));
export function tianCrossingPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const face of tianSidewalk)registerGrade(t,face);
  for(const face of tianFill)t.addPaving(face.map(([x,,z]):Point=>[x,z]),tianAsphalt);
  for(const ring of tianBeds)t.addPaving(ring,()=>-.53);
}
