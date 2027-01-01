import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { landing } from './space-shanghai-banks31-nanmatou-docks';
import { curvedSign, signs } from './space-shanghai-banks31-jiangnan-kit';
import { arcadeSeats, eastAwning, galleryBack, galleryDepth, galleryLeft, galleryWidth, pierArcade, pierHouses, pierVault,
  pierWestHall, pierWorkshop, westAwning } from './space-shanghai-banks31-jiangnan-quay-plan';

type Pier=ReturnType<typeof landing>;
type Building=typeof pierWestHall;

function wing(k:Pier,{x,z,w,d,h}:Building) {
  const {m,box,face}=k;
  k.footing(x,z,w,d,h-.286);
  box(m.trim,x,z,h-.201,w+.296,d+.278,.185);
  box(m.deck,x,z,h-.067,w-.362,d-.381,.092);
  for(const s of signs) {
    box(m.white,x,z+s*(d/2-.081),h-.072,w+.093,.197,.305);
    box(m.white,x+s*(w/2-.093),z,h-.074,.201,d-.296,.318);
    for(const front of [true,false]) {
      const span=front?w:d;
      const f=front?face(x+s*w/2,z+s*d/2,x-s*w/2,z+s*d/2)
        :face(x+s*w/2,z-s*d/2,x+s*w/2,z+s*d/2);
      const n=Math.round(span/3.724),step=span/n;
      for(let j=0;j<n;j++) {
        const u=step*(j-(n-1)/2);
        const a=u-step*.391,b=u+step*.391;
        const threshold=front&&s<0&&j===Math.floor(n/2) ? .132 : 1.282;
        sheet(m.glass,f,threshold,h-1.251,a,b,.036);
        for(const v of [a,u,b])m.trim.strut(f(v,threshold,.076),f(v,h-1.187,.076),.087);
        for(const v of [threshold,3.317,h-1.187])m.trim.strut(f(a,v,.091),f(b,v,.091),.083);
        m.white.strut(f(a-.198,.007,.12),f(a-.198,h-.287,.12),.274,4,.317);
        if(s<0&&j%2===0)m.light.strut(f(a,h-1.049,.111),f(b,h-1.049,.111),.048);
      }
    }
  }
}

function awnings(k:Pier,{x,z,w,d,h:low,feet}:typeof eastAwning) {
  const {m,box,frame}=k;
  box(m.deck,x,z,low,w,d,.151);
  box(m.white,x,z-d/2,low-.064,w+.147,.156,.232);
  const count=feet.length-1;
  for(let j=0;j<=count;j++) {
    const {x:u}=feet[j];
    m.white.strut(frame(u,-.117,z-d/2),frame(u,low,z-d/2),feet[j].w);
    m.trim.strut(frame(u,low-.938,z-d/2),frame(u,low-.073,z-d/2+.963),.089);
    if(j<count)box(m.light,u+w/(2*count),z,low-.123,w/count-.446,.117,.084);
  }
}

function sign(k:Pier,f:Face,font:Font,text:string) {
  const {m}=k;
  sheet(m.deck,f,3.396,4.676,-2.413,2.413,.141);
  for(const y of [3.359,4.703])m.trim.strut(f(-2.44,y,.157),f(2.44,y,.157),.103);
  curvedSign(m.white,(u,y)=>f(u,y,.171),font,text,0,4.039,1.661,.768,.056);
}

// The open middle of the eastern arcade is visible between the two
// flat roofs. Leave the river side of each arch passable.
// https://mt1.google.com/vt/lyrs=s&x=439064&y=214285&z=19
export function eastPortico(k:Pier,font:Font) {
  const {m,box,face,frame}=k;
  const [east,west,wall]=pierHouses;
  wing(k,east);
  wing(k,west);
  k.footing(wall.x,wall.z,wall.w,wall.d,wall.h);
  const f=face(galleryLeft,galleryDepth,galleryLeft+galleryWidth,galleryDepth);
  const w=galleryWidth/9;
  const far=galleryBack-.257;
  for(const {x,z,w,d,h} of pierArcade) {
    box(m.white,x,z,(h-.147)/2,w,d,h+.147);
    box(m.trim,x,z,.324,w+.137,d+.136,.742);
    m.white.strut(frame(x,4.844,z),frame(x,4.844,far),.181,4,.288);
    m.trim.strut(frame(x,3.733,z),frame(x,4.866,z+1.341),.124);
    m.trim.strut(frame(x,4.821,far-1.444),frame(x,3.717,far),.142);
  }
  for(let j=0;j<9;j++) {
    const u=(j-4)*w,r=(w-.483)/2;
    const centre=galleryLeft+(j+.5)*w;
    const curve=(i:number,out=.267)=>f(u-r*Math.cos(i*Math.PI/10),2.868+1.62*Math.sin(i*Math.PI/10),out);
    for(let i=0;i<10;i++) {
      const a=u-r*Math.cos(i*Math.PI/10),b=u-r*Math.cos((i+1)*Math.PI/10);
      m.white.quad(curve(i),curve(i+1),f(b,4.899,.267),f(a,4.899,.267));
      m.white.quad(curve(i+1,-.258),curve(i,-.258),f(a,4.899,-.258),f(b,4.899,-.258));
      m.trim.quad(curve(i,-.258),curve(i+1,-.258),curve(i+1),curve(i));
    }
    box(m.light,centre,far-.206,3.849,2.337,.103,.077);
    box(m.vault,centre,far-.141,.479,2.891,.311,.893);
  }
  for(const {x,z,w,d} of arcadeSeats) {
    box(m.floor,x,z,.236,w,d,.447);
    box(m.garden,x,z,.496,w-.026,d-.032,.088);
  }
  box(m.white,wall.x,galleryDepth,4.963,wall.w+.182,.687,.173);
  box(m.trim,wall.x,galleryBack,4.947,wall.w,.511,.143);
  awnings(k,eastAwning);
  sign(k,face(east.x-1.6,east.z-east.d/2-2.617,east.x+1.6,east.z-east.d/2-2.617),font,'L3');
  for(let i=0;i<3;i++) {
    const x=east.x+4.037*i-4.031;
    box(m.trim,x,east.z+1.236,east.h+.454,2.183,6.016,1.017);
    for(let j=0;j<9;j++)box(m.deck,x,east.z-1.207+j*.588,east.h+.983,1.988,.324,.063);
  }
}

// Smaller curved sheds and a long, low hall stand behind the western
// membrane roof. The north-east corner is clipped by the cycle route.
// https://mt1.google.com/vt/lyrs=s&x=439058&y=214288&z=19
export function westPortico(k:Pier,font:Font) {
  const {m,frame,box,face,arch}=k;
  const hall=pierWestHall;
  wing(k,hall);
  wing(k,pierWorkshop);
  awnings(k,westAwning);
  sign(k,face(hall.x-2,hall.z-hall.d/2-2.179,hall.x+2,hall.z-hall.d/2-2.179),font,'L5');
  box(m.trim,hall.x-6.648,hall.z,hall.h+.716,24.68,8.459,1.751);
  for(let i=0;i<5;i++) {
    const x=hall.x-16.385+i*4.929;
    box(m.deck,x,hall.z,hall.h+1.629,4.681,8.207,.152);
    box(m.trim,x,hall.z,hall.h+1.719,.137,8.257,.126);
  }
  for(const s of signs) {
    box(m.white,hall.x+18.697+s*2.087,hall.z,hall.h+.783,2.756,9.432,1.689);
    for(let i=0;i<8;i++)box(m.trim,hall.x+18.697+s*2.087,hall.z-3.821+i*1.097,hall.h+1.679,2.733,.206,.084);
  }
  const {x,z,w,d,h}=pierVault;
  for(const s of signs) {
    const a=x+s*w/4;
    const arc=(t:number)=>h-2.163+8.652*t*(1-t);
    const p=(u:number,v:number,y=0)=>frame(a+w/2*(u-.5),arc(u)+y,z+d*(v-.5));
    arch(m.white,p,.134,12);
    for(let i=0;i<12;i++)for(const v of [0,1]) {
      const b=(t:number)=>frame(a+w/2*(t-.5),h-2.169,z+d*(v-.5));
      const u=i/12,t=(i+1)/12;
      if(i!==0)m.glass.triangle(p(u,v),v?b(u):p(t,v),v?p(t,v):b(u));
      if(i!==11)m.glass.triangle(p(t,v),v?b(u):b(t),v?b(t):b(u));
      m.trim.strut(p(u,v,.138),p(t,v,.138),.096);
    }
    for(let j=0;j<7;j++) {
      const u=x+s*(w/2-.084),v=z+d*(j/6-.5);
      m.white.strut(frame(u,-.093,v),frame(u,h-2.041,v),.149);
    }
    const side=face(x+s*w/2,z-s*d/2,x+s*w/2,z+s*d/2);
    for(let i=0;i<6;i++) {
      const u=(i-2.5)*d/6,t=d/12-.161;
      sheet(m.glass,side,1.035,h-2.341,u-t,u+t,.036);
      m.trim.strut(side(u,1.047,.089),side(u,h-2.263,.089),.086);
      for(const y of [1.034,3.716,h-2.308])m.white.strut(side(u-t,y,.077),side(u+t,y,.077),.114);
      box(m.vault,x+s*(w/2-.017),z+u,.464,.211,2*t,1.072);
    }
    const end=z-d/2;
    box(m.deck,a,z,(h-2.401)/2,w/2-.11,d-.176,h-2.015);
    for(const t of signs) {
      const f=t<0?face(a-w/4,end,a+w/4,end):face(a+w/4,end+d,a-w/4,end+d);
      for(let j=-2;j<=2;j++) {
        sheet(m.glass,f,.281,h-2.201,j*1.423-.675,j*1.423+.675,.019);
        m.white.strut(f(j*1.423-.703,.166,.055),f(j*1.423-.703,h-2.161,.055),.102);
      }
      m.white.strut(f(-w/4,h-2.193,.065),f(w/4,h-2.193,.065),.181);
    }
  }
}
