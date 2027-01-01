import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, registerGradedMesh, streetFooting, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { marinaCuts } from './space-shanghai-huabin-street-marina-axis';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { longhuaKey } from './space-shanghai-huabin-street-shore-retire';
import { tianAngle, tianLocal, tianNorth, tianPoint } from './space-shanghai-huabin-street-tian-axis';
import { tianEastEdge } from './space-shanghai-huabin-street-tian-crossing-plan';
import { tianPlazaGate, tianPlazaWall, tianSection, tianStation } from './space-shanghai-huabin-street-tian-plaza-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

type Surface='grass'|'walk'|'run'|'paving'|'blue'|'disc'|'court';
export const longhuaGround:{finish:Surface,face:StreetGrade}[]=[];
export const longhuaSolids:ShanghaiPolygon[]=[];
const at=(u:number,v:number,y=bankLevel):GradeCorner=>[tianPoint(u,v),y];
const local=([p]:GradeCorner)=>tianLocal(p);
const shore:Plan=[
  [-4163.1,11053.1],[-4233.6,11122.1],[-4247.1,11143.4],
  [-4350,11248.8],[-4374.6,11289.8],[-4389.2,11309.7],
];
const wallRow=(i:number)=>[.026,.672].map((d):GradeCorner=>[offsetPoint(shore,i,d),bankLevel]);
const start=wallRow(1);
export const longhuaWall=[
  start.map((p,i)=>tianSection(tianNorth,wallRow(0)[i],p)),start,wallRow(2),wallRow(3),
  wallRow(4),tianPlazaWall[0],
];
const bank=longhuaWall.map(r=>r[1]);
const south=local(tianPlazaGate[0])[1];
const connections=[-279.861,-241.058,-213.389,-179.42,-135.819,-101.237,-84.736,-58.108,-38.765];
const opening=1.463;
const link=(v:number)=>connections.some(a=>Math.abs(v-a)<opening);
export const courtWest=28.645,courtEast=45.099;
export const courtNorth=-276.631,courtSouth=-214.929;
export const courtU=(courtWest+courtEast)/2,courtV=(courtNorth+courtSouth)/2;
export const courtDepth=(courtSouth-courtNorth)/2;
export const courtCenters=[courtV-courtDepth/2,courtV+courtDepth/2];
export const plazaDisc:Point=[36.76,-117.13];

// Sections meet the original road and flood wall at their actual mitres.
// The ten stations at the south end come directly from the colonnade.
function profile(v:number):GradeCorner[] {
  const walk=tianStation(tianEastEdge,v),u=local(walk)[0];
  const rail=tianStation(bank,v),x=local(rail)[0];
  const sidewalk=walk[1],lawn=sidewalk+.058;
  const width=Math.max(0,Math.min(1,(-v-31.01)/34.4));
  const mid=29.054-3.187*width;
  const inner=mid+3.141-.363*width;
  const f=Math.max(0,Math.min(1,(-v-34.37)/39.19));
  const end=Math.min(courtEast,36.045+f*(courtEast-36.045),x-7.728);
  return [
    walk,at(u+1.743,v,lawn),at(u+4.896,v,lawn),at(u+8.452,v,bankLevel),
    at(mid,v),at(inner,v),at(end,v),at(x-7.118,v),at(x-3.834,v),rail,
  ];
}
const stops=marinaCuts([
  tianNorth,courtNorth,courtV,courtSouth,-65.41,-73.56,-80,-95.33,-103.03,-126.34,-139.69,
  -150.9,-168.77,-193.45,-203.58,-210.57,-211.996,-214.74,-32.044,-51.447,-42.317,
  ...connections.flatMap(z=>[z-opening,z+opening]),
  ...bank.map(p=>local(p)[1]),...tianEastEdge.map(p=>local(p)[1]),
]).filter(v=>v>=tianNorth-.0001&&v<south-.001);
stops.push(south);
export const longhuaRows=stops.map((v,i)=>i+1===stops.length?tianPlazaGate:profile(v));
const triangle=(finish:Surface,...points:GradeCorner[])=>{
  for(const face of grades(...points))longhuaGround.push({finish,face});
};
for(let i=1;i<stops.length;i++){
  const a=longhuaRows[i-1],b=longhuaRows[i],v=(stops[i-1]+stops[i])/2;
  const court=v>courtNorth&&v<courtSouth,join=link(v);
  const colors:Surface[]=[
    join?'walk':'grass','walk',join?'walk':'grass',join?'walk':'grass',
    v> -51.447?'run':'walk',court?'court':v> -126.34&&v< -103.03?'disc':
      v> -214.74&&v< -80?'paving':join?'walk':'grass',
    v< -80&&v> -211.996?'blue':'paving','run','paving',
  ];
  for(const [j,k] of colors.entries())triangle(k,a[j],b[j],b[j+1],a[j+1]);
}
const middleRows=longhuaRows.filter(row=>local(row[0])[1]>=-126.341&&local(row[0])[1]<=-103.029);
export const longhuaDiscRim=[...middleRows.map(r=>r[5][0]),...middleRows.slice().reverse().map(r=>r[6][0])];

function piece(part:string,u:number,v:number,w:number,d:number,height:number){
  const point=tianPoint(u,v);
  const y=streetFooting(longhuaGround,point);
  return bankFixture(longhuaSolids,longhuaKey+'/'+part,{point,y,angle:tianAngle},w,d,height);
}
function tree(u:number,v:number,r:number,kind:string){
  return {...piece(kind+'/'+v,u,v,.227,.227,3.758),r};
}
export const longhuaTrees:ReturnType<typeof tree>[]=[];
for(let j=0;j<31;j++){
  const v=-43.173-j*7.97,a=local(tianStation(tianEastEdge,v))[0];
  if(!connections.some(s=>Math.abs(s-v)<2.294)){
    longhuaTrees.push(tree(a+.964,v,1.633+.237*(j%4),'verge'));
  }
  const w=v+3.831;
  if(!connections.some(s=>Math.abs(s-w)<2.276)){
    longhuaTrees.push(tree(a+6.417,w,2.138+.223*(j%3),'alley'));
  }
  if(j%2===0&&!connections.some(s=>Math.abs(s-v)<2.819))
    longhuaTrees.push(tree(24.581,v+.074,1.424+.227*(j%3),'inner'));
}
for(const [u,v,r] of [[34.83,-43.9,2.12],[42.9,-51.616,2.418],[39.5,-66.3,1.84],
  [32.67,-71.9,1.798],[31.1,-284.91,2.512],[39.47,-285.37,2.281],[45.45,-283.75,2.326]])
  longhuaTrees.push(tree(u,v,r,'edge'));
export const longhuaGlobes=[-72.44,-90.7,-111.04,-131.962,-153.18,-173.495,-196.418,-222.17,-265.47]
  .map((v,i)=>piece('globe/'+i,25.492,v,.097,.097,3.674));
export const courtPosts=courtCenters.flatMap((v,i)=>[-1,1].map(side=>({
  ...piece('hoop/'+i+'/'+side,courtU,v+side*14.667,.294,.352,3.175),side,station:v,
})));
export const courtFloods=[courtNorth+.207,courtV,courtSouth-.217].flatMap((v,i)=>[-1,1].map(side=>({
  ...piece('flood/'+i+'/'+side,courtU+side*8.748,v,.093,.093,7.144),side,
})));
// Access from the inland walk near the shared baseline. A second gate
// at the opposite end would interrupt the riverside running route.
const rim=courtWest+.069,side=courtEast-.074;
const border=(points:Plan)=>points.map(([u,v])=>tianPoint(u,v));
export const courtFences=[
  border([[rim,courtV-4.431],[rim,courtNorth+.084],[side,courtNorth+.084],
    [side,courtSouth-.084],[rim,courtSouth-.084],[rim,courtV+4.431]]),
  border([[rim,courtV-2.369],[rim,courtV+2.369]]),
];
export function longhuaPaving(t:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>) {
  registerGradedMesh(t,longhuaGround.map(g=>g.face),6);
  const path=bank.map(([p])=>p);
  t.addLowRails([{path,top:bankLevel+1.323,bottom:bankLevel-.19,width:.178}]);
  t.addLowRails(courtFences.map(path=>({path,top:bankLevel+3.846,bottom:bankLevel-.13,width:.098})));
}
