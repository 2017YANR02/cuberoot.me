import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, registerGradedMesh, stitchGrades, streetFooting, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { basinHead, basinStart, basinWall, basinY } from './space-shanghai-huabin-street-shore-basin-plan';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import type { BankSurface } from './space-shanghai-huabin-street-shore-north-plan';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { zhangOuter, zhangRows, zhangSouthBank } from './space-shanghai-huabin-street-zhang-road-plan';
import { zhangLength, zhangWalkRows } from './space-shanghai-huabin-street-zhang-walk-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

export const zhangBankKey='huabinZhangjiatangSouth';
export const zhangBankGround:BankSurface[]=[];
export const zhangBankEdge:StreetGrade[]=[];
export const zhangBankAngle=-.2723;
const x=-4535,z=11472.4,c=Math.cos(zhangBankAngle),s=Math.sin(zhangBankAngle);
export function zhangBankPoint(u:number,v:number):Point {
  return [x+c*u-s*v,z+s*u+c*v];
}
function local([[a,b],h]:GradeCorner):GradeCorner {
  return [[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s],h];
}
function at(u:number,v:number,h=bankLevel):GradeCorner {
  return [[u,v],h];
}
function world([u,h,v]:Vec3):Vec3 {
  return [x+c*u-s*v,h,z+s*u+c*v];
}
const curve:Plan=[[-4613.6,11483.4],[-4568.3,11476],[-4557.2,11474.2],[-4535,11472.4],
  [-4523.6,11474.2],[-4517,11480.8],[-4512.9,11493.6],[-4520,11521.6],[-4543.1,11598.4]];
export const zhangBankWall=[1,2,3,4,5,6,7].map(i=>
  [.026,.672].map((d):GradeCorner=>[offsetPoint(curve,i,d),bankLevel]));
zhangBankWall.push(basinWall[0]);
const shore=zhangBankWall.map(([,p])=>local(p));
const street=zhangRows.filter(({v})=>v>=zhangSouthBank&&v<=basinStart);
const head=basinHead.map(local);
const ramp=zhangWalkRows.filter(r=>r.t>=zhangLength);
const side=(d:number)=>ramp.map(r=>local([r.point(d),bankLevel]));
const left=side(-4),right=side(4);
const west=street.map((r,i)=>{
  if(i===0)return local([zhangOuter(r,1)[0],bankLevel]);
  const h=Math.max(0,Math.min(1,(r.v-basinStart+9)/9));
  return i===street.length-1?head[1]:local([zhangOuter(r,1)[0],basinY+(head[1][1]-basinY)*h]);
});
west.push(head[2]);
const corner=between(shore[1][0],shore[2][0],.633);
const channel=[at(...corner),at(-8.82,6.76),at(-10.21,14.13)];
const lane=[shore[1],at(-27.739,4.12),at(-26.96,12.7),at(-25.34,21.609),
  at(-23.822,29.169),at(-22.038,38.394),at(-22.643,43.34),head[3]];
const seam=street.map(r=>zhangOuter(r,1));
const approach=seam[0][0];
const extended=zhangBankWall[0][0][0],inner=zhangBankWall[0][1][0];
zhangBankWall.unshift([[[approach[0]+extended[0]-inner[0],approach[1]+extended[1]-inner[1]],bankLevel],[approach,bankLevel]]);
for(let i=1;i<street.length;i++){
  const top=(j:number):Vec3=>[seam[j][0][0],seam[j][1],seam[j][0][1]];
  const foot=(j:number):Vec3=>[seam[j][0][0],west[j][1]-.169,seam[j][0][1]];
  zhangBankEdge.push([top(i-1),top(i),foot(i)],[top(i-1),foot(i),foot(i-1)]);
}

// Divide the same sloping facets at the limestone bands. Keeping the
// interpolated Y at each cut avoids coplanar paving over the planted lawn.
type Coordinate=(p:Vec3)=>number;
type Paint=(face:Vec3[])=>void;
function fill(finish:BankSurface['finish']):Paint {
  return face=>{
    for(let i=2;i<face.length;i++){
      const a=world(face[0]),b=world(face[i-1]),c=world(face[i]);
      if(Math.abs((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))<1e-6)continue;
      zhangBankGround.push({finish,face:[a,b,c]});
    }
  };
}
function split(axis:Coordinate,stop:number,low:Paint,high:Paint):Paint {
  return points=>{
    const l:Vec3[]=[],r:Vec3[]=[];
    let a=points[points.length-1];
    for(const b of points){
      const v=axis(a)-stop,w=axis(b)-stop;
      if(v*w<0){
        const t=v/(v-w),edge:Vec3=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
        l.push(edge);r.push(edge);
      }
      if(w<=0)l.push(b);
      if(w>=0)r.push(b);
      a=b;
    }
    if(l.length>2)low(l);
    if(r.length>2)high(r);
  };
}
function bands(axis:Coordinate,cuts:number[],a:Paint,b:Paint):Paint {
  return cuts.reduceRight<Paint>((fn,n,i)=>split(axis,n,i%2?b:a,fn),cuts.length%2?b:a);
}
const grass=fill('grass'),paving=fill('paving'),stone=fill('walk');
const transverse:Coordinate=p=>p[2],along:Coordinate=p=>p[0]+.341*p[2];
const lawns=bands(([u,,v])=>v-.76*u,[21.15,25.21,30.89,32.39,38.53,40.03,46.17,47.67,53.81,55.31,61.45,62.95],grass,stone);
const court=bands(transverse,[4.146,10.583,14.86,26.412,29.115,33.659,38.784,53.22],paving,grass);
const piers=bands(transverse,[9.82,13.14,23.73,26.45,32.007,35.194,39.77,43.052],paving,grass);
const island=bands(transverse,[6.02,38.88],paving,grass);
const quay=split(along,8.27,island,split(along,11.18,stone,piers));

for(const face of grades(west[1],shore[1],shore[0],west[0]))paving(face);
for(const face of stitchGrades(west.slice(1),lane))lawns(face);
for(const face of stitchGrades(lane,[...channel,...left]))court(face);
for(const face of grades(channel[2],left[0],right[0]))paving(face);
for(const face of stitchGrades([...channel,...right],shore.slice(2)))quay(face);

// The trunks line up across the diagonal lawns. Columns already used
// by the older waterfront grove remain empty. The staked bases share
// the longitudinal slope of the adjacent paving.
export const zhangBankSolids:ShanghaiPolygon[]=[];
const treeRows=[
  [7,8],[5,6,7,8,9],[4,5,6,7,8],[3,4,5,8,9],[5,6,7,8,9],[2,3,4,6,7],
];
export const zhangBankTrees=treeRows.flatMap((cols,i)=>cols.map(j=>{
  const u=-61.85+4.27*j,v=28.006+7.64*i+.76*u;
  const point=zhangBankPoint(u,v);
  const angle=zhangBankAngle+Math.atan(.76);
  const y=streetFooting(zhangBankGround,point);
  return bankFixture(zhangBankSolids,zhangBankKey+'/tree/'+i+'/'+j,{point,angle,y},.598,.598,4.213);
}));

export function zhangBankPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>) {
  registerGradedMesh(terrain,zhangBankGround.map(({face})=>face),4);
  const path=zhangBankWall.map(([,b])=>b[0]);
  terrain.addLowRails([{path,top:bankLevel+1.323,bottom:bankLevel-.247,width:.178}]);
}
