import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { tianranGrid } from './space-shanghai-huabin-tianran-plan';
import { bailongJoin } from './space-shanghai-huabin-bocui-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// OSM 667543958, 1375058253, 1375058252 and 1270942534. Measure offsets
// from the carriageway so a bend doesn't shift the rail into traffic.
const road:Plan=[
  [-5752.1,12089.8],[-5571.8,12066.5],[-5550.1,12063.5],[-5528.5,12060.1],
  [-5511.2,12056.7],[-5500.9,12054.7],[-5472.8,12048.7],[-5458.5,12045.1],
  [-5445.4,12041.8],[-5417.3,12034],[-5402.7,12029.4],[-5384.2,12023.5],
  [-5381.2,12022.5],[-5373.7,12020.1],[-5317.9,12003.1],[-5064.8,11926.1],
];
export function baisePoint(x:number,inset:number):Point {
  const i=road.findIndex(([u])=>u>=x);
  const [a,b]=offsetPoint(road,i-1,-inset),[c,d]=offsetPoint(road,i,-inset);
  const t=(x-road[i-1][0])/(road[i][0]-road[i-1][0]);
  return [a+t*(c-a),b+t*(d-b)];
}
function strip(x:number,u:number,d:number):Plan {
  return [x,...road.map(([a])=>a).filter(a=>a>x && a<u),u].map(a=>baisePoint(a,d));
}
function frame([x,z]:Point,[u,v]:Point,width:number) {
  const l=Math.hypot(u-x,v-z),a=(v-z)*width/(2*l),b=(u-x)*width/(2*l);
  return [[x+a,z-b],[u+a,v-b],[u-a,v+b],[x-a,z+b]] as Plan;
}

export const sidewalkGrade=-.493;
export const sidewalk:Plan[]=[];
export const drops:StreetGrade[]=[];
export const kerbs:Plan[]=[];
function walk(from:number,to:number,depth:number,dropLeft=true,dropRight=true) {
  const a=from+(dropLeft?1.42:0),b=to-(dropRight?1.42:0);
  const edge=strip(a,b,4.012);
  const back=strip(a,b,depth),lip=strip(a,b,4.106);
  if(!dropRight) {
    // The granite arcade continues this walk. Use its surveyed cut line
    // at the corner instead of extending the OSM offset past the join.
    edge[edge.length-1]=bailongJoin(0);
    back[back.length-1]=bailongJoin(depth-4.012);
    lip[lip.length-1]=bailongJoin(.094);
  }
  sidewalk.push([...edge,...back.reverse()]);
  kerbs.push(lip);
  for(const [x,end] of [[a,from],[b,to]]) {
    if(x===end)continue;
    drops.push(...grades([baisePoint(x,4.012),sidewalkGrade],[baisePoint(end,4.012),-.635],
      [baisePoint(end,depth),-.635],[baisePoint(x,depth),sidewalkGrade]));
  }
}
function driveway(from:number,to:number) {
  // Bridge the strip between the end of a dropped kerb and the recorded
  // drive, so walking two metres back from the road stays on its apron.
  drops.push(...grades([baisePoint(from,4.012),-.635],[baisePoint(to,4.012),-.635],
    [baisePoint(to,8.18),-.635],[baisePoint(from,8.18),-.635]));
}
// Small closed side gate next to the botanical garden. Its curb and
// road-side posts share the western boundary with the park pavement.
export const westApproach = -5703;
const eastPier = -5695.22, gateDepth = 10.93;
const throat = eastPier-.718;
export const westRamp: [GradeCorner,GradeCorner] = [
  [baisePoint(westApproach,4.012),-.635],[baisePoint(westApproach,gateDepth),sidewalkGrade],
];
const toe:GradeCorner=[baisePoint(throat,4.012),-.635];
const heel:GradeCorner=[baisePoint(throat,gateDepth),sidewalkGrade];
drops.push(...grades(westRamp[0],toe,heel,westRamp[1]));
drops.push(...grades(toe,[baisePoint(throat+1.42,4.012),sidewalkGrade],
  [baisePoint(throat+1.42,gateDepth),sidewalkGrade],heel));
walk(throat+1.42,-5517.5,gateDepth,false);
driveway(-5517.5,-5505.3);
walk(-5505.3,-5389.6,9.44);
walk(-5378.5,-5322.5,8.26);
driveway(-5322.5,-5312.4);
walk(-5312.4,-5146.7,7.72,true,false);

export const northRails:[Point,Point][]=[];
function rail(x:number,u:number) {
  const span=strip(x,u,4.32);
  for(let i=1;i<span.length;i++)northRails.push([span[i-1],span[i]]);
}
rail(throat+.073,-5558.4);
rail(-5545.4,-5520.2);
rail(-5502,-5471.2);
rail(-5444.8,-5411.9);
rail(-5399.4,-5392.3);
rail(-5376,-5325.2);

export const northTrees:Point[]=[];
for(const [a,z] of [[-5694.1,-5559],[-5544,-5527],[-5500,-5466],[-5442,-5414],[-5374,-5325]]) {
  const n=Math.round((z-a)/9);
  for(let i=0;i<=n;i++)northTrees.push(baisePoint(a+(z-a)*i/n,5.76));
}
export const baiseRoadSign=baisePoint(-5522.7,7.16);
export const baiseTaxi=baisePoint(-5449.2,4.64);
export const baiseWall=strip(eastPier,-5518.6,11.58);
export const sideGate: [Point,Point] = [baisePoint(westApproach,11.58),baiseWall[0]];
export const portal=[-65.76,69.43] as Point;
export const gateBricks:Plan=[
  [-74,71.1],[-71.15,67.39],[-69,63],[-62.2,63],[-61.34,68.35],[-60.06,71.1],
  [-59.96,77.93],[-71.45,77.76],[-74,74.6],
].map(([x,z])=>tianranGrid.at([x,z]));
export const legs:Point[]=[[-5.68,-.93],[5.68,-.93],[-5.68,.93],[5.68,.93]];
export const baiseCenter:Point=[-5420,12026];
export const gateCenter=tianranGrid.at(portal);
const roadSolids:ShanghaiPolygon[]=[],gateSolids:ShanghaiPolygon[]=[];
function solid(list:ShanghaiPolygon[],plan:Plan,height:number,minHeight=0) {
  const prefix=list===roadSolids?'huabinBaiseNorth':'huabinTianranGate';
  list.push({id:prefix+'/'+list.length,kind:'building',points:[...plan,plan[0]],height,minHeight});
}
function square([x,z]:Point,r:number):Plan {
  return [[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
}
for(const [a,b] of northRails)solid(roadSolids,frame(a,b,.114),1.08);
for(const tree of northTrees)solid(roadSolids,square(tree,.21),3.68);
for(const post of [baiseRoadSign,baiseTaxi])solid(roadSolids,square(post,.089),2.69);
solid(gateSolids,frame(...sideGate,.964),2.626);
for(let i=1;i<baiseWall.length;i++)
  solid(gateSolids,frame(baiseWall[i-1],baiseWall[i],.343),2.27);
function gateRect([x,z]:Point,w:number,d:number) {
  const [a,b]=portal,u=x+a,v=z+b;
  const plan:Plan=[[u-w,v-d],[u+w,v-d],[u+w,v+d],[u-w,v+d]];
  return plan.map(tianranGrid.at);
}
for(const leg of legs)solid(gateSolids,gateRect(leg,.393,.45),5.87);
solid(gateSolids,gateRect([0,0],6.51,1.54),6.61,5.87);
export function baiseNorthExtras(sites:ReadonlySet<string>) {
  return [...(sites.has('huabinBaiseNorth')?roadSolids:[]),...(sites.has('huabinTianranGate')?gateSolids:[])];
}
export function baiseNorthPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,sites:ReadonlySet<string>) {
  if(sites.has('huabinTianranGate'))terrain.addPaving(gateBricks,()=>-.599);
  if(!sites.has('huabinBaiseNorth'))return;
  for(const points of sidewalk)terrain.addPaving(points,()=>sidewalkGrade);
  for(const grade of drops)registerGrade(terrain,grade);
}
