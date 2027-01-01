import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bridgeStart, kerbLine, pavement, pingfuPoint, pingfuRoadY, pingfuWalkY, walkRise, sidewalkJoints, span, bridgeEnd } from './space-shanghai-huabin-garden-quay-bridge-plan';
import { grades, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import type { PavedRoad, ShanghaiTerrain } from './space-shanghai-terrain';

// Pingfu Road 1077374330. Use the same transverse sections for feet,
// wheels and asphalt. The existing road and its turn-in end at the north.
export const pingfuNorthKey='huabinPingfuNorth',pingfuParkingKey='huabinPingfuParking';
export const pingfuLane=-.632;
const first=-225.47;
const join:Point=[-5390.6,12425.7], start=pingfuPoint(0,first);
function section(v:number,u:number):Point {
  const [x,z]=pingfuPoint(u,v), weight=Math.max(0,1-(v-first)/9);
  return [x+(join[0]-start[0])*weight,z+(join[1]-start[1])*weight];
}
export const pingfuEntrances=[[-162.2,-155.7],[-101.28,-95.83]];
const deck=(v:number)=>pingfuLane+(pingfuRoadY(bridgeStart)-pingfuLane)*Math.max(0,1+(v-bridgeStart)/3);
const width=(v:number)=>kerbLine-(kerbLine-3)*Math.max(0,1-(v-first)/12);
function rise(side:number,v:number) {
  if(v>=bridgeStart-3){
    const t=(bridgeStart-v)/3;
    return walkRise*t+(1-t)*(pingfuWalkY(side,bridgeStart)-pingfuRoadY(bridgeStart));
  }
  const gap=side>0?Math.min(...pingfuEntrances.map(([a,b])=>Math.max(a-v,v-b))):2;
  return .015+(walkRise-.015)*Math.max(0,Math.min(1,gap/1.65,(v-first-4)/1.65));
}
export const pingfuEastY=(v:number)=>deck(v)+rise(1,v);
export const lane:StreetGrade[]=[], flags:StreetGrade[]=[], faces:StreetGrade[]=[];
const samples=[first,first+4,first+5.65,first+9,first+12,...pingfuEntrances.flatMap(([a,b])=>[a-1.65,a,b,b+1.65]),bridgeStart-3,bridgeStart];
for(let i=1;i<samples.length;i++) {
  const a=samples[i-1],b=samples[i];
  const edge=(v:number,s:number,r=0,extra=0):GradeCorner=>[section(v,s*(width(v)+r)),deck(v)+extra];
  lane.push(...grades(edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)));
  for(const s of [-1,1]) {
    const w=pavement-kerbLine, top=(v:number,r:number)=>edge(v,s,r,rise(s,v));
    flags.push(...grades(top(a,0),top(a,w),top(b,w),top(b,0)));
    for(const r of [0,w]){
      const p=(v:number,y:number):[number,number,number]=>{
        const [[x,z],base]=edge(v,s,r);
        return [x,base+y,z];
      };
      const [v,t]=(r===0?s===1:s===-1)?[a,b]:[b,a];
      const u=p(v,rise(s,v)),l=p(v,r?-.24:0),m=p(t,r?-.24:0),n=p(t,rise(s,t));
      if(u[1]>l[1]) faces.push([u,l,m]);
      if(n[1]>m[1]) faces.push([u,m,n]);
    }
  }
}
export function bindPingfuNorth(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  registerGradedMesh(terrain,[...lane,...flags],5);
}

// Stop at the built end of 232168647. Later survey data always wins.
export function pingfuRoads(roads:readonly ShanghaiRoad[]):PavedRoad[] {
  const anchor=roads.find(r=>r.id===1077374329)?.points.at(-1);
  if(!anchor||anchor[0]!==join[0]||anchor[1]!==join[1]||
    roads.some(r=>r.id===1077374330||r.id===232168648||r.id===232168647))return [];
  const road=(id:number,stations:number[],bridge=false):PavedRoad=>({
    road:{id,kind:'residential',name:'平福路',width:6,lanes:2,oneway:0,bridge,
      points:stations.map(v=>v===first?join:section(v,0))},
    heights:stations.map(v=>v===first?-.64:v<bridgeStart?deck(v):pingfuRoadY(v)),
  });
  return [
    road(1077374330,[first,first+9,bridgeStart-3,...sidewalkJoints.filter(v=>v<=0)]),
    road(232168648,[0,span],true),
    road(232168647,sidewalkJoints.filter(v=>v>=span&&v<=bridgeEnd)),
  ];
}

// Fixed bays off both traffic lanes, leaving the estate and side gate open.
export const pingfuBays=[-1,1].flatMap(side=>Array.from({length:26},(_,i)=>{
  const x=-206+6.35*i;
  if(side>0&&pingfuEntrances.some(([a,b])=>x>a-5&&x<b+5))return [];
  const parked=(i*7+side)%5<3;
  return [{x,z:-side*5.27,d:4.41+.18*(i%3),w:1.87,h:i%4===1?1.68:1.458,face:-side,parked}];
}).flat());
export const pingfuCars=pingfuBays.filter(b=>b.parked);
const footprint=(u:number,v:number,w:number,d:number)=>[
  pingfuPoint(u-w/2,v-d/2),pingfuPoint(u+w/2,v-d/2),pingfuPoint(u+w/2,v+d/2),pingfuPoint(u-w/2,v+d/2),
];
export const westWall:ShanghaiPolygon={id:pingfuNorthKey+'/west',kind:'building',height:2.79,
  points:footprint(-10.06,-124.5,.32,176)};
export const pingfuVehicles:ShanghaiPolygon[]=pingfuCars.map(({x,z,d,w,h},i)=>({
  id:pingfuParkingKey+'/'+i,kind:'building',height:h+.018,points:footprint(-z,x,w,d),
}));
