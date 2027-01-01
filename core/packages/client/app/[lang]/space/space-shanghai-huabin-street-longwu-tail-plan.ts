import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  longwuCentre, longwuMedianWidth, longwuPoint, longwuRoadEnds, longwuSchoolFront, longwuSchoolTail,
  longwuToe, type LongwuSide,
} from './space-shanghai-huabin-street-longwu-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const tailKey='huabinLongwuTail';
const [[,ramp],[,level],[,end]]=longwuSchoolTail;
const recover=ramp-longwuSchoolFront[2][1];
const foot=-.487,cycle=-.601,street=-.64,datum=-.73,landing=-.6315;
export const tailDecks:{kind:'flags'|'cycle'|'road';face:StreetGrade}[]=[];
export const tailKerbs:StreetGrade[]=[];
export const tailSolids:ShanghaiPolygon[]=[];
export const tailSlopes={level,end};
export const tailMiddle=(side:LongwuSide,z:number):Point=>[longwuCentre(z)[0]+side*longwuMedianWidth(z)/2,z];
type Section=[GradeCorner,GradeCorner];
function band(kind:(typeof tailDecks)[number]['kind'],sections:Section[],walls=false) {
  for(let i=1;i<sections.length;i++) {
    const [a,b]=sections[i-1],[c,d]=sections[i];
    for(const face of grades(a,c,d,b))tailDecks.push({kind,face});
    if(walls) {
      kerb(tailKerbs,-.812,a,c);
      kerb(tailKerbs,-.812,d,b);
    }
  }
}

// The final two OSM segments stop on separate perpendiculars. Retain
// each exact end face, then grade all four paths to the city floor.
for(const {side,outer,inner} of longwuRoadEnds) {
  const section=(z:number,y:number):Section=>{
    const a:GradeCorner=[longwuPoint(side,z,0),y],b:GradeCorner=[tailMiddle(side,z),y];
    return side<0 ? [a,b] : [b,a];
  };
  band('road',[
    side<0 ? [[outer,street],[inner,street]] : [[inner,street],[outer,street]],
    section(level,street),section(end,datum),
  ]);
  const width=side<0?3.55:2.91,depth=side<0?7.51:9.1;
  for(const kind of ['cycle','flags'] as const) {
    const y=kind==='flags'?foot:cycle;
    const left=kind==='flags'?width:-.005,right=kind==='flags'?depth:width;
    const [l,r]=side<0?[right,left]:[left,right];
    const lead=(d:number)=>longwuToe(side,d);
    const top=(d:number)=>longwuPoint(side,lead(d)[1]+recover,d);
    band(kind,[
      [[lead(l),landing],[lead(r),landing]],[[top(l),y],[top(r),y]],
      [[longwuPoint(side,level,l),y],[longwuPoint(side,level,r),y]],
      [[longwuPoint(side,end,l),datum],[longwuPoint(side,end,r),datum]],
    ],kind==='flags');
  }
}

// Leave the existing crossing at grade. The second line of shrubs
// starts beyond the whole painted width and the splayed curb ramps.
const nose=(s:LongwuSide)=>{
  const z=longwuRoadEnds[s<0?0:1].landing[1]+1.448;
  return tailMiddle(s,z);
};
const first=longwuRoadEnds.map(r=>r.landing);
const central=(z:number,y:number):Section=>[[tailMiddle(-1,z),y],[tailMiddle(1,z),y]];
band('road',[[[first[0],landing],[first[1],landing]],[[nose(-1),street],[nose(1),street]]]);
const stop=level-2.247;
export const tailHedge:Plan=[nose(-1),tailMiddle(-1,stop),tailMiddle(1,stop),nose(1)];
tailSolids.push({id:tailKey+'/hedge',kind:'building',height:1.093,points:[...tailHedge,tailHedge[0]]});
band('road',[central(stop,street),central(level,street),central(end,datum)]);
export const tailSeparator={start:12596.116,end:12617.335,inner:.353,outer:.833,count:10};
const {start:a,end:b,inner:i,outer:o}=tailSeparator;
const strip=[longwuPoint(1,a,i),longwuPoint(1,b,i),longwuPoint(1,b,o),longwuPoint(1,a,o)];
tailSolids.push({id:tailKey+'/separator',kind:'building',height:.492,points:[...strip,strip[0]]});
export function tailPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const {face} of tailDecks)registerGrade(t,face);
}
