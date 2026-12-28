import type { Vec3 } from './space-state';
import type { Material } from 'three';
import { gallery, pi, portal, rounded, side, signs, type Kit } from './space-shanghai-qiantan-center-kit';

const height=6.8;
const face=14.28;
const bank=8.56;
const aisle=2.02;

// The timber face folds along gently sinuous arrises. Neighbouring leaves
// are sampled at the same stations, so they meet even at the waist.
function veneer(k:Kit,i:number,a:number,b:number,level:number) {
  const {quad,m,box}=k;
  const count=Math.max(3,Math.round((b-a)/.61));
  const top=level===0?height:portal-gallery;
  const p=(n:number,t:number):Vec3=>{
    const phase=n*.45+i*2.7;
    const swing=Math.sin(t*2*pi+phase)*.141+Math.sin(t*3*pi-phase*.61)*.037;
    const u=a+(b-a)*n/count+swing*(n===0||n===count?0:1);
    return side(i,u,level+.092+t*(top-.155),face+(n%1?.031:.218));
  };
  for(let j=0;j<count;j++) for(let r=0;r<7;r++) {
    const s=r/7,t=(r+1)/7;
    quad(m.veneer,p(j,s),p(j,t),p(j+.5,t),p(j+.5,s),j*.62,s*top,j*.62+.31,t*top);
    quad(m.veneer,p(j+.5,s),p(j+.5,t),p(j+1,t),p(j+1,s),j*.62+.31,s*top,j*.62+.62,t*top);
  }
  const center=(a+b)/2,turn=i*pi/2;
  box(m.steel,side(i,center,level+.062,face+.058),[b-a,.129,.19],turn);
  box(m.amber,side(i,center,level+top-.044,face+.176),[b-a,.084,.272],turn);
  box(m.lamp,side(i,center,level+.037,face+.162),[b-a,.026,.024],turn);
  for(const u of [a,b]) box(m.bronze,side(i,u,level+top/2,face+.107),[.021,top-.03,.227],turn);
}
function gate({m,box,quad}:Kit,center:number) {
  for (const u of [-1.71,-.587,.587,1.71]) {
    const z=-center-u;
    box(m.steel,[-15.73,.505,z],[1.387,1.01,.209]);
    box(m.black,[-15.73,1.032,z],[1.291,.053,.167]);
    box(m.clear,[-15.736,.702,z],[1.498,.697,.212]);
    box(m.steel,[-16.02,1.143,z],[.121,.213,.087]);
    box(m.frame,[-16.043,1.278,z],[.135,.221,.142]);
    box(m.lamp,[-16.113,1.294,z],[.011,.064,.074]);
    for (const sign of signs) {
      const p=(x:number,y:number):Vec3=>[x,y,z+sign*.114];
      quad(m.clear,p(-16.24,.157),p(-16.24,.923),p(-15.31,.923),p(-15.31,.157));
    }
  }
}

// A linear mountain relief, in the brass fins at the end of the lift bank.
function mountain({m,box,rod}:Kit, i:number, u:number, level:number, top:number) {
  const point=(off:number,h:number,d:number)=>side(i,u+off,h+level,d);
  box(m.honey,point(0,top/2,3.592),[4.178,top,.223],i*pi/2);
  for (let j=0;j<31;j++) {
    const x=(j-15)*.129;
    const a=top*(.291+.129*Math.exp(-3.74*(x+1)**2)+.228*Math.exp(-2.26*(x-.397)**2));
    const b=top*(.153+.078*Math.cos(x*2.15+.95));
    rod(m.veneer,point(x,.13,3.75),point(x,b,3.75),.095,5);
    rod(m.bronze,point(x,b+.006,3.75),point(x,a,3.75),.095,5);
    rod(m.honey,point(x,a+.006,3.75),point(x,top-.04,3.75),.095,5);
  }
}

function liftBank(k:Kit, i:number, u:number, level:number, openCab=false) {
  const {m,box,quad}=k;
  const p=(off:number,h:number,d:number)=>side(i,u+off,level+h,d);
  const top=level===0?height:portal-gallery,turn=i*pi*.5;
  function panel(mat:Material,w:number,h:number,d:number,at:number,y:number,depth:number) {
    box(mat,p(at,y,depth),[w,h,d],turn);
  }
  if (openCab||level>0) mountain(k,i,u,level,top);
  else panel(m.honey,4.29,top,.16,0,top/2,3.62);
  for (const s of signs) {
    const j=s*aisle;
    const chunk=(d1:number,d2:number,lo:number,hi:number) =>
      panel(m.stone,.148,hi-lo,d2-d1,j+s*.074,(lo+hi)/2,(d1+d2)/2);
    chunk(3.71,face+.209,2.671,top);
    panel(m.lamp,.042,.072,10.619,j-s*.026,top-.062,9.073);
    let start=3.713;
    for (const [idx,d] of [5.688,9,12.31].entries()) {
      const open=s===-1&&idx===2&&openCab;
      const w=.758;
      chunk(start,d-w,0,2.671);
      panel(m.lamp,.034,.041,d-w-start,j-s*.024,.039,(start+d-w)/2);
      panel(m.steel,.232,.098,2*w+.149,j+s*.053,2.651,d);
      for (const sign of signs)
        panel(m.steel,.248,2.648,.103,j+s*.057,1.324,d+sign*(w+.014));
      if (open) {
        const end=j+s*2.246;
        panel(m.bronze,.125,2.7,1.873,end,1.35,d);
        for (const q of signs)
          panel(m.bronze,2.202,2.717,.1,j+s*1.112,1.35,d+q*.874);
        for (let n=0;n<18;n++)
          panel(m.honey,.057,2.67,.069,end-s*.086,1.337,d+(n-8.5)*.094);
        panel(m.lamp,2.158,.047,1.73,j+s*1.128,2.633,d);
        panel(m.steel,.255,.017,1.428,j+s*.056,.009,d);
      } else {
        panel(m.steel,.062,2.6,1.435,j+s*.088,1.302,d);
        panel(m.frame,.019,2.6,.014,j+s*.057,1.302,d);
      }
      panel(m.steel,.036,.32,.097,j-s*.025,1.225,d+.937);
      panel(m.lamp,.009,.042,.044,j-s*.046,1.274,d+.937);
      start=d+w;
    }
    chunk(start,face+.206,0,2.671);
  }
  for (const d of [5.92,9.147,12.361]) {
    const a=p(-.409,top-.023,d),b=p(.409,top-.023,d);
    quad(m.lamp,a,b,p(.409,top-.023,d+.04),p(-.409,top-.023,d+.04));
  }
}

function core(k:Kit,level:number) {
  const {m,box}=k;
  const top=level===0?height:portal-gallery;
  for(const i of level?[3]:[1,3]) {
    veneer(k,i,-face,-bank-aisle,level);
    veneer(k,i,-bank+aisle,bank-aisle,level);
    veneer(k,i,bank+aisle,face,level);
    for (const s of signs) {
      liftBank(k,i,s*bank,level,i===3&&s===1);
      if (level===0&&i===3) gate(k,s*bank);
    }
  }
  if (level) {
    for(const sign of signs) box(m.shell,[-14.155,level+top/2,sign*18.34],[.258,top,8.12]);
    return;
  }
  // The lobby wraps the core. Two panelled service leaves on the south
  // wall keep it distinct from the vaulted lift openings on the sides.
  veneer(k,0,-face,face,0);
  box(m.honey,[0,top/2,14.168],[28.97,top,.26]);
  for (const s of signs) {
    box(m.veneer,[s*8.559,1.369,14.34],[2.3,2.736,.098]);
    box(m.steel,[s*8.559,1.394,14.399],[.02,2.634,.024]);
    for (const q of signs)
      box(m.bronze,[s*8.559+q*.106,1.143,14.432],[.032,.324,.076]);
  }
  box(m.lamp,[0,.079,14.324],[28.477,.035,.042]);
  box(m.amber,[0,6.726,14.329],[28.473,.107,.046]);
}

function welcome({m,spin,disc,box,plate,text}:Kit) {
  // A white cast counter with a broad lip over a recessed steel foot.
  const x=-16.574,z=.611;
  disc(m.steel,[x,0,z],.541,.101,28,2.81);
  spin(m.shell,[x,.092,z],[[.42,0],[.529,.033],[.606,.145],[.684,.311],[.729,.537],
    [.752,.788],[.748,.916],[.726,.951],[.655,.948],[.626,.721]],32,2.705);
  disc(m.shell,[x,.806,z],.645,.045,24,2.69);
  box(m.frame,[x+.103,.916,z-.162],[.083,.26,.076]);
  box(m.black,[x+.133,1.114,z-.162],[.072,.322,.517]);
  disc(m.bronze,[x-.022,.84,z-1.365],.081,.166,12);
  for (let j=0;j<3;j++) {
    const u=x+.035*Math.sin(j*2),v=z-1.367+.072*Math.cos(j*2);
    disc(m.leaf,[u,.968,v],.009,.32+.054*j,5);
    disc(m.shell,[u,1.268+.054*j,v],.057,.071,7);
  }
  const a=-17.074,b=3.693;
  plate(m.steel,rounded(a,b,.599,1.156,.097),.004,.054);
  box(m.shell,[a,.992,b],[.143,1.953,.803]);
  box(m.frame,[a-.08,1.24,b],[.023,1.012,.648]);
  for (let j=0;j<5;j++) box(m.reveal,[a-.098,1.399-.115*j,b],[.014,.018,.341]);
  text(m.shell,'QIANTAN',[a-.099,1.58,b],.432,.066,pi/2);
}

function lighting({m,tri,quad}:Kit, level:number) {
  const y=(level?portal:height)-.018;
  function spot(x:number,z:number) {
    for(let i=0;i<6;i++){
      const p=(j:number):Vec3=>[x+.056*Math.cos(j*pi/3),y,z+.056*Math.sin(j*pi/3)];
      tri(m.lamp,[x,y,z],p(i),p(i+1));
    }
  }
  const down=(x:number,z:number,w:number,d:number)=>
    quad(m.frame,[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]);
  for (const x of level?[-24.84,-17.37]:[-23.054,-16.932,16.932,23.054]) {
    for (let j=0;j<17;j++) {
      const z=(j-8)*2.376;
      if (!level&&x< -19.9&&z> -12.7&&z< -4.16) continue;
      spot(x,z);
      if (j%2===0) down(x+.301,z+.307,.086,1.176);
    }
  }
  if (!level) {
    for (const sign of signs) for (let j=0;j<15;j++) {
      const x=(j-7)*2.132;
      spot(x,sign*16.732);
      spot(x,sign*22.601);
      if (j%3===0) down(x,sign*19.336,1.301,.064);
    }
  }
}

function lounges({m,spin,disc,rod}:Kit) {
  for (const [x,z,turn] of [[16.881,-19.376,0],[-17.44,19.629,pi],[19.38,16.787,pi*.51]]) {
    const p=(a:number,h:number,b:number):Vec3=>[x+a*Math.cos(turn)-b*Math.sin(turn),h,z+a*Math.sin(turn)+b*Math.cos(turn)];
    disc(m.rug,p(0,.003,0),2.461,.013,24,.919);
    // Low curved woven screen and a pair of ochre swivel chairs.
    spin(m.bronze,p(0,.02,0),[[1.92,0],[1.935,.648],[1.888,.69],[1.858,.027]],14,.91,turn+.519,turn+2.621);
    for (let j=0;j<=14;j++) {
      const a=turn+.519+j*2.102/14;
      const X=x+1.962*Math.cos(a),Z=z+1.784*Math.sin(a);
      rod(m.honey,[X,.034,Z],[X,.714,Z],.017);
    }
    disc(m.black,p(0,.016,-.202),.178,.375,10);
    disc(m.black,p(0,.391,-.202),.58,.044,18);
    for(const s of signs) {
      const [u,,v]=p(s*1.114,.016,-.411);
      for(const i of signs) for(const j of signs)
        rod(m.black,[u+i*.25,.015,v+j*.24],[u+i*.185,.366,v+j*.177],.032);
      spin(m.fabric,[u,.31,v],[[0,0],[.31,.018],[.406,.086],[.41,.146],[.342,.18],[0,.191]],12,.896);
      spin(m.fabric,[u,.39,v],[[.37,0],[.418,.125],[.45,.403],[.369,.43],[.314,.109]],8,.919,
        turn-.111-s*.743,turn+pi+.111-s*.743);
    }
    const [u,,v]=p(-1.635,0,.934);
    disc(m.black,[u,.017,v],.274,.036,13);
    for (let j=0;j<7;j++) {
      const a=j*pi/14,b=(j+1)*pi/14;
      rod(m.black,p(-1.635+1.773*(1-Math.cos(a)),.042+1.941*Math.sin(a),.934),
        p(-1.635+1.773*(1-Math.cos(b)),.042+1.941*Math.sin(b),.934),.028);
    }
    disc(m.black,p(.138,1.899,.934),.36,.095,14);
    disc(m.lamp,p(.138,1.891,.934),.318,.015,14);
  }
}

export function centerHall(k:Kit) {
  core(k,0);
  core(k,gallery);
  welcome(k);
  lighting(k,0);
  lighting(k,gallery);
  lounges(k);
}
