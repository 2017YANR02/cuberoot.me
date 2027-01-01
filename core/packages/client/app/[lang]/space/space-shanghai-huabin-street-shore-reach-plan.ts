import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { bankFixture, type BankObject } from './space-shanghai-huabin-street-shore-garden-plan';
import { northHead, type BankSurface } from './space-shanghai-huabin-street-shore-north-plan';
import {
  bankLevel, bankX, marinaCurb, marinaLeft, marinaRight, reachEnd, reachRun, reachStart, reachWall,
} from './space-shanghai-huabin-street-shore-reach-axis';
import { approachEnds, bridgehead, spanWalkWidth, walkEnds } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

export const reachKey='huabinLongtengReach';
export const reachGround:BankSurface[]=[];
export const reachEdges:StreetGrade[]=[];
const rim=reachWall.map(([,inner])=>inner[0]);
const wall=[...reachWall.map(([outside])=>outside[0]),...rim.slice().reverse()];
export const reachSolids:ShanghaiPolygon[]=[
  {id:reachKey+'/rail',kind:'building',height:1.478,points:[...wall,wall[0]]},
];
function lay(finish:BankSurface['finish'],...corners:GradeCorner[]) {
  for(const face of grades(...corners))reachGround.push({finish,face});
}
const toe=approachEnds.north;
const verge:Plan=marinaCurb.map(([x,z])=>[x+spanWalkWidth,z]);
const walkY=(z:number)=>-.64+.085*Math.min(1,Math.abs(toe-z)/4,Math.max(0,(walkEnds[1][0]-z)/4));
const crossing=[11845.35,11853.12];
const court=[11876.11,11919.7];
const stations=[reachStart,...crossing,...court,rim[1][1],toe-4,toe,toe+4,reachEnd];
for(const track of [marinaCurb,marinaLeft,marinaRight,reachRun]) {
  for(const [,z] of track)if(z>reachStart&&z<reachEnd)stations.push(z);
}
const seafront:Plan=rim.slice(0,3);
function section(z:number) {
  const point=(x:number,y:number):GradeCorner=>[[x,z],y];
  const grade=walkY(z);
  const curb=point(bankX(marinaCurb,z)-.012,grade);
  const avenue:GradeCorner=z<toe?point(bankX(verge,z),grade):[bridgehead(1,false,z).sidewalk(spanWalkWidth),grade];
  const run=bankX(reachRun,z);
  const spread=Math.max(0,(z-11944.4)/(reachEnd-11944.4));
  const profile=z===reachEnd?northHead:[
    avenue,point(bankX(marinaLeft,z),northHead[1][1]),point(bankX(marinaRight,z),northHead[2][1]),
    point(run-1.61-.903*spread,bankLevel),point(run+1.61+.903*spread,bankLevel),
    point(run+5.593+2.939*spread,bankLevel),
  ];
  return {z,curb,profile,wall:point(bankX(seafront,z),bankLevel)};
}
const rows=Array.from(new Set(stations)).sort((a,b)=>a-b).map(section);
export const reachHead=rows[0];
for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],start=a.profile,end=b.profile;
  if(b.z<=toe){
    lay('walk',a.curb,b.curb,end[0],start[0]);
    kerb(reachEdges,-.64,a.curb,b.curb);
  }
  const paved=(a.z>=court[0]&&b.z<=court[1])||(a.z>=crossing[0]&&b.z<=crossing[1]);
  const finishes:BankSurface['finish'][]=[paved?'walk':'grass','walk','grass','run','paving'];
  for(let j=0;j<5;j++)lay(finishes[j],start[j],end[j],end[j+1],start[j+1]);
  lay('grass',start[5],end[5],b.wall,a.wall);
}
// The park projects beyond the southern tip of the path. The last
// triangle follows the bend in 64378279 rather than cutting the water.
lay('grass',northHead[5],reachWall[2][1],rows[rows.length-1].wall);

// White boxes stop at the openings of the two cross paths. The timber
// seats stand behind the row, clear of the riverside footway.
function fixture(name:string,z:number,d:number,w:number,r:number,height:number) {
  const x=bankX(verge,z);
  const angle=Math.atan2(x-bankX(verge,z+.1),.1);
  const point:Point=[x+d,z];
  const y=walkY(z)+(northHead[1][1]-walkY(z))*d/(bankX(marinaLeft,z)-x);
  return bankFixture(reachSolids,reachKey+'/'+name+'/'+z,{point,y,angle},w,r,height);
}
export const reachPlanters:BankObject[]=[];
for(const [first,count] of [[11845.96,1],[11848.89,4],[11876.96,4],[11888.24,8],[11902.01,4],[11913.49,5]]){
  for(let i=0;i<count;i++)reachPlanters.push(fixture('box',first+1.327*i,1.41,.337,.337,.61));
}
export const reachSeats=[11882.51,11908.28].map(z=>fixture('seat',z,3.78,.303,1.192,.464));
export const reachTrees=[11882.51,11908.28].map(z=>fixture('plane',z,1.715,.735,.735,2.326));
export const reachLights=[11843.4,11862.4,11923.41,11947.91].map(z=>fixture('globe',z,2.1,.099,.099,3.497));

// The silver handrail continues down the approach as far as the court.
export const reachFence=[court[1],11944.4,toe-4,toe,toe+4,reachEnd,11977.2,walkEnds[1][0]];
export function reachFenceAt(z:number,h:number):Vec3 {
  const x=z<toe?bankX(verge,z):bridgehead(1,false,z).sidewalk(spanWalkWidth)[0];
  return [x-.03,walkY(z)+h,z];
}
const edge=(d:number):Plan=>reachFence.map(z=>[reachFenceAt(z,0)[0]+d,z]);
const fence=[...edge(-.064),...edge(.064).reverse()];
reachSolids.push({id:reachKey+'/fence',kind:'building',height:1.15,points:[...fence,fence[0]]});

export function reachPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  registerGradedMesh(t,reachGround.map(({face})=>face),5);
}
