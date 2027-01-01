import { between } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { marinaCuts, marinaLanes, marinaLip } from './space-shanghai-huabin-street-marina-axis';
import { marinaPost, marinaRow, marinaStrip } from './space-shanghai-huabin-street-marina-road-plan';
import { basinDrive } from './space-shanghai-huabin-street-shore-basin-plan';
import { quayStart } from './space-shanghai-huabin-street-shore-quay-plan';
import { spanSides } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const zhangSouthKey='huabinLongtengMarinaRoad';
export const zhangSouthSolids:ShanghaiPolygon[]=[];
export const zhangSouthToe=-206.8;
const axes=marinaLanes.flatMap(({car,cycle})=>[car,cycle]);
const [north,south]=basinDrive;
const platform=[-80.53,-54.385];
const joint=zhangSouthToe+3.19;
const rounding=[0,.043,.174,.356,.581];
export const zhangSouthCuts=marinaCuts([
  zhangSouthToe,joint,quayStart-3.9,quayStart,...platform,...rounding.flatMap(d=>[north-d,south+d]),
  ...[...axes,marinaLip].flatMap(axis=>axis.map(p=>p[1])).filter(v=>v>zhangSouthToe&&v<quayStart),
]);
const rows=zhangSouthCuts.map(marinaRow);
// Return both coloured cycle surfaces to the original road elevation
// before its bridge lift. Keep a 3 mm reveal over the flat paving.
for(const row of rows)if(row.v<joint){
  for(const p of [...row.westBike,...row.eastBike]){
    p[1]-=(p[1]+.637)*(joint-row.v)/(joint-zhangSouthToe);
  }
}
export const southStreet=rows[0];
function endBed(a:number,b:number) {
  const sections=rows.filter(({v})=>v>=a&&v<=b).map(row=>{
    const f=Math.max(0,1-Math.min(Math.abs(row.v-north),Math.abs(row.v-south))/.581);
    if(f===0)return row;
    const [l,r]=row.east;
    const t=.416*(1-Math.sqrt(1-f*f));
    return {...row,east:[between(l,r,t),between(r,l,t)]};
  });
  return marinaStrip(zhangSouthKey,zhangSouthSolids,sections,'east');
}
export const zhangSouthBeds=[
  marinaStrip(zhangSouthKey,zhangSouthSolids,rows,'west'),
  marinaStrip(zhangSouthKey,zhangSouthSolids,rows,'centre'),
  endBed(zhangSouthToe,north),endBed(south,platform[0]),endBed(platform[1],quayStart),
];
export const southStreetPoles:ReturnType<typeof marinaPost>[]=[];
for(const side of spanSides){
  const stations=side<0?[-193.53,-175.6,-166.48,-157.36,-148.24,-139.12,-130,-120.88,-111.76,
    -102.64,-93.52,-84.4,-75.28,-66.16,-57.04,-47.92]:[-201.58,-192.91,-183.26,-173.44,-163.81,-154.12,
    -125.12,-115.33,-105.63,-95.93,-86.24,-64.96,-47.44];
  for(const [i,v] of stations.entries()){
    const lamp=side<0?i===0||i%4===1:i===1||i===5||i===7||i===11;
    southStreetPoles.push(marinaPost(zhangSouthKey,zhangSouthSolids,side,v,i,lamp));
  }
}

export const southStreetGround:{cover:'walk'|'cycle';face:StreetGrade}[]=[];
export const southStreetEdges:StreetGrade[]=[];
for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  for(const part of ['westWalk','westBike','eastBike'] as const){
    for(const face of grades(a[part][0],b[part][0],b[part][1],a[part][1])){
      southStreetGround.push({cover:part==='westWalk'?'walk':'cycle',face});
    }
  }
  kerb(southStreetEdges,-.64,a.westWalk[1],b.westWalk[1],true);
  const mid=(a.v+b.v)/2;
  if(mid>=north-.581&&mid<=south+.581){
    const inside=(s:typeof a):GradeCorner=>[s.east[0],-.637];
    for(const face of grades(inside(a),inside(b),b.eastBike[0],a.eastBike[0])){
      southStreetGround.push({cover:'cycle',face});
    }
  }
  if(mid>platform[0]&&mid<platform[1]){
    const corner=(s:typeof a,j:number):GradeCorner=>[s.east[j],-.555];
    for(const face of grades(corner(a,0),corner(b,0),corner(b,1),corner(a,1))){
      southStreetGround.push({cover:'walk',face});
    }
    for(const side of [0,1])kerb(southStreetEdges,-.673,corner(a,side),corner(b,side),side===1);
  }
}
export function zhangSouthPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  registerGradedMesh(t,southStreetGround.map(({face})=>face),5);
}
