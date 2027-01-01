import { between, type Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, registerGradedMesh, streetFooting, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { marinaCuts } from './space-shanghai-huabin-street-marina-axis';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { tianAngle, tianLocal, tianPoint } from './space-shanghai-huabin-street-tian-axis';
import { tianEastEdge } from './space-shanghai-huabin-street-tian-crossing-plan';
import { zhangNorthGate, zhangNorthWall } from './space-shanghai-huabin-street-zhang-north-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const tianPlazaKey='huabinTianyaoqiaoPlaza';
export const tianPlazaSolids:ShanghaiPolygon[]=[];
export const tianPlazaGround:{finish:'field'|'walk'|'paving'|'run'|'slate',face:StreetGrade}[]=[];
const at=(u:number,v:number,y=bankLevel):GradeCorner=>[tianPoint(u,v),y];
const locate=([p]:GradeCorner)=>tianLocal(p);
const cross=(v:number,a:GradeCorner,b:GradeCorner):GradeCorner=>{
  const start=locate(a)[1],end=locate(b)[1],t=(v-start)/(end-start);
  return [between(a[0],b[0],t),a[1]+t*(b[1]-a[1])];
};
const on=(line:GradeCorner[],v:number):GradeCorner=>{
  let i=1;
  while(i<line.length-1&&locate(line[i])[1]<v)i++;
  return cross(v,line[i-1],line[i]);
};
export {cross as tianSection,on as tianStation};
// Join 64378279 at the next two mitres north of the twin bridges.
// Keep the upstream limit just south of 50330793.
const north=-28.62;
const bank:Plan=[[-4350,11248.8],[-4374.6,11289.8],[-4389.2,11309.7],[-4449.6,11374.1]];
const bend=(i:number)=>[.026,.672].map((d):GradeCorner=>[offsetPoint(bank,i,d),bankLevel]);
const a=bend(1),b=bend(2);
export const tianPlazaWall=[a.map((p,i)=>cross(north,p,b[i])),b,zhangNorthWall[0]];
const side=tianPlazaWall.map(([,p])=>p);
const pad=-.555;
const front=(v:number)=>19.108-.068*v;
function row(v:number) {
  const street=on(tianEastEdge,v),[u]=locate(street);
  const height=Math.max(0,Math.min(1,(v+24.19)/5.97,(25.22-v)/6.47));
  const top=bankLevel+.458*height;
  const d=Math.max(0,Math.min(1,(v-37.47)/28.31));
  return [
    street,at(u+1.79,v,pad),at(v<25.22?front(v)+1.514:18.933,v,pad),
    at(v<25.22?front(v)+5.256:24.134,v,top),at(29.054+.316*d,v,top),
    at(32.195+.316*d,v,top),at(36.045+.316*d,v,top),
    at(47.872-1.473*d,v),at(51.308-1.473*d,v),on(side,v),
  ];
}
const cuts=marinaCuts([north,locate(b[1])[1],-24.19,-18.22,-12.18,12.13,18.75,25.22,26.41,29.74,
  37.45,41.59,51.93,55.15,65.78,...tianEastEdge.map(p=>locate(p)[1])]).filter(v=>v>=north&&v<=70);
const rows=cuts.map(row);
export const tianPlazaGate=rows[0];
const [street,left,mark,right,rim,track,water]=zhangNorthGate;
rows.push([street,...[.106,.372,.676].map(t=>cross(locate(street)[1]+(locate(left)[1]-locate(street)[1])*t,street,left)),
  left,mark,right,rim,track,water]);
for(let i=1;i<rows.length;i++){
  const v=(cuts[i-1]+(cuts[i]??75))/2;
  const links=v>26.41&&v<29.74||v>37.45&&v<41.59||v>51.93&&v<55.15;
  for(let j=0;j<9;j++){
    const finish=j===7?'run':j===8?'paving':
      v<25.22&&v> -24.19 ? j>=3&&j<=6?'slate':'walk' :
      j===4?'run':j===5?'paving':links?'walk':'field';
    const prev=rows[i-1],next=rows[i];
    for(const face of grades(prev[j],next[j],next[j+1],prev[j+1]))tianPlazaGround.push({finish,face});
  }
}

function fixture(id:string,u:number,v:number,w:number,d:number,h:number,angle=tianAngle) {
  const point=tianPoint(u,v);
  return bankFixture(tianPlazaSolids,tianPlazaKey+'/'+id,
    {point,angle,y:streetFooting(tianPlazaGround,point)},w,d,h);
}
// Eight piers in each row. The two ends of the darker stone base are
// open so the promenade can also be reached from both signal crossings.
export const tianPorticoAngle=tianAngle+Math.atan(.068);
export const tianColumns=Array.from({length:8},(_,i)=>{
  const v=-17.024+4.927*i,u=front(v);
  return [fixture('front/'+i,u,v,.468,.439,8.016,tianPorticoAngle),
    fixture('back/'+i,u+5.616,v+.382,.468,.439,7.575,tianPorticoAngle)];
});
export const tianWallV=.172;
export const tianWallWidth=.496;
const wallPoint=(d:number)=>tianPoint(front(tianWallV+d)+4.461,tianWallV+d);
export const tianWallCenter=wallPoint(0);
export const tianPlazaBin=fixture('bin',14.249,22.738,.21,.462,1.013);
export const tianPlazaTrees=[
  [16.392,12.387],[43.87,-25.713],[21.285,32.141],[17.854,35.381],[22.611,44.912],
  [17.892,47.635],[20.732,49.513],[19.468,58.866],[25.475,61.613],[23.664,69.361],
  [37.975,31.088],[43.281,35.481],[41.652,32.934],[43.857,47.358],[39.361,63.704],
].map(([u,v],i)=>fixture('tree/'+i,u,v,.573,.588,3.773));
export function tianPlazaPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>) {
  registerGradedMesh(terrain,tianPlazaGround.map(r=>r.face),4);
  const path=side.map(([p])=>p);
  const wall=[-11.49,11.49].map(wallPoint);
  terrain.addLowRails([
    {path,top:bankLevel+1.323,bottom:bankLevel-.191,width:.178},
    {path:wall,bottom:-.562,top:1.091,width:tianWallWidth},
  ]);
}
