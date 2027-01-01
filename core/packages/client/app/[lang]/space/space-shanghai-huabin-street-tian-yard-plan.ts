import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import { tianAngle, tianPoint } from './space-shanghai-huabin-street-tian-axis';
import { tianBranchEdges, tianWestEdge } from './space-shanghai-huabin-street-tian-crossing-plan';
import { zhangParkKey, zhangParkLand, zhangParkReturn } from './space-shanghai-huabin-street-zhang-park-plan';
import { portEntry, zhangOuter, zhangRows } from './space-shanghai-huabin-street-zhang-road-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Follow the actual sidewalk through its two dropped kerbs and the skew
// bridge seam. The final two points belong to the edge of the park.
const frontage:GradeCorner[]=[
  ...tianBranchEdges[1].slice(0,-1),...tianWestEdge.slice(0,-1),
  ...zhangRows.filter(row=>row.v<portEntry[0]).map(row=>zhangOuter(row,-1)),
  ...zhangParkReturn,
];
const line=frontage.map(([p])=>p);
export const tianYardSlopes:StreetGrade[]=[];
export const tianYardLip:Plan=line.map((p,i)=>{
  if(i>=line.length-2)return p;
  const distance=i===line.length-3?1.416:2.197;
  return offsetPoint(line,i,distance);
});
for(let i=1;i<line.length-1;i++){
  const a:GradeCorner=[tianYardLip[i-1],zhangParkLand];
  const b:GradeCorner=[tianYardLip[i],zhangParkLand];
  tianYardSlopes.push(...grades(a,frontage[i-1],frontage[i]));
  if(i<line.length-2)tianYardSlopes.push(...grades(a,frontage[i],b));
}
export const tianYardFlat=[
  ...tianYardLip,tianPoint(-80.513,111.226),tianPoint(-72.231,85.346),
  tianPoint(-70.857,17.566),tianPoint(-68.848,6.713),tianPoint(-60.343,1.126),
];

export const tianYardSolids:ShanghaiPolygon[]=[];
export const tianYardTrees=[
  [-49.07,6.19,2.638],[-39.794,5.369,2.313],[-32.671,10.496,3.052],
  [-25.664,9.612,2.675],[-20.753,16.66,2.326],[-22.655,25.686,2.513],
  [-20.403,33.309,1.842],[-22.075,42.471,1.823],[-24.405,54.843,2.341],
  [-21.794,62.775,2.114],[-26.61,68.155,2.556],[-22.994,71.753,2.374],
  [-30.492,76.432,2.508],[-24.573,81.735,2.165],[-22.347,92.238,1.762],
  [-22.451,112.094,1.72],[-38.186,69.941,2.835],[-47.095,65.581,2.936],
  [-45.13,71.41,3.778],[-56.751,58.087,3.111],[-54.159,35.415,2.965],
  [-59.495,44.743,3.172],[-63.291,21.573,2.718],[-52.327,23.747,2.993],
  [-55.325,81.471,3.523],[-51.341,103.487,3.115],[-51.775,114.423,2.659],
  [-65.841,117.9,3.318],[-62.591,112.729,2.963],
].map(([u,v,r],i)=>{
  const point=tianPoint(u,v);
  bankFixture(tianYardSolids,zhangParkKey+'/yard/'+i,{point,y:zhangParkLand,angle:tianAngle},
    .275,.275,4.196);
  return {point,r};
});
export function tianYardPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  // Leave the interiors at base terrain height so neither tower's
  // ground footprint can be bypassed by a raised garden plane.
  for(const face of tianYardSlopes)registerGrade(terrain,face);
}
