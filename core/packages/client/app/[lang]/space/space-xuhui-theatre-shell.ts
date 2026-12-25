import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { offset } from './space-xuhui-kit';
import { mix, plaza } from './space-xuhui-survey';

// West Bund Grand Theatre. The municipal base map has a simplified 12 m
// block. The six bowed frontages and levels below are estimated in metres
// from SHL's level 1 plan and section, aligned to the river-side corners.
// u increases to an observer's right on each elevation; d is positive out.
export const centre:Point=[206.4,187.6];
export const rotation=-.149;
export const stagePoint=(x:number,z:number) => offset(...centre,rotation,x,z);
const outline:Plan=[
  [36.5,-38.48],[-6.69,-50],[-41.25,-32.3],[-43.64,38.07],
  [-.8,51.37],[34.32,42.38],
];
const shoulders:Plan=[
  [13.46,-39.66],[-20.68,-36.5],[-24.42,4.42],[-21.4,38.1],[16.7,40.2],[27.88,1.74],
];
const bays=[26,24,44,26,22,50];
const pitch=.4;
const unit=(x:number,z:number):Point=>{
  const length=Math.hypot(x,z);
  return [x/length,z/length];
};
const bisect=(a:Point,b:Point):Point=>{
  const den=1+a[0]*b[0]+a[1]*b[1];
  return [(a[0]+b[0])/den,(a[1]+b[1])/den];
};

// The same curve drives the curtain wall, balustrade and structural backing.
// Miter the ends to carry recesses continuously across the sharp tips.
export function perimeter(upper=false) {
  const warp=([x,z]:Point)=>upper?stagePoint(.73*x,.645*z-12.25):stagePoint(x,z);
  const corners=outline.map(warp), controls=shoulders.map(warp);
  return corners.map(([x,z],i)=>{
    const [qx,qz]=controls[i],[ex,ez]=corners[(i+1)%6];
    const [lx,lz]=controls[(i+5)%6],[rx,rz]=controls[(i+1)%6];
    const count=upper?Math.round(bays[i]*.74):bays[i];
    const length=(Math.hypot(qx-x,qz-z)+Math.hypot(ex-qx,ez-qz))*.986;
    const dir=(u:number):Point=>unit(mix(qx-x,ex-qx,u/count),mix(qz-z,ez-qz,u/count));
    const start=bisect(dir(0),unit(x-lx,z-lz));
    const end=bisect(dir(count),unit(rx-ex,rz-ez));
    const at=(u:number,h:number,d=0):Vec3=>{
      const t=u/count,s=1-t;
      const [dx,dz]=dir(u);
      const e=Math.max(0,1-Math.min(u,count-u)/6);
      const [ax,az]=u<count/2?start:end;
      return [s*s*x+2*s*t*qx+t*t*ex-d*mix(dz,az,e),h+plaza,
              s*s*z+2*s*t*qz+t*t*ez+d*mix(dx,ax,e)];
    };
    const point=(u:number,d=0):Point=>{const [px,,pz]=at(u,0,d);return [px,pz];};
    const angle=(u:number)=>{const [dx,dz]=dir(u);return Math.atan2(dz,dx);};
    return {count,at,point,angle,length,face:i};
  });
}
export type Side=ReturnType<typeof perimeter>[number];
type Kind='foyer'|'terrace'|'office'|'shutter'|'hall'|'screen';
export type Opening={
  kind:Kind; start:number; end:number; low:number; high:number;
};
function bay(kind:Kind,start:number,end:number,low:number,high:number):Opening {
  return {kind,start,end,low:pitch*low,high:pitch*high};
}

// The river slot wraps the SE point. The higher service window wraps the N
// point, but its companion is one level lower and stops short of the corner.
export const glazing:Opening[][]=[
  [bay('shutter',8,24,0,13),bay('office',5,22,28,35),bay('office',13,26,39,46)],
  [bay('office',0,14,39,46)],
  [bay('foyer',9,44,0,15),bay('office',4,22,39,46)],
  [bay('foyer',0,26,0,15),bay('screen',0,13,34,59)],
  [bay('foyer',14,22,0,15),bay('terrace',5,22,24,33)],
  [bay('foyer',0,39,0,15),bay('terrace',0,21,24,33),bay('hall',31,47,20,46)],
];

export function ribbon(p:Plot,s:Side,k:string,a:number,b:number,
    h0:number,h1:number,d0:number,d1=d0){
  const n=Math.ceil(b-a);
  for(let i=0;i<n;i++){
    const u=mix(a,b,i/n),v=mix(a,b,(i+1)/n);
    p.quad(k,s.at(u,h0,d0),s.at(v,h0,d0),s.at(v,h1,d1),s.at(u,h1,d1));
  }
}

export function cladding(p:Plot,s:Side,upper=false){
  const {count,at}=s, openings=upper?[]:glazing[s.face];
  const rowCount=upper?12:59;
  const y0=upper?23.34:0;
  const visible=(i:number,r:number)=>!openings.some(o=>i>=o.start&&i<o.end&&
    pitch*(r+.5)>=o.low&&pitch*(r+.5)<o.high);
  // The joints *fill* the narrow gaps, with no overlapping back plane.
  // This keeps shallow incidence and long lenses free of depth fighting.
  for(let i=0;i<count;i++){
    let start=0;
    for(let j=0;j<=rowCount;j++){
      if(j<rowCount&&visible(i,j))continue;
      if(start<j)ribbon(p,s,'joint',i,i+.009,y0+start*pitch,y0+j*pitch,.012);
      start=j+1;
    }
  }
  let previous=-1;
  for(let row=0;row<rowCount;row++){
    let end=0,depth=0;
    const base=y0+row*pitch,bottom=base+.012,top=base+pitch;
    // SHL's lower courses carry the most continuous fins. The ripples break
    // into short isolated crests near the fly tower, leaving flat fields.
    const wave=row<22?.51:row<33?.34:.107;
    for(let i=0;i<count;i++){
      if(!visible(i,row)){end=0;continue;}
      if(!upper&&i>=end&&i!==previous&&p.random()<wave) {
        end=Math.min(count,i+2+Math.floor(p.random()*4));
        for(let j=i+1;j<end;j++)if(!visible(j,row))end=j;
        depth=.111+p.random()*.094;
        previous=i;
      }
      const a=i+.009,b=i+1;
      ribbon(p,s,'joint',a,b,base,bottom,.012);
      const material=p.random()<.8?'gfrc':'warm-gfrc';
      if(i>=end){
        ribbon(p,s,material,a,b,bottom,top,.012);
        continue;
      }
      // Pressed wedge with an upturned leading edge and a shaded underside.
      const y=bottom+.126;
      ribbon(p,s,'return',a,b,bottom,y,.012,depth);
      ribbon(p,s,material,a,b,y,top,depth,.012);
      p.tri('joint',at(a,bottom,.012),at(a,y,depth),at(a,top,.012));
      p.tri('joint',at(b,bottom,.012),at(b,top,.012),at(b,y,depth));
    }
  }
  const h=y0+pitch*rowCount;
  ribbon(p,s,'gfrc',0,count,h,h,.026,-.305);
  ribbon(p,s,'joint',0,count,h,h-1.08,-.305);
  ribbon(p,s,'zinc',0,count,h+.016,h+.016,.051,-.333);
  ribbon(p,s,'zinc',0,count,h-.048,h+.016,.051);
}

