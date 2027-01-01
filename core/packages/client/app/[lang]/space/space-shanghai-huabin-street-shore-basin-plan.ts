import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  marinaAngle, marinaCuts, marinaLateral, marinaLip, marinaLocal, marinaPoint, marinaVerge,
} from './space-shanghai-huabin-street-marina-axis';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import type { BankSurface } from './space-shanghai-huabin-street-shore-north-plan';
import { quayHead, quayRun, quayStart, quayWall } from './space-shanghai-huabin-street-shore-quay-plan';
import { bankLevel, bankX } from './space-shanghai-huabin-street-shore-reach-axis';
import { spanWalkWidth } from './space-shanghai-huabin-street-span-plan';
import { zhangAxes, zhangEastY } from './space-shanghai-huabin-street-zhang-axis';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

export const basinKey='huabinLongtengBasin';
export const basinGround:BankSurface[]=[];
export const basinEdges:StreetGrade[]=[];
export const basinSolids:ShanghaiPolygon[]=[];
export const basinStart=-232.8;
const extension:Plan=[[-4578,11484.2],[-4597,11533.7]];
const [x,z]=offsetPoint(extension,0,-1);
export const basinLip:Plan=[marinaLocal([x-.012,z]),...marinaLip];
export const basinVerge:Plan=[marinaLocal([x+spanWalkWidth,z]),...marinaVerge];

// Continue the miter of way 64378279 through both sides of the kink.
// The offset into the park leaves the original water polygon clear.
const coast:Plan=[[-4520,11521.6],[-4543.1,11598.4],[-4581.2,11720.7]];
const turn=[.026,.672].map((d):GradeCorner=>[offsetPoint(coast,1,d),bankLevel]);
const head=turn.map((p,i):GradeCorner=>{
  const line=[marinaLocal(offsetPoint(coast,0,i?.672:.026)),marinaLocal(p[0])];
  return [marinaLateral(line,basinStart),bankLevel];
});
export const basinWall=[head,turn,quayWall[0]];
const shore=basinWall.map(row=>marinaLocal(row[1][0]));
const outline=[...basinWall.map(([p])=>p[0]),...basinWall.map(([,p])=>p[0]).reverse()];
basinSolids.push({kind:'building',height:1.478,id:basinKey+'/wall',points:[...outline,outline[0]]});

// The outer surfaces stay parallel to the river. The cross paths in the
// park have independent bearings, notably the oblique link to the pier.
const surveyed:Plan=[
  [64.72,basinStart],[64.43,-226.1],[65.607,-219.8],[67.843,-209],[66.787,-192.25],[65.53,-178.7],
  [64.07,-163.25],[62.53,-142.25],[60.89,-122.68],[59.19,-106.8],[57.28,-92.6],
  [55.77,-77.24],[54.09,-62.74],[52.64,-49.17],[51.865,-42.8],quayRun[0],
];
// The shared eight-metre bridge narrows into a riverside bend. Fit
// through the survey points, tangent to the landing and to the next
// straight, preserving both local extrema and the full runner width.
const slope=(i:number,j:number)=>(surveyed[j][0]-surveyed[i][0])/(surveyed[j][1]-surveyed[i][1]);
const tangent=[0,0,slope(1,3),0,slope(4,5)];
export const basinRun:Plan=[surveyed[0]];
for(let i=1;i<tangent.length;i++){
  const [u,a]=surveyed[i-1],[w,b]=surveyed[i],length=b-a;
  // Bound the heading change per chord. The derivative of the slope
  // is linear, so its absolute maximum is at one of the endpoints.
  const l=tangent[i-1],r=tangent[i],m=6*slope(i-1,i);
  const turn=Math.max(Math.abs(m-4*l-2*r),Math.abs(2*l+4*r-m));
  const n=Math.ceil(Math.max(length/1.8,turn/.046));
  for(let j=1;j<n;j++){
    const t=j/n,g=1-t;
    const x=u+(w-u)*t*t*(1+2*g)+length*t*g*(g*l-t*r);
    basinRun.push([x,a+length*t]);
  }
  basinRun.push(surveyed[i]);
}
basinRun.push(...surveyed.slice(tangent.length));
export const basinTrack=3.156,basinWidth=7.05;
export const basinY=quayHead[2][1];
type Cover=BankSurface['finish'];
type Section=[Cover,Cover,Cover];
type Row={left:number;west:Point;east:Point;right:number;cover:Section};
const lawn:Section=['grass','grass','grass'],alley:Section=['grass','walk','grass'];
const cross:Section=['walk','walk','walk'],street:Section=['walk','walk','grass'],river:Section=['grass','walk','walk'];
const tract=(v:number,cover=lawn):Row=>({left:v,west:[23.343,v],east:[55.64,v],right:v,cover});
const path=(v:number,u:number,cover=alley,left=v,right=v):Row=>({
  left,west:[u-1.47,v],east:[u+1.47,v],right,cover,
});
// Each section spans the verge, park path and red lane. A path
// never sits on a second, coplanar grass surface.
const courtFront=tract(-184.14,alley),courtBack=tract(-169.34,alley);
const entry:Row={left:-144.448,west:[32.233,-132.71],east:[35.173,-131.445],right:-120.52,cover:cross};
const exit:Row={left:-131.87,west:[32.333,-126.71],east:[35.273,-125.445],right:-114.52,cover:alley};
export const basinDrive=[entry.left,exit.left] as const;
const apron=[entry.left-2.41,exit.left+2.41];
const rows:Row[]=[
  tract(basinStart),tract(-221.745,alley),courtFront,courtBack,tract(-158.92),entry,exit,
  path(-109.33,33.38),path(-94.26,32.124),path(-82.7,33.54),
  path(-71.92,35.02,street,-70.73),path(-68.83,35.177,alley,-67.64),
  path(-58.87,35.658,street,-59.98),path(-55.63,35.887,alley,-56.74),
  path(-44.12,37.104,river,-44.12,-53.716),path(-40.513,37.754,alley,-40.513,-50.109),
  {left:quayStart,west:marinaLocal(quayHead[2][0]),east:marinaLocal(quayHead[3][0]),right:quayStart,cover:alley},
];
export const basinPath:Plan=rows.slice(rows.indexOf(entry)).map(({west,east})=>between(west,east,.5));
const avenuePath=rows.slice(rows.indexOf(exit),rows.findIndex(row=>row.cover===street)+1);
function strip(r:GradeCorner[],f:number):GradeCorner {
  return [between(r[1][0],r[2][0],f),r[1][1]+(r[2][1]-r[1][1])*f];
}
function profile(a:Row,b:Row,t:number):GradeCorner[] {
  const v=a.left+(b.left-a.left)*t,u=a.right+(b.right-a.right)*t;
  const rise=Math.max(0,Math.min(1,Math.max(entry.left-v,v-exit.left)/2.41));
  const verge=(axis:Plan):GradeCorner=>[marinaLateral(axis,v),zhangEastY(v)-(axis===basinLip?.065*(1-rise):0)];
  const inner=(p:Point,q:Point):GradeCorner=>[marinaPoint(...between(p,q,t)),basinY];
  const river=(d:number):GradeCorner=>[marinaLateral(basinRun,u,d),bankLevel];
  return [verge(basinLip),verge(basinVerge),inner(a.west,b.west),inner(a.east,b.east),
    river(0),river(basinTrack),river(basinWidth),[marinaLateral(shore,u),bankLevel]];
}
export const basinHead=profile(rows[0],rows[1],0);
// Cut at each actual change of direction on either side. The same
// triangles provide render surfaces, on-foot elevations and wheel heights.
const cuts=(axis:Plan,a:number,b:number)=>axis.map(([,v])=>(v-a)/(b-a)).filter(n=>n>0&&n<1);
for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  const samples=marinaCuts([0,1,...cuts(basinLip,a.left,b.left),...cuts(basinVerge,a.left,b.left),
    ...[...apron,zhangAxes[1].bike.end].filter(v=>v>a.left&&v<b.left).map(v=>(v-a.left)/(b.left-a.left)),
    ...cuts(shore,a.right,b.right),...cuts(basinRun,a.right,b.right)]);
  const finishes:Cover[]=['walk',...a.cover,'run','paving','paving'];
  let s=profile(a,b,0);
  for(const step of samples.slice(1)){
    const t=i+1===rows.length&&step===1?quayHead:profile(a,b,step);
    for(const [j,finish] of finishes.entries()){
      if(j!==1){
        for(const face of grades(s[j],t[j],t[j+1],s[j+1]))basinGround.push({finish,face});
        continue;
      }
      // The wider paving directly in front of the door ends at the
      // roadside hedge. A narrower walk serves benches further south.
      const bands=[0,.145,.413,.53,1];
      for(let k=1;k<bands.length;k++){
        const l=bands[k-1],r=bands[k];
        const door=(a===courtFront&&k>1)||(a.left>=courtBack.left&&a.left<entry.left&&k===2);
        const path=door||(avenuePath.includes(a)&&k===3);
        const faces=grades(strip(s,l),strip(t,l),strip(t,r),strip(s,r));
        for(const face of faces)basinGround.push({finish:path?'walk':finish,face});
      }
    }
    kerb(basinEdges,-.64,s[0],t[0]);
    s=t;
  }
}
const back=(v:number,d=0)=>marinaLateral(basinVerge,v,d);
const walkY=quayHead[0][1];
export const basinFence=marinaCuts([basinStart,zhangAxes[1].bike.end,...basinVerge.map(([,v])=>v)
  .filter(v=>v>basinStart&&v<entry.left),entry.left-.24]);
export function basinFenceAt(v:number,h:number):Vec3 {
  const [x,z]=back(v);
  return [x,zhangEastY(v)+h,z];
}
const railEdge=(d:number)=>basinFence.map(v=>back(v,d));
const rail=[...railEdge(-.066),...railEdge(.066).reverse()];
basinSolids.push({id:basinKey+'/rail',kind:'building',height:1.14,points:[...rail,rail[0]]});

const walkStart:Plan=rows.map(row=>row.west);
export const basinAlley:Plan=avenuePath.map(row=>marinaLocal(between(back(row.left),marinaPoint(...row.west),.4715)));
function fixture(name:string,u:number,v:number,w:number,d:number,height:number){
  const start=bankX(basinVerge,v);
  const y=walkY+(basinY-walkY)*(u-start)/(bankX(walkStart,v)-start);
  return bankFixture(basinSolids,basinKey+'/'+name+'/'+v,{point:marinaPoint(u,v),angle:marinaAngle,y},w,d,height);
}
export const basinPlanters=[-142.168,-140.79,-135.507,-134.142,-132.777,-131.412]
  .map(v=>fixture('box',13.76,v,.337,.337,.61));
export const basinLights=[[18.78,-212.25],[17.32,-180.47],[20.53,-162.3],[23.07,-124.63],[23.84,-101.5],[25.16,-76.46]]
  .map(([u,v])=>fixture('globe',u,v,.099,.099,3.497));
export const basinSeats=[[23.53,-118.76],[23.36,-89.45],[25.27,-80.21]]
  .map(([u,v])=>fixture('seat',u,v,.303,1.192,.464));

export function basinPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  registerGradedMesh(t,basinGround.map(({face})=>face),5);
}
