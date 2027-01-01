import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { yingtaiGrass } from './space-shanghai-huabin-homes-yt-court-plan';
import { longruiMap } from './space-shanghai-huabin-neighbors-plan';
import { avenueWalk } from './space-shanghai-huabin-street-avenue-axis';
import { postRing } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, levelJoint, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  atDepth, riverShopWalk, ruiCorners, ruiFront, ruiLocal, ruiPoint, ruiStations, yingtaiApronDepth, yingtaiApronEnd,
} from './space-shanghai-huabin-street-junction-plan';
import { shopPaving } from './space-shanghai-huabin-street-longrui-forecourt-plan';
import { arcadeRectangle } from './space-shanghai-huabin-street-longrui-north-plan';
import { spanWalkWidth } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const apronsKey='huabinLongruiAprons';
export const southCourt:StreetGrade[]=[],courtBack:StreetGrade[]=[],longtengCourt:StreetGrade[]=[];
const estate=-.73;
export const shopLane=-.555;
const front=(p:Point):GradeCorner=>[p,shopPaving];
const lane=(p:Point):GradeCorner=>[p,shopLane];
const rim=(u:number)=>front(ruiFront(1,u,spanWalkWidth));
const [mouth,left,back,bottom,recess,tip]=yingtaiGrass.slice(3,9);
const inner=ruiLocal(back)[0];
const atDoor=(u:number)=>front(ruiPoint(u,yingtaiApronDepth));
const rows=[yingtaiApronEnd,...ruiStations.filter(u=>u>yingtaiApronEnd&&u<inner),inner];
for(let i=1;i<rows.length;i++) {
  const u=rows[i-1],v=rows[i];
  southCourt.push(...grades(rim(u),rim(v),atDoor(v),atDoor(u)));
}
courtBack.push(...grades(front(mouth),atDoor(inner),[back,estate],[left,estate]));

// Each side of the corner has its own pavement height. Fan the paving
// around one internal point and meet the public walk at each fillet row.
const outside=(v:number,d=spanWalkWidth)=>{
  const z=atDepth(v,z=>avenueWalk(-1,z,d));
  return avenueWalk(-1,z,d);
};
const outsideBend=ruiCorners.south;
const depthOf=([p]:GradeCorner)=>ruiLocal(p)[1];
const start=riverShopWalk.findIndex(row=>depthOf(row)>18);
const line=riverShopWalk.slice(start);
const depth=depthOf(line[0]);
const fan:GradeCorner[]=[
  ...ruiStations.filter(u=>u>=inner).map(rim),...outsideBend.slice(1).map(row=>row[2]),
  ...riverShopWalk.slice(1,start+1),
];
const bendFoot=lane(ruiPoint(214.85,depth));
southCourt.push(...grades(atDoor(inner),rim(inner),...fan,bendFoot));
// Allow both the service lane and the public walk to keep their measured
// levels. The connecting strip is mostly under the separate storefronts.
const lip=lane(ruiPoint(221.681,89)),toe=lane(ruiPoint(223.115,95));
const verge:GradeCorner[]=[bendFoot,lane(ruiPoint(214.85,32.5)),lane(ruiPoint(214.85,82.19)),lip,toe];
// Reuse every section of the sidewalk, even where its cross-streets
// split a straight edge. Avoid T-junctions in the two exported meshes.
for(let i=0,j=0;i+1<line.length||j+1<verge.length;){
  const onRoad=j+1===verge.length||(i+1<line.length&&depthOf(line[i+1])<depthOf(verge[j+1]));
  longtengCourt.push(...grades(line[i],verge[j],onRoad?line[++i]:verge[++j]));
}
courtBack.push(...grades(atDoor(inner),verge[0],verge[1],[back,estate]),
  ...grades([back,estate],verge[1],verge[2],[bottom,estate]),
  ...grades(verge[2],lip,[recess,estate],[bottom,estate]),
  ...grades([recess,estate],lip,toe,[tip,estate]));
export const courtSouthEdge:GradeCorner[]=[[tip,estate],toe,line[line.length-1]];

const shopJoint=levelJoint(riverShopWalk.map(([p])=>p));
const apronJoint=levelJoint(ruiStations.map(u=>rim(u)[0]));

export const apronSolids:ShanghaiPolygon[]=[];
const solid=(name:string,points:Plan,height:number)=>{
  apronSolids.push({id:apronsKey+'/'+name,kind:'building',height,points:[...points,points[0]]});
};
export const marketTrees=[141.293,151.026,161.734,171.415,181.17,194.217,204.807].map(u=>ruiFront(1,u,3.117));
export const marketLights=[158.645,201.718].map(u=>ruiFront(1,u,3.115));
export const marketPlate=ruiFront(1,212.767,2.941);
export const lanePosts=[42.136,43.865,45.594,47.323,49.052,50.781,52.51,
  68.812,70.541,72.27,73.999,75.728].map(v=>outside(v,spanWalkWidth+.403));
export const laneHydrant=outside(74.861,.278);
export const laneBedWidth=1.982;
export const laneBeds=[30.18,38.228,55.912,65.525].map(v=>{
  // Allow for the turn of the road over the length of the planter
  // and keep the full walking width clear of its two outer corners.
  const left=ruiLocal(outside(v))[0]-.453;
  const points=arcadeRectangle(left-laneBedWidth,left,v-1.263,v+1.263);
  return {points,centre:ruiPoint(left-laneBedWidth/2,v)};
});
export const gateHedge=longruiMap([[136.847,10.284],[139.357,10.301],[139.472,21.125],[136.566,21.064]]);
for(const [i,pt] of marketTrees.entries())solid('tree/'+i,postRing(pt,.153),3.35);
for(const [i,pt] of marketLights.entries())solid('lamp/'+i,postRing(pt,.112),8.839);
for(const [i,pt] of lanePosts.entries())solid('bollard/'+i,postRing(pt,.059),.515);
for(const [i,b] of laneBeds.entries())solid('bed/'+i,b.points,.729);
solid('hydrant',postRing(laneHydrant,.143),1.02);
solid('plate',postRing(marketPlate,.061),2.893);
solid('hedge',gateHedge,.953);

export function apronPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  for(const triangles of [southCourt,courtBack,longtengCourt])
    for(const tri of triangles)registerGrade(t,tri);
  t.addPaving(shopJoint,()=>shopLane);
  t.addPaving(apronJoint,()=>shopPaving);
}
