import type { Plan, Point } from './space-shanghai-block';
import { longchuanStreets } from './space-shanghai-huabin-longchuan-plan';
import { grades, kerb, registerGrade, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { longchuanEdge } from './space-shanghai-huabin-yuannan-longchuan-plan';
import { grounds, onEdge, shops, walkDepth } from './space-shanghai-huabin-yuannan-one-plan';
import { wallV } from './space-shanghai-huabin-yuannan-park-plan';
import { primaryAt, primaryLocal } from './space-shanghai-huabin-yuannan-primary-plan';
import { yuannanAt } from './space-shanghai-huabin-yuannan-towers-plan';
import { baiseParkShopOutline } from './space-shanghai-huabin-yuannan-verge-lots';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Baise Road west of Yuannan No. 2. The two sides of the carriageway
// converge from the Longchuan Road junction towards the existing shops.
const junction=longchuanStreets.find(p=>p.key==='huabinLongchuanBaise')!.turns!.corners;
const ne=junction[1],se=junction[3];
const end=(line:Plan)=>primaryLocal(line[line.length-1]);
const eastSide=(v:number)=>primaryLocal(yuannanAt([-8,v]));
const level=-.493;
type Section={curb:Point,edge:Point,front:number,back:number};
function cross(curb:Point,edge:Point,front=level,back=level):Section{return {curb,edge,front,back};}

// GloBFP 646120. December 2022 and June 2023 panoramas confirm the
// western two-storey corner even though no building way exists here.
export const shopFoot=baiseParkShopOutline.map(primaryLocal);
export const shopFront=segment(shopFoot[3],shopFoot[2]);
export const crossingU=-82.261;
const northPoint=(u:number):Point=>[u,-79.414+(u+88)*.03913];
const plazaEdge=(u:number):Point=>[u,-84.866+(u+101)*.029];
const northAccess=(u:number,h=level)=>cross(northPoint(u),plazaEdge(u),h);
const streetNorth=[
  cross(end(ne.curb),end(ne.edge),ne.y,ne.y),
  cross(northPoint(-161.021),shopFoot[3]),cross(northPoint(-101.024),shopFoot[2]),
  northAccess(-88),northAccess(crossingU-3.393),northAccess(crossingU-1.881,-.635),
  northAccess(crossingU+1.881,-.635),northAccess(crossingU+3.393),northAccess(-65.763),
];
export const southBorder=segment([-164.993,-61.377],[-137.241,-64.623]);
export const southWestWall=segment(southBorder.b,[-89.013,-62.598]);
const southWest=[
  cross(end(se.curb),end(se.edge),se.y,se.y),
  cross([-161.109,-64.983],[-161.192,-61.822]),
  cross([-137.139,-67.818],southWestWall.a),cross([-95.424,-66.586],[-95.518,-62.871]),
  cross([-88.911,-66.352],southWestWall.b),
  cross(shops.a,onEdge(shops,-shops.width/2,walkDepth)),
];
const eastCorner=eastSide(7.7);
// Clear the return of the service lane at the last two wall panels.
export const southEastWall=segment([2.917,-57.707],[eastCorner[0],eastCorner[1]-.875]);
const southEast=[
  cross(shops.b,onEdge(shops,shops.width/2,walkDepth)),
  cross([3.069,-63.586],southEastWall.a),cross(eastSide(4.012),eastCorner),
];
export const northFence=segment(streetNorth[streetNorth.length-1].edge,eastSide(wallV(-8)));
export const northNext=[streetNorth[streetNorth.length-1],cross([-47.357,-77.822],[-47.198,-83.183]),
  cross([-22.62,-76.641],[-22.427,-82.581]),cross([45.533,-71.229],[45.767,-80.077]),
  cross([67.433,-69.918],[67.697,-79.438]),cross(eastSide(-4.012),northFence.b,-.643)];
const axis:Plan=[[-169.217123,-73.275382],[-88.175578,-70.349988],
  [-63.689912,-69.60691],[-34.665804,-68.751831],[194.844705,-62.235192]];
function verge(key:string,anchor:Point,line:Section[],sign:-1|1) {
  const walk=grounds(key,anchor);
  const paving:StreetGrade[]=[],sides:StreetGrade[]=[],road:StreetGrade[]=[];
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i];
    const a=primaryAt(p.curb),b=primaryAt(q.curb),c=primaryAt(q.edge),d=primaryAt(p.edge);
    paving.push(...grades([a,p.front],[b,q.front],[c,q.back],[d,p.back]));
    kerb(sides,-.735,[a,p.front],[b,q.front],sign===1);
    kerb(sides,-.735,[c,q.back],[d,p.back],sign===1);

    // Keep the survey's original 8 m road, adding only missing shoulders.
    const [x,y]=p.curb,[u,v]=q.curb;
    const runs=[x,...axis.map(t=>t[0]).filter(t=>t>x&&t<u),u];
    const rim=(n:number)=>primaryAt([n,y+(v-y)*(n-x)/(u-x)]);
    const roadEdge=(n:number)=>{
      const j=axis.findIndex(p=>p[0]>=n);
      const [a,b]=axis[j-1],[c,d]=axis[j];
      return primaryAt([n,b+(d-b)*(n-a)/(c-a)+sign*3.986]);
    };
    for(let j=1;j<runs.length;j++){
      const l=runs[j-1],r=runs[j];
      road.push(...grades([rim(l),-.652],[rim(r),-.652],[roadEdge(r),-.652],[roadEdge(l),-.652]));
    }
  }
  const at=(u:number,offset:number):Point=>{
    const i=line.findIndex((p,i)=>i>0&&p.curb[0]>=u);
    const [x,y]=line[i-1].curb,[a,b]=line[i].curb;
    return [u,y+(b-y)*(u-x)/(a-x)+sign*offset];
  };
  return {walk,paving,sides,road,at,line,sign};
}
export type Verge=ReturnType<typeof verge>;
export const baiseWest=verge('huabinYuannanBaiseWest',[-125,-66],southWest,1);
export const baiseEast=verge('huabinYuannanBaiseEast',[34,-61],southEast,1);
export const parkGate=verge('huabinBaiseParkGate',[-114,-84],streetNorth,-1);
export const parkStop=verge('huabinBaiseParkStop',[4,-78],northNext,-1);
export const baiseShops=grounds('huabinBaiseParkStores',[-131,-91]);
export const verges=[baiseWest,baiseEast,parkGate,parkStop];
export const wallCorner=segment(longchuanEdge(-61.314),southBorder.a);
const posts=(plot:Verge,us:number[])=>us.map(u=>plot.at(u,1.078));
baiseWest.walk.trees(posts(baiseWest,[-155.3,-146.4,-137.4,-127.85,-118.12,-108.62,-99.31,-91.043]));
baiseEast.walk.trees(posts(baiseEast,[6.211,14.198,22.04,30.321,39.383,47.941,56.81,64.378]));
parkStop.walk.trees(posts(parkStop,[-61.09,-51.81,-44.197,-26.97,-18.124,-10.347,-2.313,
  6.024,14.357,22.91,30.982,39.836,48.119,56.341,64.041]));

export const wallRuns=[
  {plot:baiseWest,edge:southWestWall,count:9},
  {plot:baiseWest,edge:southBorder,count:5},
  {plot:baiseWest,edge:wallCorner,count:1},
  {plot:baiseEast,edge:southEastWall,count:12},
];
for(const {plot,edge,count} of wallRuns){
  const trim=edge===southEastWall?2*edge.width/count:0;
  plot.walk.block(edge,0,edge.width,-.188,.192,2.416);
  plot.walk.block(edge,-trim/2,edge.width-trim,-.533,-.188,.516);
}
parkStop.walk.block(northFence,0,northFence.width,-.194,.524,2.685);
baiseShops.solid(shopFoot,8.417);

export function edgePart(plot:Verge,a:number,b:number,d:number) {
  return segment(plot.at(a,d),plot.at(b,d));
}
export function roadEdges(plot:Verge,a:number,b:number,d=.199) {
  const runs=[a,...plot.line.map(p=>p.curb[0]).filter(u=>u>a&&u<b),b];
  return runs.slice(1).map((x,i)=>edgePart(plot,runs[i],x,d));
}
export const ironRails=[
  {plot:baiseWest,a:-163.92,b:-89.617},{plot:baiseEast,a:-.226,b:68.626},
  {plot:parkGate,a:-164.721,b:-100.951},{plot:parkGate,a:-77.564,b:-65.809},
  {plot:parkStop,a:-65.711,b:-41.531},{plot:parkStop,a:-29.117,b:68.941},
].flatMap(({plot,a,b})=>roadEdges(plot,a,b).map((edge,i,runs)=>
  ({plot,edge,start:i===0,end:i===runs.length-1})));
for(const {plot,edge} of ironRails)plot.walk.block(edge,0,edge.width,-.055,.055,1.113);

// The stop marker falls beside the kerb. The line of posts and backlit
// boards in the 2019 photographs stands against the park fence.
export const platform=edgePart(parkStop,-41.227,-29.829,4.278);
export const transitMarker=parkStop.at(-42.163,.497);
parkStop.walk.block(platform,0,platform.width,-.31,.47,2.796);
parkStop.walk.post(transitMarker,.291,2.511);
export const lamps=[
  {plot:parkGate,u:-123.719},{plot:parkGate,u:-73.227},
  {plot:parkStop,u:-17.289},{plot:parkStop,u:34.778},
  {plot:baiseEast,u:10.652},{plot:baiseEast,u:53.188},
].map(({plot,u})=>{
  const p=plot.at(u,1.288);
  plot.walk.post(p,.154,7.434);
  return {plot,p};
});

const yardFront=[...streetNorth.slice(2).map(s=>s.edge)];
export const rearWest:Point=[-100.801,-94.796],rearEast:Point=[-65.295,-85.957];
export const yardBack:Plan=[rearWest,[-95.879,-94.614],[-94.346,-89.341],[-75.067,-88.877],rearEast];
parkGate.walk.pave([...yardFront,...yardBack.slice().reverse()],.157,'fine-granite');
// Limited transition under Gate 3 to the original path of way 50900133.
const threshold=segment(yardBack[2],yardBack[3]);
const turnA=primaryAt(onEdge(threshold,-threshold.width/2,-2.621));
const turnB=primaryAt(onEdge(threshold,threshold.width/2,-2.621));
parkGate.paving.push(...grades([primaryAt(threshold.a),level],[primaryAt(threshold.b),level],
  [turnB,-.689],[turnA,-.689]));
export const ticket=segment([-100.488,-88.146],[-94.683,-87.957]);
export const access=segment([-94.091,-88.453],[-82.569,-88.079]);
export const gateRail=segment(access.b,rearEast),gateReturn=segment(rearEast,yardFront[yardFront.length-1]);
parkGate.walk.block(ticket,0,ticket.width,-5.711,.046,4.062);
parkGate.walk.block(access,0,access.width,-1.119,1.203,3.783,3.241);
export const gateColumns=[-5.341,-1.146,1.571,5.376];
for(const x of gateColumns) {
  const p=onEdge(access,x,0);
  parkGate.walk.post(p,.161,3.384);
}
parkGate.walk.block(gateRail,0,gateRail.width,-.204,.207,2.486);
parkGate.walk.block(gateReturn,0,gateReturn.width,-.169,.168,2.487);

const all=[baiseShops,...verges.map(v=>v.walk)];
export function baiseVergeExtras(keys:ReadonlySet<string>){
  return all.flatMap(plot=>keys.has(plot.key)?plot.solids:[]);
}
export function baiseVergePaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>){
  for(const plot of all)if(keys.has(plot.key))
    for(const {plan,top} of plot.patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
  for(const {walk,paving,road} of verges)if(keys.has(walk.key))
    for(const face of [...paving,...road])registerGrade(terrain,face);
}
