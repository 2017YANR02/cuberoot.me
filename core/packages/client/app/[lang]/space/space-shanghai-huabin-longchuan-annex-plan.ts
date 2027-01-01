import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { clinicApron, clinicLink, clinicPoint, portal } from './space-shanghai-huabin-longchuan-campus-plan';
import { housingPlot } from './space-shanghai-huabin-longchuan-housing-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const annexKey='huabinLongchuanAnnex';
const points:Plan=[
  [-6424.9,11966.7],[-6433.1,11953.2],[-6437.8,11940.9],[-6451.6,11916.9],
  [-6463.5,11878.5],[-6431.5,11868],[-6401,11971.3],[-6411.4,11974.3],
];
export const annexOriginal={id:'way/1268580682',key:annexKey,height:12,points};
// The long glazed east elevation establishes the local longitudinal axis.
// The west wall bows gradually towards the south, following the site plan.
const [x,z]=points[5],dx=points[6][0]-x,dz=points[6][1]-z;
const h=Math.hypot(dx,dz),c=dz/h,s=dx/h;
export const annexWorld=([u,v]:Point):Point=>[x+c*u+s*v,z+c*v-s*u];
const local=([a,b]:Point):Point=>[(a-x)*c-(b-z)*s,(b-z)*c+(a-x)*s];
export const annexOrigin=annexWorld([50,82]);
export const annexPoint=(p:Point):Point=>{
  const [a,b]=annexWorld(p);
  return [a-annexOrigin[0],b-annexOrigin[1]];
};
export const annexHeight=portal.head+2*4.337;
export const annexOutline:Plan=[
  [-31.48,.736],[0,0],[0,114.835],[-8.617,114.981],
  ...Array.from({length:11},(_,i):Point=>{
    const t=(i+1)/11;
    return [-8.617-(2*t-t*t)*22.863,114.981-57.811*t-11.22*t*t];
  }),
];
export const arcadeHeight=4.63;
export const arcadeColumns:Plan=[
  [4.284,92.831],[12.521,92.831],[4.284,102.148],[12.521,102.148],
  [4.284,111.468],[12.521,111.468],
];
export const arcadeRadius=.416;
export const westDoor={start:39.267,end:47.921,depth:5.286,height:4.191};
const door:Plan=[
  [0,westDoor.start],[westDoor.depth,westDoor.start],[westDoor.depth,westDoor.end],[0,westDoor.end],
];
// Ground paths are open below floors two through four. The deck seats
// directly on the two terminal vertices of the adjoining podium.
const [south,north]=clinicLink.map(p=>local(clinicPoint(p)));
export const arcadePlan:Plan=[[0,89.94],north,south,annexOutline[2]];

const apron=local(clinicPoint(clinicApron[0]));
const [n,e]=[local(housingPlot[2]),local(housingPlot[1])];
export const annexGrade=-.596;
export const annexForecourt:Plan=[
  [-41.13,-15.259],n,e,apron,local(clinicPoint([0,0])),
  [47.26,7.96],[31.6,52.39],[25.43,93.21],[16.95,114.92],[92.18,114.37],
  [75.47,168.31],[3.08,171.31],[-5.81,193.71],[-19.147,194.272],
  [-22.41,135.47],[-28.71,112.81],[-39.92,66.71],
];
const island:Plan=[];
for(const [k,[a,b,r]]of [[13.649,55.02,6.66],[19.462,17.242,12.482]].entries()){
  for(let i=0;i<=12;i++){
    const t=(k+i/12)*Math.PI;
    island.push([a+r*Math.cos(t),b+r*Math.sin(t)]);
  }
}
export const innerBeds:Plan[]=[
  island,
  [[9.621,68.239],[14.469,66.248],[19.756,67.749],[21.521,71.505],
    [20.714,84.228],[7.515,84.442],[7.483,72.348]],
  [[-16.728,121.313],[8.551,120.876],[8.562,145.641],[-12.431,146.256]],
  [[17.576,121.25],[62.88,119.948],[58.276,142.328],[17.637,145.019]],
  [[23.269,153.468],[56.428,151.851],[53.932,160.214],[23.148,161.182]],
  [[-12.916,154.239],[5.104,153.98],[-8.632,184.751],[-12.934,184.734]],
];
export const annexTrees:Plan=[
  [17.869,19.323],[12.429,36.712],[15.877,51.873],[13.062,74.846],
  [-10.471,125.959],[2.331,125.082],[-4.866,137.612],[3.468,139.631],
  [23.862,127.873],[40.623,128.856],[52.411,136.187],[25.097,137.407],
  [36.493,156.649],[-5.743,161.228],
];
export function annexPaving(t:ShanghaiTerrain){
  t.addPaving(annexForecourt.map(annexWorld),()=>annexGrade);
}
export function annexLots():ShanghaiPolygon[]{
  function part(id:string,ring:Plan,height:number,minHeight=0):ShanghaiPolygon{
    return {id:annexKey+'/'+id,kind:'building',points:[...ring,ring[0]].map(annexWorld),height,minHeight};
  }
  return [
    part('west',annexOutline,annexHeight+.783),
    part('porch',door,westDoor.height,westDoor.height-.357),
    part('arcade',arcadePlan,portal.head,arcadeHeight),
    ...arcadeColumns.map(([u,v],j)=>part('pier'+j,Array.from({length:12},(_,k):Point=>{
      const a=k*Math.PI/6;
      return [u+arcadeRadius*Math.cos(a),v+arcadeRadius*Math.sin(a)];
    }),arcadeHeight)),
    ...innerBeds.map((bed,j)=>part('garden'+j,bed,j===0?1.024:.547)),
  ];
}
