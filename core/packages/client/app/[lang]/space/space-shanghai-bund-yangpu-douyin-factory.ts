import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { bay, both, box, halfPi, hallFloor, panel, plain, row, type Shipyard } from './space-shanghai-bund-yangpu-douyin-kit';

const west=-6.49, east=54.47, ridge=10.62, joint=21.24, south=39.54;
const centre=23.99, span=(east-west)/10;
const eave=13.934, peak=16.234;
const low=hallFloor;

// Metal windows in the retained brickwork. Real openings in the end walls
// light the hall. The occupied shop floors use the display material instead.
function sash({m}:Shipyard,f:Face,c:number,w:number,lo:number,hi:number,through:boolean,deep:boolean) {
  const left=c-w/2,right=c+w/2;
  const surface=through?m.glass:deep?m.shop:m.shade;
  panel(surface,f,left,right,lo,hi,-.154);
  for(const y of [lo,hi]) box(m.coal,c,y,-.128,w+.091,.089,.196,f);
  box(m.cast,c,hi+.093,.037,w+.34,.111,.33,f);
  for(const u of [left,right]) box(m.coal,u,(lo+hi)/2,-.136,.083,hi-lo,.218,f);
  for(let k=1;k<10;k++){
    const u=left+w*k/10;
    if(through) m.coal.strut(f(u,lo,-.117),f(u,hi,-.117),.047);
    else panel(m.coal,f,u-.028,u+.028,lo,hi,-.084);
  }
  const count=deep?7:4;
  for(let k=1;k<count;k++) {
    const y=lo+(hi-lo)*k/count;
    if(through) m.coal.strut(f(left,y,-.096),f(right,y,-.096),.06,4,.052);
    else panel(m.coal,f,left,right,y-.025,y+.025,-.077);
  }
}

function brickWall(site:Shipyard,f:Face,w:number,n:number,through:boolean,entry:number) {
  const {m}=site;
  const pitch=w/n, opening=pitch*.727, jamb=(pitch-opening)/2;
  const lights=[[.83,4.3],[6.08,8.23],[10.03,12.14]];
  let at=low;
  for(const [j,[a,b]] of lights.entries()){
    if(j) bay(m.brick,f,-w/2,w/2,at,a,-.413,0);
    for(const i of row(n)) {
      const x=-w/2+pitch*(i+.5),p=x-pitch/2;
      const inside=entry>0&&Math.abs(x)<entry;
      // On the south elevation the two middle bays share one entrance.
      const open=j===0&&inside;
      const l=p+(open&&n===10?.55:jamb);
      const r=p+pitch-(open&&n===10?.55:jamb);
      if(!open||n!==10||x<0)bay(m.brick,f,p,l,j===0?low:a,b,-.413,0);
      if(!open||n!==10||x>0)bay(m.brick,f,r,p+pitch,j===0?low:a,b,-.413,0);
      if(open) continue;
      if(!j) bay(m.cast,f,l,r,low,a,-.413,0);
      sash(site,f,x,opening,a,b,through,!j);
    }
    at=b;
  }
  bay(m.brick,f,-w/2,w/2,at,eave,-.413,0);
}
function gate(site:Shipyard,f:Face,wide:boolean) {
  const {m}=site,w=wide?10.94:5.09;
  box(m.coal,0,4.39,1.26,w+1.42,.19,3.43,f);
  box(m.grey,0,4.59,-.092,w+.54,.279,.412,f);
  for(const s of both) {
    box(m.coal,s*w/2,2.353,-.151,.175,4.03,.552,f);
    box(m.grey,s*w*.29,2.246,-.326,.081,3.72,.138,f);
    panel(m.glass,f,Math.min(s*w*.29,s*w*.489),Math.max(s*w*.29,s*w*.489),low,4.15,-.334);
    // Park both sliding leaves against the fixed sidelights.
    box(m.bronze,s*w*.278,2.141,-.47,.062,3.5,.064,f);
    box(m.lamp,s*w*.254,4.276,1.45,w*.397,.036,.117,f);
    m.grey.strut(f(s*w*.473,4.82,-.01),f(s*w*.473,4.44,2.8),.054);
  }
  panel(m.glass,f,-w/2,w/2,3.833,4.386,-.113);
  box(m.coal,0,3.826,-.133,w,.135,.153,f);
  box(m.lamp,0,4.555,.13,w*.73,.058,.045,f);
}
function endElevation(site:Shipyard,side:-1|1) {
  const {m}=site,x=side>0?east:west;
  for(const [j,[a,b]] of [[0,joint],[joint,south]].entries()){
    const f=localFace(x,(a+b)/2,-side*halfPi),w=b-a;
    const entry=j===0&&side>0;
    brickWall(site,f,w,3,j===0,entry?1:0);
    if(entry)gate(site,f,false);
    m.brick.triangle(f(-w/2,eave),f(w/2,eave),f(0,peak));
    m.brick.triangle(f(-w/2,eave,-.393),f(0,peak,-.393),f(w/2,eave,-.393));
    for(const s of both)
      m.shell.strut(f(s*w/2,eave+.029,.018),f(0,peak+.026,.018),.183);
  }
}
function roofSheets({m}:Shipyard) {
  const strip=(a:number,ay:number,b:number,by:number,l=west,r=east)=>{
    const A:Vec3=[l,ay,a],B:Vec3=[l,by,b],C:Vec3=[r,by,b],D:Vec3=[r,ay,a];
    m.roof.quad(A,B,C,D);
    m.shell.quad([l,ay-.156,a],[r,ay-.156,a],[r,by-.156,b],[l,by-.156,b]);
    for(const j of row(30)) {
      const x=l+(r-l)*(j+.5)/30;
      m.copper.strut([x,ay+.029,a],[x,by+.029,b],.052);
    }
  };
  const h=3.46, spring=peak-(peak-eave)*h/ridge;
  strip(0,eave,ridge-h,spring);
  strip(ridge+h,spring,joint,eave);
  strip(joint,eave,(joint+south)/2,peak);
  strip((joint+south)/2,peak,south,eave);
  // Clerestory, 18.600 m above datum. The public drawing describes a
  // skylight and the opening photography shows vertical glazing under it.
  strip(ridge-h,18.32,ridge,18.95,west+.4,east-.4);
  strip(ridge,18.95,ridge+h,18.32,west+.4,east-.4);
  for(const s of both){
    const z=ridge+s*h;
    panel(m.glass,plain,west+.35,east-.35,spring-.1,18.33,z);
    box(m.shell,centre,spring,z,east-west,.17,.17);
    box(m.shell,centre,18.31,z,east-west,.15,.241);
    for(const k of row(31)) box(m.coal,west+.435+k*(east-west-.87)/30,(spring+18.33)/2,z,.067,18.33-spring,.089);
    const f=localFace(s===1?east-.398:west+.398,ridge,-s*halfPi);
    panel(m.glass,f,-h,h,spring,18.32,0);
    m.shell.triangle(f(-h,18.32),f(h,18.32),f(0,18.95));
    for(const t of both) m.shell.strut(f(t*h,18.32),f(0,18.95),.152);
  }
  box(m.shell,centre,eave,south,east-west+.33,.28,.39);
}

function trusses({m}:Shipyard) {
  // The old crane beams spring from concrete corbels. Trusses cross the
  // short span, leaving the entire east-west hall on a single clear floor.
  for(const s of both) {
    const z=ridge+s*9.463;
    box(m.cast,centre,10.218,z,east-west-.61,.68,.737);
    box(m.coal,centre,11.021,z+s*.1,east-west-.84,.228,.377);
    for(const y of [12.443,12.759,13.08])
      m.grey.strut([west+.26,y,z],[east-.26,y,z],.144,6);
  }
  for(let i=0;i<=10;i++) {
    const x=west+.767+i*(east-west-1.534)/10;
    const beam=(z:number,y:number):Vec3=>[x,y,ridge+z];
    m.shell.strut(beam(-9.86,12.91),beam(9.86,12.91),.191,4,.22);
    for(const s of both) {
      const z=ridge+s*9.985;
      const overEntrance=i===5&&s>0;
      if(overEntrance) {
        box(m.cast,x,9.239,z,.837,9.148,.818);
        box(m.cast,x,4.886,z,11.936,.591,.928);
      } else box(m.cast,x,7.062,z,.837,13.5,.818);
      box(m.cast,x,9.54,z-s*.379,.81,.726,1.089);
      if(!overEntrance) {
        box(m.grey,x,4.198,z,.916,.218,.886);
        box(m.lamp,x,4.136,z-s*.458,.235,.067,.087);
      }
      m.cast.strut([x,8.35,z-s*.08],[x,9.368,z-s*.787],.49,4,.662);
      m.shell.strut(beam(s*9.905,13.629),beam(0,15.948),.155);
      let prev=beam(s*9.814,12.91);
      for(let j=1;j<=6;j++) {
        const zz=s*9.814*(1-j/6), yy=j%2?15.938-Math.abs(zz)*.234:12.91;
        const next=beam(zz,yy);
        m.shell.strut(prev,next,.098,4,.119);
        prev=next;
      }
    }
    m.shell.strut(beam(0,12.924),beam(0,15.915),.126);
  }
}
function gallery(site:Shipyard) {
  const {m}=site;
  // The north office edge remains separated by dark glass. The gap on the
  // opposite edge leads all the way out through the southern retail bay.
  for(const s of both){
    const f=localFace(centre,s===1?joint:0,s===1?Math.PI:0);
    for(const i of row(10)) {
      const a=(i-5)*span,b=a+span,x=(a+b)/2;
      const gate=s===1&&(i===4||i===5);
      const bottom=gate?4.873:low;
      panel(m.shade,f,a,b,bottom,13.73,.177,i*4,0,4,3);
      if(!gate){
        panel(m.shop,f,a+.214,b-.214,.65,4.6,.211);
        box(m.bronze,x,4.64,.301,span-.4,.326,.34,f);
        box(m.lamp,x,4.544,.488,span-.57,.071,.04,f);
        for(const d of [-1,0,1])box(m.coal,x+d*1.391,2.67,.268,.081,4.12,.13,f);
      }
      box(m.oak,x,7.062,.29,span-.11,.481,.41,f);
      box(m.lamp,x,7.33,.344,span-.24,.072,.091,f);
      if(i%3===0) {
        for(const dir of both) m.coal.strut(f(x-dir*2.46,5.28,.37),f(x+dir*2.46,12.95,.37),.289);
      }
    }
  }
  // Enclosed commercial bays with a lit central passage under the upper
  // floors. No full-width quad crosses a visitor entrance, even in glass.
  for(const s of both){
    const u=centre+s*5.486;
    const f=localFace(u,30.13,s*halfPi);
    box(m.cast,0,2.55,-.33,18.32,4.928,.13,f);
    for(const k of row(4)) {
      const c=(k-1.5)*4.456;
      panel(m.shop,f,c-2.033,c+2.033,.58,4.34,-.212);
      box(m.coal,c,4.343,-.105,4.13,.093,.207,f);
      for(const a of [-2.071,0,2.071])box(m.bronze,c+a,2.467,-.121,.096,3.82,.184,f);
      box(m.grey,c,2.385,.036,.039,3.18,.066,f);
    }
  }
  box(m.cast,centre,4.953,30.18,11.4,.336,18.82);
  for(const k of row(5)){
    const z=21.57+k*4.282;
    box(m.coal,centre,4.621,z,11.033,.349,.292);
    box(m.lamp,centre,4.436,z,8.66,.038,.125);
    for(const s of both)box(m.bronze,centre+s*5.46,2.467,z,.329,4.312,.37);
  }
  box(m.grey,centre,12.658,30.365,east-west-.846,.207,south-joint-.83);
}
export function oldFactory(site:Shipyard) {
  const {m}=site;
  bay(m.deck,plain,west,east,.261,low,0,south);
  endElevation(site,-1);endElevation(site,1);
  const f=localFace(centre,south,0);
  brickWall(site,f,east-west,10,false,4);
  gate(site,f,true);
  roofSheets(site);
  trusses(site);
  gallery(site);
}
