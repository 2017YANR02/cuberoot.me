import { front, length, localFace } from './space-shanghai-block';
import { pair, pi, river, roofTop, terrace, type Fifteen } from './space-shanghai-bund-south-fifteen-kit';

import { dining } from './space-shanghai-bund-south-fifteen-dining';

const portico = -4.4;

// Three steel pavilions above the tenth floor. The central bay is an
// occupied volume. The arched skylight and gable are separate structures,
// so day and night views through the glazed end keep the visible ribs.
function pavilion(k: Fifteen, cx: number, half: number, high: number) {
  const {m,box,rect,pane}=k;
  const centre=cx===0, end=centre?-20:-15.72;
  const spring=terrace+(centre?5.911:4.797);
  const n=20, rise=high-spring-.16;
  const arch=(i: number, z: number, d=0) =>
    river(cx+(half+d)*Math.cos(pi*i/n),spring+(rise+d)*Math.sin(pi*i/n),z);
  for (let i=0;i<n;i++) {
    const a=arch(i,portico), b=arch(i+1,portico);
    const c=arch(i,end), d=arch(i+1,end);
    const surface=centre?m.glass:m.smoke;
    surface.quad(a,c,d,b);
    m.slate.triangle([cx,spring,end],d,c);
    if (centre) {
      const at=(j: number, scale: number)=>river(cx+scale*half*Math.cos(j*pi/n),spring+scale*rise*Math.sin(j*pi/n),end+.02);
      m.ink.triangle([cx,spring,end+.02],at(i,.386),at(i+1,.386));
      const colour=[m.clay,m.brass,m.linen,m.brass][i%4];
      colour.quad(at(i,.386),at(i,.718),at(i+1,.718),at(i+1,.386));
      m.ink.quad(at(i,.718),at(i,1),at(i+1,1),at(i+1,.718));
      m.brass.strut(at(i,.022),at(i,1),.148);
      m.line.strut(at(i,.712),at(i+1,.712),.099);
    }
    const lite=centre?m.glass:m.shop;
    lite.triangle([cx,spring,portico],a,b);
    if (i%2===0 && i>0) {
      m.patina.strut([cx,spring,portico+.033],arch(i,portico+.033),.115);
      m.patina.strut(a,c,.123);
    }
    for (const f of [.355,.707]) {
      const p=(j: number)=>river(cx+f*half*Math.cos(pi*j/n),spring+f*rise*Math.sin(pi*j/n),portico+.045);
      m.patina.strut(p(i),p(i+1),.122);
    }
    m.patina.quad(a,arch(i,.143+portico,.156),arch(i+1,.143+portico,.156),b);
    m.line.strut(arch(i,portico+.18,.13),arch(i+1,portico+.18,.13),.061);
  }
  for (let j=0;j<=6;j++) {
    const z=portico+(end-portico)*j/6;
    const rib=Array.from({length:n+1},(_,i)=>arch(i,z));
    m.patina.chain(rib,j===0?.29:.155);
    if (centre && j%2===1) {
      m.line.chain(Array.from({length:n+1},(_,i)=>arch(i,z,-.127)),.047);
      m.patina.strut([cx-half,spring,z],[cx+half,spring,z],.129);
      for (const t of pair) {
        m.patina.strut([cx+t*half,spring,z],[cx,spring+rise*.532,z],.089);
        m.patina.strut([cx,spring+rise*.532,z],arch(t===1?5:15,z),.091);
      }
      m.patina.strut([cx,spring,z],[cx,spring+rise,z],.092);
    }
  }
  box(m.patina,cx,high-.16,(end+portico)/2,.356,.32,portico-end+.68);
  box(m.stone,cx,spring-.247,end-.052,half*2,.522,.26);
  box(m.base,cx,(spring+terrace)/2,end-.045,half*2,spring-terrace,.215);
  const h=spring-terrace;
  for (const t of pair) {
    const x=cx+t*half;
    const f=localFace(x,(end+portico)/2,-t*pi/2);
    const w=(portico-end)/6;
    rect(m.trim,f,0,spring-.144,.004,6*w+.212,.239,.316);
    rect(m.stone,f,0,terrace+.329,.006,6*w+.134,.658,.253);
    for (let j=0;j<6;j++) {
      pane(centre?m.glass:m.lit,f,(j-2.5)*w,terrace+.25+h/2,-.072,w,h-.657);
      rect(m.patina,f,(j-3)*w,terrace+h/2,0,.124,h,.19);
    }
    rect(m.patina,f,w*3,terrace+h/2,0,.153,h,.207);
    rect(m.patina,f,0,spring-.92,0,w*6,.094,.179);
  }
  const count=centre?9:7, pitch=half*2/count;
  for (let i=0;i<=count;i++) {
    const u=cx-half+i*pitch;
    const terminal=!i||i===count;
    const w=terminal?.778:.114;
    rect(terminal?m.trim:m.patina,river,u,terrace+h/2,portico,w,h,terminal?.819:.205);
    if (terminal) {
      for (const y of [terrace+.332,spring-.271]) rect(m.trim,river,u,y,portico,w+.421,.585,1.016);
      rect(m.line,river,u,terrace+.651,portico+.422,.48,.053,.085);
    }
    if (i===count) continue;
    const open=centre&&i===4;
    const lower=open?terrace+2.928:terrace+.303;
    pane(centre?m.glass:m.shop,river,u+pitch/2,(lower+spring)/2,portico-.013,pitch+.008,spring-lower);
    if (!open) rect(m.trim,river,u+pitch/2,terrace+.146,portico,pitch+.018,.312,.243);
  }
  for (const y of [terrace+2.93,spring-.157]) rect(m.patina,river,cx,y,portico,half*2,.168,.264);
  rect(m.line,river,cx,spring-.259,portico+.137,half*2,.044,.034);
  if (centre) {
    for (const t of pair) {
      rect(m.glass,river,t*1.593,terrace+1.447,portico+.113,1.024,2.891,.021);
      rect(m.brass,river,t*1.133,terrace+1.447,portico+.131,.048,2.9,.063);
      rect(m.brass,river,t*1.22,terrace+1.275,portico+.179,.04,.719,.081);
    }
  }
}

function serviceRoof(k: Fifteen) {
  const {m,box,plan,rect,drum}=k;
  // Keep the two wings clear of the re-entrant service court behind.
  for (const [x,z,w,d,h] of [[-11,-24.07,26.07,5.64,3.572],[23.74,-25.45,25.6,8.1,4.121],[42.4,-22.7,6.5,11.32,3.239]]) {
    box(m.base,x,terrace+h/2,z,w,h,d);
    box(m.slate,x,terrace+h+.066,z,w+.311,.17,d+.263);
    for (const t of pair) {
      box(m.frame,x,terrace+h*.48,z+t*d/2,w-.836,h*.71,.047);
      for (let j=0;j<8;j++) box(m.slate,x,terrace+h*(.196+j*.079),z+t*(d/2+.053),w-.686,.107,.122);
    }
    for (let i=0;i<Math.floor(w/4);i++) {
      const u=x-w/2+2+4*i;
      drum(m.slate,u,terrace+h+.405,z,1.286,.547,1.212);
      drum(m.frame,u,terrace+h+.685,z,1.117,.042,1.096);
      drum(m.slate,u,terrace+h+.745,z,.242,.159,.23);
      for (let j=0;j<3;j++) box(m.slate,u,terrace+h+.731,z,2.14,.032,.039,j*pi/3);
    }
  }
  plan.forEach((a,i)=>{
    const b=plan[(i+1)%plan.length];
    if (i===4) return;
    const f=front(a,b), w=length(a,b);
    rect(m.base,f,0,terrace+.393,-.108,w,.802,.235);
    rect(m.trim,f,0,terrace+.831,-.127,w+.144,.098,.319);
  });
  // Open metal rails between the parapet piers continue on either
  // side of the centre door. The visitor can see over the coping.
  box(m.trim,.22,terrace+.189,-.154,86.23,.385,.382);
  box(m.trim,.22,terrace+.395,-.154,86.275,.086,.461);
  box(m.patina,.22,terrace+1.158,-.171,86.21,.076,.122);
  for (let i=-9;i<=9;i++) {
    const u=i*4.73;
    box(m.stone,u,terrace+.629,-.18,.512,1.257,.557);
    box(m.trim,u,terrace+1.266,-.184,.678,.119,.664);
    if (i===9) break;
    for (let j=1;j<13;j++) {
      const x=u+.181+j*4.368/13;
      m.patina.strut([x,terrace+.416,-.17],[x,terrace+1.154,-.17],.038);
    }
  }
}

export function crown(k: Fifteen) {
  serviceRoof(k);
  for (const t of pair) pavilion(k,t*28.03,7.323,roofTop-2.72);
  pavilion(k,0,10,roofTop);
  dining(k);
}

