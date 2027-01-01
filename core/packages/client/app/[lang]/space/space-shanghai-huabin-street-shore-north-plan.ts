import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  bridgehead, northLandingCuts, northRailOpening, spanWalkPoint, spanWalkWidth, walkEnds,
} from './space-shanghai-huabin-street-span-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const northLandingKey='huabinLongtengNorthLanding';
type Finish='walk'|'grass'|'paving'|'run';
export type BankSurface={finish:Finish;face:StreetGrade};
export const northGround:BankSurface[]=[];
function fill(finish:Finish,...corners:GradeCorner[]){
  for(const face of grades(...corners))northGround.push({finish,face});
}
// Way 64378279 turns west beside the last two fragments of footway
// 730656915. Keep the running lane on the outside of the footway.
const bend:Plan=[[-4629.6,11964.7],[-4650.6,11997.6],[-4670.7,12023.3]];
const corner:Plan=[[-4610.5,11966.1],bend[0],bend[1]];
function bank(z:number){
  const i=z<=bend[1][1]?1:2,[x,a]=bend[i-1],[u,b]=bend[i];
  return x+(u-x)*(z-a)/(b-a);
}
function west(z:number){
  const toe=walkEnds[1][0];
  if(z>=toe)return spanWalkPoint(1,z,spanWalkWidth);
  return [bridgehead(1,false,z).sidewalk(spanWalkWidth)[0],-.64+.085*Math.min(1,(toe-z)/4),z];
}
export const northWall:GradeCorner[][]=[];
const lip=.672;
function section(z:number){
  const [w,h]=west(z),e=bank(z)-lip;
  const walkY=Math.max(-.517,h);
  const shoreY=z<11997.6?Math.max(-.435,h):h;
  const entry=(x:number,y:number):GradeCorner=>[[x,z],y];
  const coping=(d:number):GradeCorner=>z===bend[0][1]
    ?[offsetPoint(corner,1,d),shoreY]:entry(e+lip-d,shoreY);
  const street=entry(w,h),edge=coping(lip);
  northWall.push([coping(.026),edge]);
  // Run the widening westward into the space freed by the footway.
  // The final turn meets the bridge edge at two distinct stations.
  if(z>northRailOpening[0]) {
    if(z===12011.427)return [street,entry(w+4.665,h),entry(w+10.388,h),edge];
    if(z===12014.7)return [street,entry(w+5.657,h),edge];
    return [street,edge];
  }
  const line=z<=11982.4?-4668+2.2*(11982.4-z)/56.6:-4668+4.2*(z-11982.4)/19;
  const ease=Math.max(0,(11981.2-z)/(11981.2-bend[0][1]));
  const bankShift=1.545*ease*ease;
  // The horizontal width of the running lane grows as it turns onto
  // the bridge. Ease it around the end of the separate footway.
  const turn=Math.max(0,(z-12001.4)/(northRailOpening[0]-12001.4));
  const shoulder=e-(z<11997.6?9.179:z===11997.6?8.892:8.051+.92*turn*turn)-bankShift;
  const stripe=z<11997.6?5.026:z===11997.6?4.467:4.018+.483*turn*turn;
  const start=z<=12001.4?line-1.471:w+(shoulder-w)*.312;
  const end=z<=12001.4?line+1.471:w+(shoulder-w)*.594;
  return [street,entry(start,walkY),entry(end,walkY),entry(shoulder,shoreY),entry(shoulder+stripe,shoreY),edge];
}
const rows=northLandingCuts.map(section);
export const northHead=rows[0];
for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],z=northLandingCuts[i];
  if(z<=northRailOpening[0]){
    const finish:Finish[]=z<=11997.6?['grass','walk','grass','run','paving']:['walk','walk','walk','run','paving'];
    for(let j=0;j<5;j++)fill(finish[j],a[j],a[j+1],b[j+1],b[j]);
  }else if(a.length===6){
    for(let j=0;j<3;j++)fill('walk',a[j],a[j+1],b[0]);
    fill('walk',a[3],b[1],b[0]);
    fill('run',a[3],a[4],b[2],b[1]);
    fill('paving',a[4],a[5],b[3],b[2]);
  }else if(a.length===4){
    fill('walk',a[0],a[1],b[0]);
    fill('run',a[1],a[2],b[1],b[0]);
    fill('paving',a[2],a[3],b[2],b[1]);
  }else if(a.length===3){
    fill('run',a[0],a[1],b[0]);
    fill('paving',a[1],a[2],b[1],b[0]);
  }else fill('paving',a[0],a[1],b[1],b[0]);
}

const [join,outside]=rows[rows.length-1];
const tip:GradeCorner=[[-4671.012,12022.558],join[1]];
fill('paving',outside,tip,join);
northWall.push([[[-4670.727,12023.284],join[1]],tip]);
northWall.push([[[join[0][0]+.058,join[0][1]+.628],join[1]],join]);
const parapet=[...northWall.map(([p])=>p[0]),...northWall.slice().reverse().map(([,q])=>q[0])];
export const northLandingSolids:ShanghaiPolygon[]=[
  {id:northLandingKey+'/rail',kind:'building',height:1.478,points:[...parapet,parapet[0]]},
];
export function northLandingPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  registerGradedMesh(t,northGround.map(({face})=>face),5);
}
