import type { Point } from './space-shanghai-block';
import { grades, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { marinaAngle, marinaCuts, marinaLocal, marinaPoint } from './space-shanghai-huabin-street-marina-axis';
import { basinLip, basinStart, basinVerge } from './space-shanghai-huabin-street-shore-basin-plan';
import { bankX } from './space-shanghai-huabin-street-shore-reach-axis';
import { spanSides, spanWalkWidth, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { zhangAxes, zhangEastY, zhangNorthToe, zhangRoadCuts } from './space-shanghai-huabin-street-zhang-axis';
import { southStreet, zhangSouthToe } from './space-shanghai-huabin-street-zhang-south-plan';
import { zhangDeck, zhangPier, type ZhangRail, type ZhangTerrain } from './space-shanghai-huabin-street-zhang-support';

export const zhangRoadKey='huabinZhangjiatangRoad';
export const portEntry=[-413.2,-397.6] as const;
export const zhangSouthBank=-278.302;
export const portSouthCut=basinStart;
export const zhangSkew=.366;
// Shore-parallel cuts through the four independent road profiles.
// Keep the two bents beside the 40 m span on land, clear of the inlet.
export const zhangPiers=[-329.2,-302.55,-266.35,-239.75].flatMap(station=>
  zhangAxes.flatMap(({car,bike})=>[car,bike].map(road=>{
    let v=station;
    for(let j=0;j<9;j++)v=station-zhangSkew*road.section(v).x;
    const {x,y}=road.section(v);
    return {point:marinaPoint(x,v),y,width:road===bike?1.529:2.244,angle:marinaAngle-Math.atan(zhangSkew)};
  })));
const [west,east]=zhangAxes;
const [lip,verge]=[basinLip,basinVerge].map(line=>bankX(line,basinStart));
const streetJoint=-211.97;
const mix=(from:number,to:number,f:number)=>from+(to-from)*f;
export function zhangRoadRow(v:number) {
  const intoBasin=Math.max(0,Math.min(1,1+(v-basinStart)/9));
  const intoStreet=Math.max(0,Math.min(1,(v-streetJoint)/(zhangSouthToe-streetJoint)));
  const wr=west.rim.at(v),er=east.rim.at(v);
  const mouth=(point:Point)=>marinaLocal(point)[0];
  const height=west.bike.section(v).y+.085;
  const w=mix(wr.u,mouth(southStreet.westWalk[1][0])-.012,intoStreet);
  const width=spanWalkWidth*mix(west.bike.section(v).scale,1,intoStreet);
  // Taper into the already mapped curb at the park wall, which runs
  // parallel to the cycle track in XZ rather than in this oblique cut.
  const pad=east.bike.section(v).scale;
  const x=er.u+intoBasin*(lip-east.rim.at(basinStart).u);
  const y=zhangEastY(v);
  const eastEdge=v>basinStart?bankX(basinVerge,v):x+mix(spanWalkWidth*pad+.012,verge-lip,intoBasin);
  const corner=(u:number,h:number):GradeCorner=>[marinaPoint(u,v),h];
  const walk=[
    [corner(w-width,height),corner(w+.012,height)],
    [corner(x,y),corner(eastEdge,y)],
  ];
  const a=west.inner.at(v),b=east.inner.at(v),mid=(a.u+b.u)/2;
  const median=(i:number)=>mix(mid+(i?1:-1)*Math.max(.182,(b.u-a.u)/2-.017),mouth(southStreet.centre[i]),intoStreet);
  const edge=(u:number,h:number)=>({u,y:h,point:marinaPoint(u,v)});
  const car=spanSides.map((side,i)=>{
    const road=zhangAxes[i],rim=road.outer.at(v),bike=road.inset.at(v);
    const tie=i?southStreet.east:southStreet.west;
    // A narrow section at the north approach has overlapping road and
    // cycle polygons. Keep the full cycle track clear of the road curb.
    const outer=mix(bike.u-side*.014,mouth(tie[i]),intoStreet);
    const inner=mix(bike.u-side*Math.max(.352,(bike.u-rim.u)*side-.017),mouth(tie[1-i]),intoStreet);
    return {cycle:edge(outer,bike.y),road:edge(inner,rim.y)};
  });
  const beds=[
    [car[0].cycle,car[0].road],
    [edge(median(0),a.y),edge(median(1),b.y)],
    [car[1].road,car[1].cycle],
  ];
  return {v,walk,beds};
}
export const railStart=[-402.9,portEntry[1]],railEnd=[-214.1,basinStart];
export const zhangStations=marinaCuts([zhangNorthToe,zhangSouthToe,streetJoint,...portEntry,...railStart,...railEnd,basinStart-9,zhangSouthBank,
  -399,-391.7,-376.84,-367.92,-315.5,-305.34,-299.3,-292.43,-281.16,-271.52,-259.8,
  ...zhangRoadCuts.filter(v=>v>zhangNorthToe&&v<zhangSouthToe)]);
export const zhangRows=zhangStations.map(zhangRoadRow);
export type ZhangRow=ReturnType<typeof zhangRoadRow>;
export const zhangWalkways:StreetGrade[]=[];
const solids:ZhangRail[]=[];
for(const {point,angle,width,y} of zhangPiers)zhangPier(solids,point,angle,width,1.113,y-.578);
export function zhangOuter(row:ZhangRow,side:SpanSide){
  return side<0?row.walk[0][0]:row.walk[1][1];
}
const barrier=(a:GradeCorner,b:GradeCorner,width:number,h:number)=>{
  const high=Math.max(a[1],b[1]),low=Math.min(a[1],b[1]);
  // Keep the surveyed hedge and handrail as deck objects. A land
  // polygon here would turn the whole river underneath into a wall.
  const top=Math.max(high+h,high>1.04?2.261:-Infinity);
  solids.push({path:[a[0],b[0]],width,top,bottom:low-.096});
};
for(let i=1;i<zhangRows.length;i++){
  const a=zhangRows[i-1],b=zhangRows[i];
  for(const [j,side] of spanSides.entries()){
    if(side>0&&a.v>=basinStart)continue;
    zhangWalkways.push(...grades(a.walk[j][0],b.walk[j][0],b.walk[j][1],a.walk[j][1]));
    if(a.v>=railStart[j]&&b.v<=railEnd[j])barrier(zhangOuter(a,side),zhangOuter(b,side),.098,1.18);
  }
  for(let k=0;k<3;k++)for(let j=0;j<2;j++){
    const p=a.beds[k][j],q=b.beds[k][j];
    barrier([p.point,p.y],[q.point,q.y],.09,.579);
  }
}
export function zhangRoadPaving(terrain:ZhangTerrain){
  zhangDeck(terrain,zhangWalkways,1.61,4);
  terrain.addLowRails(solids);
}
