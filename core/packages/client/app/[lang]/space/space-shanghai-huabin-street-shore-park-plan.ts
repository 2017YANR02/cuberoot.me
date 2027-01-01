import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueWalk, parkRoadCuts } from './space-shanghai-huabin-street-avenue-axis';
import { avenueSections, postRing } from './space-shanghai-huabin-street-avenue-road-plan';
import {
  grades, levelJoint, registerGradedMesh, stitchGrades, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { gardenStart, parkNorthZ, shoreBack, shoreCuts, shoreGrade } from './space-shanghai-huabin-street-shore-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const parkKey='huabinLongtengPark';
// Align to the north turn of S1 in tiles 439019/214374 and 439019/214375.
// u points to the Huangpu, v towards the red playground beyond the track.
export const parkBearing=-Math.atan2(21,103),parkDatum=-.435;
export const parkFace=localFace(-4597.25994,12267.64001,parkBearing);
export const parkPoint=(u:number,v:number)=>planPoint(parkFace,u,v);
const s=Math.sin(parkBearing),c=Math.cos(parkBearing);
export function parkLocal([x,z]:Point):Point {
  const u=x+4597.25994,v=z-12267.64001;
  return [u*c+v*s,v*c-u*s];
}
const parkWest=(z:number)=>avenueWalk(1,z);
export const parkNorth=parkLocal(shoreBack(parkNorthZ))[1];
function rimAt(v:number,edge:(z:number)=>Point) {
  let z=parkPoint(0,v)[1];
  for(let i=0;i<6;i++)z+=(v-parkLocal(edge(z))[1])*c;
  return edge(z);
}
export const parkWestZ=parkRoadCuts[0];
const westEdge=(v:number)=>rimAt(v,parkWest);
const eastEdge=(v:number)=>rimAt(v,shoreBack);
const outer=(v:number)=>5.856+2.835*Math.max(0,Math.min(1,(30.55-v)/13.23));
const inner=-13.872;
export function parkHeight(u:number,v:number) {
  if(u<inner){
    const m=parkLocal(westEdge(v))[0];
    return -.555+(u-m)/(inner-m)*(parkDatum+.555);
  }
  const end=outer(v);
  if(u>end){
    const m=parkLocal(eastEdge(v))[0];
    return parkDatum+(u-end)/(m-end)*(-.353-parkDatum);
  }
  return parkDatum;
}
export const parkSolids:ShanghaiPolygon[]=[];
function block(id:string,points:Plan,height:number) {
  parkSolids.push({id:parkKey+'/'+id,kind:'building',points:[...points,points[0]],height});
}
type Parcel={finish:'grass'|'walk'|'stone';face:StreetGrade};
export const parkGround:Parcel[]=[];
const sections=[parkNorth,-6.05,-2.54,6.17,10.39,14.23,17.32,20.5,23.22,30.55,37.64,49.1,54.17,58.66,63.15,70.38,76.41];
const cols=[-29.451,-26.54,-23.92,-20.151,-16.13,inner,0];
const at=(i:number,v:number):GradeCorner=>{
  const u=i+1===cols.length?outer(v):cols[i];
  return [parkPoint(u,v),parkHeight(u,v)];
};
const [a]=parkWest(gardenStart),[b]=shoreBack(gardenStart);
const toes=cols.map((_,i):GradeCorner=>{
  const u=i+1===cols.length?outer(80):cols[i];
  const p=parkPoint(u,(gardenStart-parkPoint(u,0)[1])/c);
  return [p,-.555+.202*(p[0]-a)/(b-a)];
});
const rows=[...sections.map(v=>cols.map((_,i)=>at(i,v))),toes];
const curb=sections.map((v):GradeCorner=>{
  const u=parkLocal(westEdge(v))[0]+.115;
  return [parkPoint(u,v),parkHeight(u,v)];
});
curb.push([[a+.115,gardenStart],-.555+.202*.115/(b-a)]);
export const parkHead:GradeCorner[]=[[parkWest(parkWestZ),-.555],curb[0],...rows[0],[shoreBack(parkNorthZ),-.353]];
function paving(i:number,v:number):Parcel['finish'] {
  if(v< -6.05)return 'stone';
  if(i===1)return 'walk';
  if(i===4)return 'stone';
  if(i<5&&((v>6.17&&v<10.39)||(v>54.17&&v<58.66)))return 'walk';
  return 'grass';
}
for(let i=1;i<rows.length;i++){
  const v=(sections[i-1]+(sections[i]??79.1))/2;
  const a=rows[i-1],b=rows[i];
  for(const face of grades(curb[i-1],curb[i],b[0],a[0]))parkGround.push({finish:paving(0,v),face});
  for(let j=0;j+1<cols.length;j++){
    const finish=paving(j,v);
    for(const face of grades(a[j],b[j],b[j+1],a[j+1]))parkGround.push({finish,face});
  }
}
const west:GradeCorner[]=avenueSections(parkWestZ,gardenStart).map(z=>[parkWest(z),-.555]);
const east:GradeCorner[]=shoreCuts.filter(z=>z>=parkNorthZ&&z<=gardenStart).map(z=>[shoreBack(z),shoreGrade(z)]);
for(const face of stitchGrades(west,curb))parkGround.push({finish:'stone',face});
for(const face of stitchGrades(east,rows.map(r=>r[r.length-1])))parkGround.push({finish:'stone',face});

export const parkTrees:Plan=[
  [-28.04,-2.82],[-27.43,3.08],[-27.92,15.24],[-27.63,24.27],[-27.57,31.77],
  [-27.88,40.56],[-27.43,48.66],[-27.94,63.15],[-27.7,71.38],
  [-19.4,-2.7],[-19.71,2.31],[-21.81,14.34],[-19.1,20.2],[-22.13,27.7],[-21.04,34.22],
  [-19.08,40.82],[-22.31,46.56],[-18.94,51.71],[-22.01,62.14],[-19.73,67.46],[-21.86,74.64],
];
for(const [i,[u,v]] of parkTrees.entries())block('tree/'+i,postRing(parkPoint(u,v),.224),3.54);
const joint=levelJoint(west.map(([p])=>p));
const eastJoint=levelJoint(east.map(([p])=>p));
export function parkPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  registerGradedMesh(t,parkGround.map(({face})=>face),4);
  t.addPaving(joint,()=>-.555);
  t.addPaving(eastJoint,()=>-.353);
}
