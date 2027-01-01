import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  marinaAngle, marinaCuts, marinaDrops, marinaLateral, marinaLip, marinaLocal, marinaPath, marinaPoint, marinaVerge, marinaWalkY,
} from './space-shanghai-huabin-street-marina-axis';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import type { BankSurface } from './space-shanghai-huabin-street-shore-north-plan';
import { bankLevel, bankX, reachWall } from './space-shanghai-huabin-street-shore-reach-axis';
import { reachHead } from './space-shanghai-huabin-street-shore-reach-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const quayKey='huabinLongtengQuay';
export const quayGround:BankSurface[]=[];
export const quayEdges:StreetGrade[]=[];
export const quaySolids:ShanghaiPolygon[]=[];
const coast:Plan=[[-4543.1,11598.4],[-4581.2,11720.7],[-4596.4,11811]];
export const quayWall:GradeCorner[][]=[
  [.026,.672].map((d):GradeCorner=>[offsetPoint(coast,1,d),bankLevel]),reachWall[0],
];
const boundary=[quayWall[0][0][0],quayWall[1][0][0],quayWall[1][1][0],quayWall[0][1][0]];
quaySolids.push({id:quayKey+'/wall',kind:'building',height:1.478,points:[...boundary,boundary[0]]});
const shore=quayWall.map(([,p])=>marinaLocal(p[0]));
export const quayStart=shore[0][1];
const [westPath,eastPath]=marinaPath;
const walkLevel=reachHead.profile[1][1];
const runEnd=marinaLocal(reachHead.profile[3][0]);
export const quayRun:Plan=[[51.816,quayStart],[51.32,-24],[51.683,-11.2],[52.175,-2.1],
  [52.337,7.2],[52.712,21.1],[53.268,37.6],[54.072,49.14],runEnd];
const spur=[[-24.74,-19.33],[-11.13,2.61],[13.86,18.47]];
const plaza=[-5.51,5.21];
const cuts=[quayStart,...marinaDrops,...spur.flat(),...plaza];
for(const track of [marinaLip,marinaVerge,westPath,eastPath,quayRun]){
  for(const [,v] of track)if(v>quayStart&&v<=49.14)cuts.push(v);
}
// The shore, the park path and the riverside promenade have separate
// bearings. Keep the complete skew section at the southern transition.
function section(v:number) {
  const at=(point:Point,y:number):GradeCorner=>[point,y];
  const walk=marinaWalkY(v),run=bankX(quayRun,v);
  return {v,line:[
    at(marinaLateral(marinaLip,v),walk),at(marinaLateral(marinaVerge,v),walk),
    at(marinaLateral(westPath,v),walkLevel),at(marinaLateral(eastPath,v),walkLevel),
    at(marinaPoint(run,v),bankLevel),at(marinaPoint(run+3.156,v),bankLevel),
    at(marinaPoint(run+7.05,v),bankLevel),at(marinaLateral(shore,v),bankLevel),
  ]};
}
const rows=marinaCuts(cuts).map(section);
export const quayHead=rows[0].line;
rows.push({v:shore[1][1],line:[reachHead.curb,...reachHead.profile,reachHead.wall]});
for(let i=1;i<rows.length;i++){
  const {v:a,line:s}=rows[i-1],{v:b,line:t}=rows[i];
  const court=spur.some(([u,v])=>a>=u&&b<=v);
  const river=a>=plaza[0]&&b<=plaza[1];
  const finishes:BankSurface['finish'][]=['walk',court?'walk':'grass','walk',river?'paving':'grass','run','paving','paving'];
  for(let j=0;j<finishes.length;j++){
    for(const face of grades(s[j],t[j],t[j+1],s[j+1]))quayGround.push({finish:finishes[j],face});
  }
  kerb(quayEdges,-.64,s[0],t[0]);
}

function fixture(name:string,u:number,v:number,w:number,d:number,height:number){
  const x=bankX(marinaVerge,v),y=marinaWalkY(v);
  const point=marinaPoint(u,v);
  const top=y+(walkLevel-y)*Math.max(0,(u-x)/(bankX(westPath,v)-x));
  return bankFixture(quaySolids,quayKey+'/'+name+'/'+v,{point,y:top,angle:marinaAngle},w,d,height);
}
// The planters are visible from both directions. Keep a passage through
// the centre wide enough to join the riverside paths.
export const quayPlanters=[-9,-7.68,-6.36,-5.04,-1.81,-.49,.83]
  .map(v=>fixture('box',12.76,v,.337,.337,.61));
export const quayLights=[[20.7,11.61],[23.1,24.38],[28.5,53.72]]
  .map(([u,v])=>fixture('light',u,v,.099,.099,3.497));
export const quayTrees=[[15.84,-13.23],[16.4,6.18],[27.39,-15.27],[25.4,8.16]]
  .map(([u,v])=>fixture('tree',u,v,.735,.735,2.326));

export function quayPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  registerGradedMesh(t,quayGround.map(({face})=>face),5);
}
