import type { Point } from './space-shanghai-block';
import { avenueStart, avenueWalk, avenueWalkY } from './space-shanghai-huabin-street-avenue-axis';
import { avenueSections } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, registerGradedMesh, stitchGrades, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { lodgeLevel, lodgeLocal, lodgePoint } from './space-shanghai-huabin-street-shore-lodge-plan';
import { parkHead, parkWestZ } from './space-shanghai-huabin-street-shore-park-plan';
import {
  inletCapWidth, inletCorner, parkNorthZ, shoreBack, shoreCuts, shoreGrade, shoreStart,
} from './space-shanghai-huabin-street-shore-plan';
import { spanWalkSections } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const lodgeSquareKey='huabinLongtengLodgeSquare';
type Finish='grass'|'plaza'|'stone'|'walk';
export const lodgeSquare:{face:StreetGrade;finish:Finish}[]=[];
function lay(finish:Finish,...corners:GradeCorner[]) {
  for(const face of grades(...corners))lodgeSquare.push({finish,face});
}

// Join the actual straight chords of the bridgehead and the waterfront.
// Keep the small dropped kerb between them at the service crossing.
function section(line:GradeCorner[],station:number,axis:(p:Point)=>number):GradeCorner {
  let i=1;
  while(i<line.length-1&&axis(line[i][0])<station)i++;
  const [[x,z],y]=line[i-1],[[u,v],h]=line[i];
  const a=axis(line[i-1][0]),b=axis(line[i][0]);
  const t=(station-a)/(b-a);
  return [[x+t*(u-x),z+t*(v-z)],y+t*(h-y)];
}
const west=spanWalkSections(1,true).concat(avenueSections(avenueStart,parkWestZ,avenueStart+4).slice(1))
  .map((z):GradeCorner=>[avenueWalk(1,z),avenueWalkY(z)]);
const east=shoreCuts.filter(z=>z<=parkNorthZ).map((z):GradeCorner=>[shoreBack(z),shoreGrade(z)]);
const begin=section(west,shoreStart,p=>p[1]),end=east[0],turn=inletCorner[0]-inletCapWidth;
const crossfall=(end[1]-begin[1])/(end[0][0]-begin[0][0]);
const corner:GradeCorner=[[turn,shoreStart],begin[1]+crossfall*(turn-begin[0][0])];
export const lodgeHead:GradeCorner[]=[begin,corner,end];
const station=(p:Point)=>lodgeLocal(p)[1];
const across=([p]:GradeCorner)=>lodgeLocal(p)[0];
const first=-9.938,last=74.39;
const bends=[...west,...east].map(([p])=>station(p)).filter(v=>v>first&&v<last);
const sections=[first,-6.902,-.89,8.5,12.797,14.435,15.733,18.318,23.81,27.219,
  33.331,37.849,40.117,45.138,51.253,55.586,57.983,61.312,64.583,69.163,
  71.83,72.894,last,...bends].sort((a,b)=>a-b);

function stationRow(v:number) {
  const a=section(west,v,station),b=section(east,v,station);
  const l=across(a),r=across(b);
  // The triangular planted bed behind the angled south gable widens
  // under the mature trees, then tapers into the pump-track approach.
  const seat=v<=55.586 ? -7.31 : v<58.01 ? .816 : v<64 ? 2.423 : v<69.71 ? 3.501 : -8.29;
  const left=(u:number):GradeCorner=>[lodgePoint(u,v),a[1]+(lodgeLevel-a[1])*(u-l)/(seat-l)];
  const right=(u:number):GradeCorner=>[lodgePoint(u,v),lodgeLevel+(b[1]-lodgeLevel)*(u-10.617)/(r-10.617)];
  const inlet=v<12.8?(v< -6.94?14.478:11.436):v<27.25?16.204:v<37.85?13.311:11.086;
  const verge=v<-.89?Math.min(23.761,r-.897):v<8.6?r-1.247:v<24?r-1.246:r-.378;
  return [left(l+.135),left(-14.285),left(-11.642),left(seat),right(10.617),right(inlet),right(verge),right(r-.112)];
}
function finish(v:number,i:number):Finish {
  if(i===0)return (v>14.435&&v<18.318)||v>71.83?'walk':'grass';
  if(i===1)return 'walk';
  if(i===2&&v>55.586&&v<71.83)return 'grass';
  if(i<4)return 'plaza';
  if(i===5&&(v<12.797||(v>15.733&&v<27.219)||(v>37.849&&v<72.894)))return 'grass';
  return 'stone';
}
const rows=sections.map(stationRow);
for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],v=(sections[i-1]+sections[i])*.5;
  for(let j=0;j+1<a.length;j++)lay(finish(v,j),a[j],b[j],b[j+1],a[j+1]);
}

// Keep the two original outer chords intact. The inner edge can have
// as many short sections as the planting beds need without T-junctions.
const road=[begin,...west.filter(([p])=>p[1]>shoreStart)];
const returnEdge=road.slice(1).filter(([p])=>station(p)<first)
  .map(([[x,z],y]):GradeCorner=>[[x+.135,z],y+.001]);
for(const face of stitchGrades(road,[...returnEdge,...rows.map(r=>r[0])]))lodgeSquare.push({finish:'walk',face});
for(const face of stitchGrades(east,rows.map(r=>r[r.length-1])))lodgeSquare.push({finish:'stone',face});

// Fan out towards the canal mouth without cutting across its bank.
const top=[begin,...returnEdge,...rows[0],end,corner];
const centre:GradeCorner=[lodgePoint(-8.019,-13.463),-.49];
for(let i=0;i<top.length;i++)lay('plaza',centre,top[i],top[(i+1)%top.length]);

const bottom=rows[rows.length-1];
for(let i=0,j=0;i+1<bottom.length||j+1<parkHead.length;){
  const next=j+1===parkHead.length||(i+1<bottom.length&&across(bottom[i+1])<across(parkHead[j+1]));
  lay('stone',bottom[i],parkHead[j],next?bottom[++i]:parkHead[++j]);
}

export function lodgeSquarePaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  registerGradedMesh(t,lodgeSquare.map(({face})=>face),4);
}
