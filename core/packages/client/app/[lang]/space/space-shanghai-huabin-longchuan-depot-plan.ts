import { cornerFence, cornerRear } from './space-shanghai-baise-corner-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const zhenTaoKey='huabinLongchuanZhenTao',depotKey='huabinLongchuanDepot';
function original(id:number,key:string,points:Plan){
  return {id:'way/'+id,key,height:12,points};
}
// Exact skyline-261218 rings, before moving any wall or easing a corner.
export const depotOriginals=[
  original(960668935,zhenTaoKey,[
    [-6199.2,12310.9],[-6173,12303],[-6167.9,12319.9],[-6210,12332.5],
    [-6228.9,12269.3],[-6193.3,12258.6],[-6186.5,12281.5],[-6206.2,12287.4],
  ]),
  original(1219267514,depotKey,[
    [-6212.9,12245],[-6223.4,12247.3],[-6223.9,12245.3],[-6229.2,12246.5],
    [-6231.5,12235.8],[-6210.8,12231.2],[-6208.4,12241.9],[-6213.4,12243],
  ]),
  original(1342439023,depotKey,[
    [-6232,12254.1],[-6203.7,12246.6],[-6202.2,12252.6],[-6230.5,12260],
  ]),
];
const [a,b]=depotOriginals[0].points.slice(4);
export const depotOrigin:Point=a;
const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
const c=(b[0]-a[0])/span,s=(a[1]-b[1])/span;
export const depotLocal=([u,v]:Point):Point=>[u*c+v*s,v*c-u*s];
export const depotWorld=(p:Point):Point=>{
  const [x,z]=depotLocal(p);
  return [x+a[0],z+a[1]];
};
const local=([x,z]:Point):Point=>[(x-a[0])*c-(z-a[1])*s,(z-a[1])*c+(x-a[0])*s];
export const zhenTao=depotOriginals[0].points.map(local);
export const zhenRoof=18.481,zhenEnd=19.764,zhenLawn=-.666;
const edgeStart=local(cornerFence[cornerFence.length-1]);
export const northOffices=depotOriginals.slice(1).map(({points},i)=>({
  points:points.map(local),height:i?3.798:5.981,
}));
export const busGrade=-.624,officeGrade=-.553;
export const busOffice:Plan=[
  [41.042,-41.326],[49.204,-41.126],[50.248,-6.281],[40.241,-6.431],
];
export const busShop:Plan=[
  [40.114,-5.734],[48.736,-5.483],[50.318,19.831],[40.829,19.285],
];
export const busKiosk:Plan=[
  [45.723,42.624],[48.631,42.53],[49.224,54.794],[46.884,54.869],
];
export const officeHeight=7.094,shopHeight=3.964,kioskHeight=3.154;
// Follow the wall behind the lay-by. Its south hinge clears the deep
// cream piers of the school's projecting south wing.
export const schoolWall:Plan=[
  busShop[3],[40.876,24.036],[45.521,42.526],[46.694,55.048],[47.607,67.209],
];
export const campusLot:Plan=[[-6.152,-5.777],busShop[0],...schoolWall,[-5.741,72.91]];
export const depotGate:Plan=[
  edgeStart,[48.728,-49.894],[48.962,-44.217],busOffice[1],
];
const laybyEnd:Point=[59.097,62.462];
export const depotEdge:Plan=[edgeStart,[52.901,-1.07],laybyEnd];
export const depotOfficeLot:Plan=[
  edgeStart,...depotEdge.slice(1,2),[40.557,-1.07],busShop[0],campusLot[0],
  [-6.263,-51.17],local(cornerRear[0]),
];
export const layby:Plan=[
  depotEdge[1],laybyEnd,[47.12,62.462],...schoolWall.slice(0,-1).reverse(),[40.557,-1.07],
];
export const depotTrees:Plan=[
  [6.241,-47.157],[17.364,-45.134],[26.926,-50.417],[38.291,-45.762],
  [35.137,-34.973],[33.728,-22.537],[5.058,-43.129],
];
export const schoolTrees:Plan=[[19.318,26.43],[19.443,33.814],[19.394,43.682]];

// These are parked inside the apron. They are not part of the moving
// traffic or stop markers on either of the two carriageways.
export const coachWidth=2.49,coachLength=10.965,coachHigh=3.339;
function stand(x:number,z:number,bearing:number){
  const c=Math.cos(bearing),s=Math.sin(bearing);
  const at=(u:number,v:number):Point=>[x+c*u+s*v,z-s*u+c*v];
  const r=coachWidth/2,w=coachLength/2;
  const hull:Plan=[at(-r,-w+.153),at(-r+.162,-w),at(r-.162,-w),at(r,-w+.153),
    at(r,w-.176),at(r-.189,w),at(-r+.189,w),at(-r,w-.176)];
  return {at,hull};
}
export const parkedCoaches=[stand(48.864,28.171,.116),stand(52.548,50.274,.082)];
// One light covered bench stands parallel to the courtyard wall. The
// solid seat is lower and narrower than the open roof above it.
export const waitingBench:Plan=[[42.348,26.574],[44.831,36.46]];
export const benchDepth=.74,benchRoof=2.728;
function benchFoot(depth:number,start:number){
  const [[x,z],[u,v]]=waitingBench;
  const k=1/Math.hypot(u-x,v-z),dx=(v-z)*k,dz=(x-u)*k;
  const plane=(x:number,z:number,t:number):Point=>depotWorld([x+dx*t,z+dz*t]);
  const outside=start+depth;
  return [plane(x,z,start),plane(x,z,outside),plane(u,v,outside),plane(u,v,start),plane(x,z,start)];
}

function part(key:string,id:string,ring:Plan,height:number):ShanghaiPolygon{
  return {id:key+'/'+id,kind:'building',height,points:[...ring,ring[0]].map(depotWorld)};
}
function boundary(key:string,path:Plan,width:number,height:number){
  return path.slice(1).map(([u,v],i)=>{
    const [x,z]=path[i],k=width*.5/Math.hypot(u-x,v-z),dx=(v-z)*k,dz=(x-u)*k;
    return part(key,'edge'+i,[[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]],height);
  });
}
function trunks(key:string,points:Plan){
  return points.map(([x,z],i)=>part(key,'tree'+i,
    [[x-.181,z-.181],[x+.181,z-.181],[x+.181,z+.181],[x-.181,z+.181]],4.133));
}
export function depotLots(keys:ReadonlySet<string>){
  const out:ShanghaiPolygon[]=[];
  if(keys.has(zhenTaoKey))out.push(
    part(zhenTaoKey,'school',zhenTao,zhenRoof+.428),...trunks(zhenTaoKey,schoolTrees),
    ...boundary(zhenTaoKey,schoolWall,.319,2.862),
  );
  if(keys.has(depotKey))out.push(
    ...northOffices.map(({points,height},i)=>part(depotKey,'low'+i,points,height)),
    part(depotKey,'front',busOffice,officeHeight),part(depotKey,'return',busShop,shopHeight),
    part(depotKey,'kiosk',busKiosk,kioskHeight),...boundary(depotKey,depotGate,.281,2.761),
    ...trunks(depotKey,depotTrees),
    ...parkedCoaches.map(({hull},i)=>part(depotKey,'parked'+i,hull,coachHigh+busGrade+.65)),
    {id:depotKey+'/seat',kind:'building',height:.548,points:benchFoot(benchDepth,-.138)},
    {id:depotKey+'/cover',kind:'building',height:benchRoof+.143,minHeight:benchRoof-.169,points:benchFoot(1.942,-.159)},
  );
  return out;
}
export function depotPaving(t:ShanghaiTerrain,keys:ReadonlySet<string>){
  if(keys.has(zhenTaoKey))t.addPaving(campusLot.map(depotWorld),()=>zhenLawn);
  if(keys.has(depotKey)){
    t.addPaving(depotOfficeLot.map(depotWorld),()=>officeGrade);
    t.addPaving(layby.map(depotWorld),()=>busGrade);
  }
}
