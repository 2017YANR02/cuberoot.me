import { localFace, panel } from './space-shanghai-block';
import { bridgeAngle, DEG, inSector, level, lift, type Arena, type Skin } from './space-shanghai-expo-arena-kit';
import type { Vec3 } from './space-state';

// One right-angle return and three straight runs give the 2F concourse
// a continuous route to the 6F restaurant. Actual service layout unknown.
function publicStair(k:Arena) {
  const {quad,tri,beam,box,m,rim}=k;
  const y=level.concourse, rise=(level.dining-y)/100, half=1.2;
  function flight(x:number,z:number,h:number,heading:number) {
    const face=localFace(x,z,heading);
    // Positive local Z is uphill. Treads and the cut ends are explicit
    // so the same geometry can be raycast from above and from below.
    const at=(u:number,i:number,j=i)=>face(u,h+j*rise,.34*i);
    for(let i=0;i<25;i++){
      const a=at(-half,i,i+1),b=at(half,i,i+1);
      quad(m.tread,at(-half,i),a,b,at(half,i));
      quad(m.paving,a,at(-half,i+1),at(half,i+1),b);
      for (const u of [-half,half]) tri(m.graphite,at(u,i),at(u,i,i+1),at(u,i+1));
    }
    const post=(u:number,i:number,d:number)=>face(u,h+rise*i+d,.34*i);
    for(const u of [-half,half]) {
      quad(m.shade,post(u,0,-.21),at(u,0),at(u,25),post(u,25,-.21));
      quad(m.glass,post(u,0,.1),post(u,0,1.03),post(u,25,1.03),post(u,25,.1));
      beam(m.trim,post(u,0,1.04),post(u,25,1.04),.071);
      beam(m.lamp,post(u,0,-.074),post(u,25,-.074),.052);
      for(let i=0;i<=25;i+=5) {
        // The flights meet at the inside corner of the quarter landing.
        if (x===55.7 && u===-half && i===0) continue;
        beam(m.trim,at(u,i),post(u,i,1.04),.056);
      }
    }
    quad(m.graphite,post(-half,0,-.21),post(half,0,-.21),post(half,25,-.21),post(-half,25,-.21));
  }
  flight(54.5,9.7,y,Math.PI);
  box(m.tread,54.5,y+25*rise-.11,0,2.4,.22,2.4);
  for(const side of [-1,1]) {
    const h=y+25*rise;
    const corner:Vec3=[53.3,h,-1.2], end:Vec3=side===1?[55.7,h,-1.2]:[53.3,h,1.2];
    quad(m.glass,corner,lift(corner,h+1.05),lift(end,h+1.05),end);
    beam(m.trim,lift(corner,h+1.06),lift(end,h+1.06),.071);
  }
  let x=55.7;
  for(let i=1;i<=3;i++) {
    const h=y+25*i*rise;
    flight(x,0,h,-Math.PI/2);
    x+=8.5;
    if(i<3) {
      const landing=h+25*rise;
      box(m.tread,x+.7,landing-.11,0,1.4,.22,2.4);
      for(const u of [-half,half]) {
        quad(m.glass,[x,landing,u],[x,landing+1.03,u],[x+1.4,landing+1.03,u],[x+1.4,landing,u]);
        beam(m.trim,[x,landing+1.04,u],[x+1.4,landing+1.04,u],.071);
      }
      x+=1.4;
    }
  }
  // A lined passage above the lower shell hides the service plenum.
  // Its end splays to meet the curved wall of the restaurant.
  const turn=y+25*rise;
  const edge=1.43,soffit=3.25;
  const passage=(start:Vec3,end:Vec3,sections:number)=>{
    const direction=Math.atan2(start[0]-end[0],end[2]-start[2]);
    const face=localFace(start[0],start[2],direction);
    const length=Math.hypot(end[2]-start[2],end[0]-start[0]);
    const p=(t:number,u:number,d:number)=>face(u,start[1]+(end[1]-start[1])*t+d,t*length);
    for(const side of [-1,1]) {
      const u=edge*side,v=(edge-.024)*side;
      quad(m.lining,p(0,u,-.32),p(0,u,soffit),p(1,u,soffit),p(1,u,-.32));
      quad(m.cream,p(0,v,.01),p(0,v,1.39),p(1,v,1.39),p(1,v,.01));
      quad(m.lamp,p(0,v,1.408),p(0,v,1.463),p(1,v,1.463),p(1,v,1.408));
      for(let i=0;i<sections;i++) {
        const t=i/sections;
        quad(m.trim,p(t,u,.1),p(t,u,soffit),p(t,u-side*.072,soffit),p(t,u-side*.072,.1));
      }
    }
    quad(m.shade,p(0,-edge,soffit),p(1,-edge,soffit),p(1,edge,soffit),p(0,edge,soffit));
    for(let i=0;i<sections;i++) {
      const t=(i+.5)/sections;
      quad(m.lamp,p(t,-.71,soffit-.051),p(t,.71,soffit-.051),p(t+.24/length,.71,soffit-.051),p(t+.24/length,-.71,soffit-.051));
    }
  };
  passage([54.5,y,9.7],[54.5,turn,edge],3);
  passage([54.5+edge,turn,0],[x,level.dining,0],10);
  const north:Vec3=[54.5-edge,turn+soffit,-edge];
  const west:Vec3=[54.5-edge,turn+soffit,edge];
  const east:Vec3=[54.5+edge,turn+soffit,-edge];
  quad(m.shade,west,north,east,[54.5+edge,turn+soffit,edge]);
  for(const end of [east,west]) quad(m.lining,north,end,lift(end,turn-.32),lift(north,turn-.32));
  const h=level.dining, cap:Vec3=[x,h,0];
  for(const d of [-1,1]) {
    const p:Vec3=[x,h,half*d], end=rim(2*d,h,15);
    if(d>0) quad(m.floor,rim(0,h,15),cap,p,end);
    else quad(m.floor,end,p,cap,rim(0,h,15));
    quad(m.glass,p,lift(p,h+1.04),lift(end,h+1.04),end);
    beam(m.trim,lift(p,h+1.04),lift(end,h+1.04),.071);
    const head:Vec3=[x,h+soffit,edge*d],lintel=lift(end,28.33);
    quad(m.lining,head,lift(head,h-.18),lift(end,h-.18),lintel);
    quad(m.shade,head,lift(cap,h+soffit),lift(rim(0,h,15),28.33),lintel);
  }
}

function dining(k:Arena) {
  const {g,rim,beam,m}=k;
  const h=level.dining;
  // The outer tables have a direct sight line over the terrace rail to
  // the river. A service counter faces them across a clear central aisle.
  for (const a of [262,266,274,278,282,286,294,298,302,306,310,314,318,322]) {
    const [x,,z]=rim(a,h,8.43);
    const f=localFace(x,z,(a-90)*DEG);
    const slab=(mat:Skin,u:number,y:number,d:number,w:number,b:number,t:number)=>
      panel(g,f,[w,b,t],[u,h+y,d],mat);
    slab(m.cream,0,.766,0,1.37,.082,.76);
    slab(m.bronze,0,.377,0,.12,.742,.36);
    slab(m.graphite,0,.039,0,.62,.078,.54);
    for(const u of [-1,1]) {
      slab(m.graphite,u*.99,.038,0,.409,.057,.431);
      slab(m.trim,u*.99,.23,0,.073,.386,.088);
      slab(m.cream,u*.99,.47,0,.49,.107,.56);
      slab(m.bronze,u*1.217,.693,0,.072,.502,.538);
      slab(m.cream,u*1.175,.766,0,.037,.295,.474);
      // Place setting on the opposite side of the table lamp.
      slab(m.teal,u*.412,.815,0,.29,.015,.402);
      slab(m.chalk,u*.407,.832,0,.174,.017,.176);
    }
    slab(m.bronze,0,.883,0,.099,.16,.098);
    slab(m.lamp,0,1.003,0,.142,.166,.142);
    if(a%8===6){
      slab(m.bronze,0,.51,-5,3.04,1.02,.66);
      slab(m.cream,0,1.06,-5,3.16,.084,.81);
      slab(m.lamp,0,.98,-4.66,2.99,.031,.04);
      for (const u of [-1,0,1]) {
        beam(m.graphite,f(u,h+2.09,-5),f(u,28.33,-5),.027);
        slab(m.lamp,u,2.16,-5,.34,.22,.34);
      }
    }
  }
}

export function riverGallery(k:Arena) {
  const {m,rim,band,quad,beam}=k;
  const lo=level.terrace,h=level.dining;
  const arc=(mat:Skin,y:number,inset:number,y2:number,d:number)=>
    band(mat,a=>rim(a,y,inset),a=>rim(a,y2,d));
  arc(m.floor,h,6.62,h,15);
  arc(m.glass,lo+.09,.65,lo+1.21,.65);
  arc(m.trim,lo,.5,lo+.113,.5);
  arc(m.trim,lo+1.16,.62,lo+1.24,.67);
  arc(m.trim,lo+1.24,.59,lo+1.24,.75);
  arc(m.lamp,26.867,6.27,26.995,6.34);
  arc(m.lamp,28.22,12.5,28.25,12.78);
  for(let a=0;a<360;a+=2) {
    const b=a+2;
    const run=(mat:Skin,y:number,d:number,y2:number,d2:number)=>
      quad(mat,rim(a,y,d),rim(a,y2,d2),rim(b,y2,d2),rim(b,y,d));
    if(!inSector(a+1,0,2) && a+1!==bridgeAngle) run(m.wall,h,15,28.42,15);
    if(a%6===0) {
      quad(m.trim,rim(a,lo,.605),rim(a,lo+1.23,.605),rim(a,lo+1.23,.765),rim(a,lo,.765));
      quad(m.trim,rim(a,lo,.715),rim(a,lo+1.23,.715),rim(a+.05,lo+1.23,.715),rim(a+.05,lo,.715));
    }
    if(a%6===2) beam(m.trim,rim(a,h,14.92),rim(a,28.31,14.92),.155);
    const stairs=[0,90,180,270,290].find(t=>inSector(a+1,t,2));
    run(m.paving,lo,.18,lo,stairs===undefined?6.62:4.46);
    if(stairs===undefined) {
      run(m.shade,lo,6.62,h,6.62);
      run(m.glass,h,6.62,27.91,6.62);
      run(m.trim,h+.07,6.56,h+.14,6.56);
    } else {
      for(let i=0;i<6;i++) {
        const y=lo+i/6,d=4.46+.36*i;
        run(m.shade,y,d,y+1/6,d);
        run(m.paving,y+1/6,d,y+1/6,d+.36);
      }
      const u=inSector(a,stairs,.1)?b:a;
      quad(m.shade,rim(u,lo,4.46),rim(u,lo,6.62),rim(u,h,6.62),rim(u,lo+.12,4.46));
      beam(m.trim,rim(u,lo+1.05,4.46),rim(u,h+1.05,6.62),.066);
      beam(m.trim,rim(u,lo,4.46),rim(u,lo+1.05,4.46),.061);
      run(m.graphite,27.05,6.62,27.91,6.62);
    }
    if(stairs!==a) {
      quad(m.trim,rim(a,h,6.55),rim(a,27.92,6.55),rim(a,27.92,6.76),rim(a,h,6.76));
      quad(m.trim,rim(a,h,6.55),rim(a,27.92,6.55),rim(a+.058,27.92,6.55),rim(a+.058,h,6.55));
    }
    if(a%4===0) quad(m.trim,rim(a,27.029,.73),rim(a,27.029,6.21),rim(a+.033,27.029,6.21),rim(a+.033,27.029,.73));
    if(a%6===0) quad(m.white,rim(a,27.009,2.87),rim(a,27.009,3.061),rim(a+.25,27.009,3.061),rim(a+.25,27.009,2.87));
  }
  publicStair(k);
  dining(k);
}
