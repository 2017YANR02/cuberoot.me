import type { Plan } from './space-shanghai-block';
import { grades, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { parkDatum, parkPoint } from './space-shanghai-huabin-street-shore-park-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const pumpKey='huabinLongtengPump';
// Guide polygons, in the same local coordinates as the red playground.
// Use a periodic cubic spline so the banks meet without a tangent break.
const curves:Plan[]=[
  [
    [-3.91,3.05],[.52,5.01],[4.41,8.02],[4.85,12.33],[5.47,16.78],[2.97,20.51],
    [-1.65,21.16],[-4.57,18.93],[-5.67,14.42],[-7.53,10.74],[-7.25,6.56],
  ],
  [
    [.42,24.57],[3.98,26.24],[3.53,31.25],[3.19,35.12],[1.71,39.32],[.62,43.31],
    [1.27,48.59],[.27,52.39],[-3.31,53.27],[-6.34,51.21],[-6.12,44.27],
    [-4.99,39.47],[-3.97,34.61],[-2.92,30.65],[-2.46,26.09],
  ],
];
const asphaltWidth=1.344;
const section=[-1.98,-1.635,-asphaltWidth,-1.263,-.983,-.542,0,.542,.983,1.263,asphaltWidth,1.657,2.055];
type PumpFinish='shoulder'|'edge'|'shadow'|'matte'|'grain'|'wear'|'crown'|'lip';
export interface PumpDetail {
  base:StreetGrade[];
  finishes:Map<StreetGrade,PumpFinish>;
  grass:GradeCorner[];
}
function frame([a,b,c,d]:Plan,t:number) {
  const m=1-t,n=t*t,q=t*t*t;
  const blend=(j:number)=>{
    const A=a[j],B=b[j],C=c[j],D=d[j];
    return [
      (A*m*m*m+B*(4-6*n+3*q)+C*(1+3*t+3*n-3*q)+D*q)/6,
      (-A*m*m+B*(-4*t+3*n)+C*(1+2*t-3*n)+D*n)/2,
      A*m+B*(-2+3*t)+C*(1-3*t)+D*t,
    ];
  };
  const [u,x,xx]=blend(0),[v,z,zz]=blend(1),r=Math.hypot(x,z);
  return {u,v,du:z/r,dv:-x/r,curvature:(x*zz-z*xx)/(r*r*r),distance:0};
}
function survey(points:Plan) {
  const n=points.length,rows:ReturnType<typeof frame>[]=[];
  for(let i=0;i<n;i++){
    const span=[-1,0,1,2].map(k=>points[(i+k+n)%n]);
    const [,a,b]=span,steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.36);
    for(let j=0;j<steps;j++)rows.push(frame(span,j/steps));
  }
  let length=0;
  for(let i=0;i<rows.length;i++){
    const a=rows[i],b=rows[(i+1)%rows.length];
    a.distance=length;
    length+=Math.hypot(b.u-a.u,b.v-a.v);
  }
  return {rows,length};
}
function ease(t:number) {
  const f=Math.max(0,Math.min(1,t));
  return f*f*(3-2*f);
}
const level=(u:number,v:number,h:number):GradeCorner=>[parkPoint(u,v),parkDatum+h];
type Access={end:GradeCorner;u:number};
// The full mesh uses short chords to follow the rollers. A flat course
// below it keeps the two loops legible after subpixel faces are removed.
function wearingBase(base:StreetGrade[],rows:ReturnType<typeof frame>[],south:boolean) {
  // Start beside the low saddle and share the first outward edge with it.
  const error=({u,v,du,dv}:ReturnType<typeof frame>)=>Math.hypot(
    u+1.069*du-(south?-1.1:1.01),v+1.069*dv-(south?24.34:21.73));
  const lead=rows.reduce((a,row,i)=>error(row)<error(rows[a])?i:a,0);
  const count=Math.floor(rows.length/5);
  const strips=Array.from({length:count},(_,i)=>{
    const {u,v,du,dv}=rows[(lead+Math.round(i*rows.length/count))%rows.length];
    return [-1.069,1.069].map(r=>level(u+r*du,v+r*dv,.019));
  });
  for(let i=0;i<count;i++){
    const a=strips[i],b=strips[(i+1)%count];
    base.push(...grades(a[0],b[0],b[1],a[1]));
  }
  return [strips[0][1],strips[1][1]];
}
function loop(points:Plan,south:boolean,track:StreetGrade[],shoulder:StreetGrade[],detail?:PumpDetail) {
  const {rows,length}=survey(points),n=rows.length;
  const mouth=detail&&wearingBase(detail.base,rows,south);
  const around=(i:number)=>rows[(i+n)%n];
  const turns=rows.map((r,i)=>ease((around(i-2).curvature+2*r.curvature+around(i+2).curvature)/1.13));
  const distanceTo=(d:number,target:number)=>Math.min(Math.abs(d-target),length-Math.abs(d-target));
  const dip=(d:number)=>distanceTo(d,south?length-.342:24.689);
  const gate=(d:number)=>south?distanceTo(d,34.45):Infinity;
  const exit=(d:number)=>dip(d)<1.321?1:gate(d)<1.221?2:0;
  const link:Access[]=[],apron:GradeCorner[]=[];
  const profiles=rows.map(({u,v,du,dv,distance:d},i)=>{
    const bank=turns[i],wave=.5-.5*Math.cos(Math.PI*2*d*(south?10:7)/length);
    const rise=.116+.207*bank+(south ? .446 : .363)*(1-.67*bank)*wave;
    // Keep both approaches to the saddle low. At the south-west mouth
    // the bank drops again to join the walk to Longteng Avenue.
    const pass=exit(d),open=ease((Math.min(dip(d),gate(d))-1.28)/3.63);
    const cut=pass&&exit(around(i-1).distance)&&exit(around(i+1).distance);
    const profile=section.map(lateral=>{
      const w=Math.min(asphaltWidth,Math.abs(lateral)),outside=lateral>0;
      const slope=outside ? .14*w+.181*w*w : -.147*w;
      const high=.051+open*(rise+slope*bank-.051);
      const taper=(Math.abs(lateral)-asphaltWidth)/(outside ? .711 : .636);
      const height=high+(outside&&cut ? .051-high : -high)*ease(taper);
      return level(u+lateral*du,v+lateral*dv,height);
    });
    const end=profile[profile.length-1];
    if(pass===1)link.push({end,u:u+du*section[section.length-1]});
    if(pass===2)apron.push(end);
    return profile;
  });
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=profiles[i],b=profiles[j];
    const access=exit(rows[i].distance)&&exit(rows[j].distance);
    for(let k=1;k<section.length;k++){
      const offset=(section[k-1]+section[k])*.5,w=Math.abs(offset);
      const verge=offset< -asphaltWidth||offset>asphaltWidth&&!access;
      const faces=grades(a[k-1],b[k-1],b[k],a[k]);
      (verge?shoulder:track).push(...faces);
      if(!detail)continue;
      if(verge&&i%3===1&&(k===2||k===section.length-2))detail.grass.push(a[k===2?1:k]);
      // Let the coarser shoulders, worn line and exposed crests follow the
      // actual grades. No painted direction arrows or raised kerb on the run.
      const ridge=.25*(a[k-1][1]+b[k-1][1]+b[k][1]+a[k][1])-parkDatum;
      const wear=(Math.min(.556,ridge)-.251)*1.46+(w<.73 ? .094 : w>.97 ? -.092 : 0);
      const finish:PumpFinish=verge ? (w>1.66?'shoulder':'edge')
        :w>1.263&&(!access||offset<0)?'lip'
        :w>asphaltWidth?'shadow'
        :wear<-.192?'shadow':wear<-.031?'matte':wear<.141?'grain':wear<.337?'wear':'crown';
      for(const face of faces)detail.finishes.set(face,finish);
    }
  }
  if(south){
    apron.push(level(-13.872,54.26,0),level(-13.872,58.57,0));
    const centre=level(-10.13,55.06,.049);
    for(let i=0;i<apron.length;i++)track.push(...grades(centre,apron[i],apron[(i+1)%apron.length]));
  }
  return {link:link.sort((a,b)=>a.u-b.u),mouth};
}
export function pumpTrack(detail?:PumpDetail) {
  const track:StreetGrade[]=[],shoulder:StreetGrade[]=[];
  const [{link:a,mouth:north},{link:b,mouth:south}]=curves.map((points,i)=>loop(points,i===1,track,shoulder,detail));
  // Use the bank vertices themselves as the two sides of the saddle.
  for(let i=0,j=0;i+1<a.length||j+1<b.length;){
    const next=j+1===b.length||i+1<a.length&&a[i+1].u<b[j+1].u;
    track.push(...grades(a[i].end,b[j].end,next?a[++i].end:b[++j].end));
  }
  if(detail&&north&&south)detail.base.push(...grades(...north,...south));
  return {track,shoulder};
}
export function pumpPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  const {track,shoulder}=pumpTrack();
  registerGradedMesh(terrain,[...track,...shoulder]);
}
