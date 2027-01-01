import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, registerGradedMesh, stitchGrades, streetFooting, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { bankFixture, type BankObject } from './space-shanghai-huabin-street-shore-garden-plan';
import { basinTrack, basinWidth } from './space-shanghai-huabin-street-shore-basin-plan';
import type { BankSurface } from './space-shanghai-huabin-street-shore-north-plan';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { portEntry, zhangOuter, zhangRows } from './space-shanghai-huabin-street-zhang-road-plan';
import { zhangWalkRows } from './space-shanghai-huabin-street-zhang-walk-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

export const zhangNorthKey='huabinZhangjiatangNorth';
export const zhangNorthGround:BankSurface[]=[];
export const zhangNorthSolids:ShanghaiPolygon[]=[];
export const zhangNorthEdge:StreetGrade[]=[];
const start=zhangWalkRows[0];
const [x,z]=start.point(0),c=Math.cos(start.angle),s=Math.sin(start.angle);
export function zhangNorthPoint(u:number,v:number):Point {
  return [x+c*u-s*v,z+s*u+c*v];
}
function local([a,b]:Point):Point {
  return [(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s];
}
const ground=-.555;
const at=(u:number,v:number,h=bankLevel):GradeCorner=>[[u,v],h];
const site=([point,h]:GradeCorner):GradeCorner=>[zhangNorthPoint(...point),h];
const world=([u,h,v]:Vec3):Vec3=>[x+c*u-s*v,h,z+s*u+c*v];
function quilt(finish:BankSurface['finish'],a:GradeCorner[],b:GradeCorner[]) {
  for(const [p,q,r] of stitchGrades(a,b))zhangNorthGround.push({finish,face:[world(p),world(q),world(r)]});
}
function patch(finish:BankSurface['finish'],...points:GradeCorner[]){
  for(const face of grades(...points.map(site)))zhangNorthGround.push({finish,face});
}

// The north bank of 152975378 turns into the Huangpu shoreline at
// 64378279. The inner cap and the exposed face use the same miter.
const bank:Plan=[[-4389.2,11309.7],[-4449.6,11374.1],[-4472.5,11395],[-4516,11441.5],
  [-4527.1,11445.1],[-4543.6,11446.6],[-4554.9,11446.6],[-4591.9,11451.4]];
export const zhangNorthWall=[1,2,3,4,5,6].map(i=>[.026,.672].map((d):GradeCorner=>
  [offsetPoint(bank,i,d),bankLevel]));
const shore=zhangNorthWall.map(([,p]):GradeCorner=>[local(p[0]),bankLevel]);
const road=zhangRows.filter(r=>r.v<=-312);
const west=road.map(r=>at(...local(zhangOuter(r,1)[0]),ground));
const head=road.findIndex(r=>r.v===portEntry[0]),foot=road.findIndex(r=>r.v===portEntry[1]);
if(head<1||foot<=head)throw new Error('North park access must coincide with both sidewalk joints');
const mouth=[west[head][0][1],west[foot][0][1]];
const entry=[[-1.456,shore[0][0][1]],[-.116,mouth[0]],[0,mouth[1]],[0,0]];
const approach=zhangWalkRows.filter(r=>r.t<=0);
function side(d:number){
  return [...entry.slice(0,-1).map(([u,v])=>at(u+d*start.scale,v)),
    ...approach.map((r):GradeCorner=>[local(r.point(d)),bankLevel])];
}
const left=side(-4),right=side(4);
const divider=side(8*(basinTrack/basinWidth-.5));
quilt('run',left.slice(0,4),divider.slice(0,4));
quilt('paving',divider.slice(0,4),right.slice(0,4));

// Two approaches from the avenue flank the low red hedge. Neither
// route has a step at the sidewalk or at the foot of the park bridge.
const center=left.slice(1,3);
quilt('grass',west.slice(0,head+1),left.slice(0,2));
quilt('walk',west.slice(head,foot+1),center);
const apron=at(11.74,shore[0][0][1]);
const promenade=[apron,at(11.3,-31.68),at(11.15,-14.91),at(11.4,5.19),at(12.37,20.8),
  at(14.39,33.7),at(16.77,47.36),at(18.2,56.42),shore[3]];
const riverSide=promenade.map(([[u,v]],i)=>i===promenade.length-1?shore[3]:at(u+3.454,v));
// Reuse this skewed cut for the two paths through the white colonnade.
export const zhangNorthGate=[west[0],left[0],divider[0],right[0],promenade[0],riverSide[0],shore[0]].map(site);
const plaza=at(8.986,62.13);
quilt('grass',west.slice(foot),[...left.slice(2),plaza,shore[4]]);
quilt('grass',[...right,plaza],promenade.slice(0,-1));
patch('paving',plaza,promenade[promenade.length-2],shore[3],shore[4]);
patch('paving',left[left.length-1],right[right.length-1],plaza);
patch('paving',west[west.length-1],shore[4],shore[5]);
for(let i=1;i<promenade.length;i++){
  if(i===promenade.length-1)patch('run',promenade[i-1],riverSide[i-1],promenade[i]);
  else patch('run',promenade[i-1],riverSide[i-1],riverSide[i],promenade[i]);
}
quilt('paving',riverSide,shore.slice(0,3));


// Retain the raised sidewalk next to the trees without spanning the
// mouth of the canal with a vertical sheet.
for(let i=1;i<road.length;i++){
  const [p,h]=zhangOuter(road[i-1],1),[q,k]=zhangOuter(road[i],1);
  if(h<=ground&&k<=ground)continue;
  const a:Vec3=[p[0],h,p[1]],b:Vec3=[q[0],k,q[1]];
  const j:Vec3=[p[0],ground-.119,p[1]],l:Vec3=[q[0],ground-.119,q[1]];
  zhangNorthEdge.push([a,b,l],[a,l,j]);
}

function furniture(name:string,u:number,v:number,w:number,d:number,height:number):BankObject {
  const point=zhangNorthPoint(u,v),y=streetFooting(zhangNorthGround,point);
  return bankFixture(zhangNorthSolids,zhangNorthKey+'/'+name+'/'+v,
    {point,angle:start.angle,y},w,d,height);
}
export const northBoxes=[-22.53,-21.17,-17.46,-16.08,-13.06,-11.71,-7.89,-6.54]
  .map(v=>furniture('box',-9.11,v,.335,.335,.63));
export const northLights=[furniture('lamp',-16.84,-6.74,.118,.118,3.468)];
export const northHedges=[furniture('bed',-13.176,-14.9,3.09,1.611,.646)];
export const northBin=furniture('bin',-9.863,-12.17,.29,.511,.98);
const trees:Plan=[[-18.78,-38.46],[-17.16,-31.77],[-13.37,-36.64],[-8.73,-37.32],[-9.45,-28.21],
  [-14.62,-1.174],[-9.2,.91],[-13.04,8.554],[-8.92,11.43],[-11.32,17.063],[-8.32,23.86],
  [-8.577,30.92],[-6.84,37.12],[-4.98,44.12],[-2.66,51.31],[.63,59.47],[3.18,66.73],
  [5.453,-38.13],[9.22,-33.314],[7.13,-24.754],[7.224,-18.69],[6.6,-1.02],
  [8.922,5.892],[6.64,11.92],[8.37,18.73],[8.647,25.48],[11.58,34.67],[12.33,41.81],[14.65,48.37]];
export const zhangNorthTrees=trees.map(([u,v],i)=>{
  const point=zhangNorthPoint(u,v),braced=i<12;
  return bankFixture(zhangNorthSolids,zhangNorthKey+'/tree/'+i,
    {point,angle:start.angle,y:streetFooting(zhangNorthGround,point)},braced?.583:.153,braced?.583:.153,4.316);
});

export function zhangNorthPaving(t:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>){
  registerGradedMesh(t,zhangNorthGround.map(({face})=>face),4);
  const path=zhangNorthWall.map(([,b])=>b[0]);
  t.addLowRails([{path,top:bankLevel+1.323,bottom:bankLevel-.247,width:.178}]);
}
