import { localFace } from './space-shanghai-block';
import { both, mezz, type Start } from './space-shanghai-expo-star-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Freestanding screens and sightlines follow the opening installation
// photographs. All prints, reliefs and sculptures here are original
// geometric studies, not copies or an inventory of a particular show.
const left=Math.PI/2, right=-Math.PI/2, front=0, back=Math.PI;
type Work='estuary'|'arc'|'weave'|'fold'|'relief'|'nocturne'|'ore'|'tide'|'yard';

function print(k:Start,x:number,y:number,z:number,heading:number,w:number,h:number,work:Work,seed=0) {
  const {m}=k,f=localFace(x,z,heading);
  const ink=[m.indigo,m.ochre,m.jade,m.cinnabar,m.blue,m.iron];
  const p=(u:number,v:number,r:number):Vec3=>f((u-.5)*w,y+(v-.5)*h,r);
  function fill(c:Members,l:number,b:number,r:number,t:number,d:number) {
    c.quad(p(l,b,d),p(l,t,d),p(r,t,d),p(r,b,d));
  }
  function dot(c:Members,u:number,v:number,r:number,d:number,segments=26) {
    const a=p(u,v,d),ry=r*Math.min(1,w/h),rx=ry*h/w;
    const pt=(i:number)=>p(u+rx*Math.cos(i*2*Math.PI/segments),v+ry*Math.sin(i*2*Math.PI/segments),d);
    for(let i=0;i<segments;i++) c.triangle(a,pt(i),pt(i+1));
  }
  const edge=work==='estuary'?m.iron:m.oak;
  for(const j of [0,1]) {
    edge.quad(p(j,0,0),p(j,1,0),p(j,1,.056),p(j,0,.056));
    edge.quad(p(0,j,0),p(1,j,0),p(1,j,.056),p(0,j,.056));
    m.iron.strut(p(j,0,.056),p(j,1,.056),.018);
    m.iron.strut(p(0,j,.056),p(1,j,.056),.018);
  }
  const night=work==='nocturne'||work==='arc';
  fill(work==='ore'?m.iron:night?m.indigo:m.paper,0,0,1,1,.054);
  // The captions are shallow, separate objects on the wall.
  if(w>1.05) {
    const l=w*.5+.08,b=y-Math.min(h*.29,.395);
    m.deck.quad(f(l+.185,b,.01),f(l+.185,b+.126,.01),f(l,b+.126,.01),f(l,b,.01));
    for(let j=0;j<4;j++) {
      const t=b+.098-.021*j;
      m.iron.strut(f(l+.014,t,.014),f(l+(j===0?.091:.163),t,.014),j===0?.009:.004);
    }
  }

  if(work==='ore') {
    // Radial relief in a dark stone ground. Each successive course has
    // its own edge profile, avoiding a flat repeated concentric texture.
    const sections=42,rings=6;
    const pt=(i:number,j:number):Vec3=>{
      const a=(i%sections+j*.217)*2*Math.PI/sections;
      const r=(.057+j*.054)*(.995+.104*Math.cos(3*a+.362*j)+.073*Math.cos(7*a+seed)+.063*Math.cos((i%sections)*9.736+j));
      return p(.485+r*Math.cos(a),.493+r*Math.sin(a),.063+.012*(rings-j)+.009*Math.cos(a*5));
    };
    const tones=[m.steel,m.silver,m.shadow,m.silver,m.paper,m.iron,m.steel,m.shadow];
    for(let j=0;j<rings;j++) for(let i=0;i<sections;i++) {
      const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
      const q=Math.floor(4+3.9*Math.sin(2.712*i+5.731*j));
      tones[q].triangle(a,b,d);
      tones[(q+2+j%2)%tones.length].triangle(b,c,d);
    }
    for(let j=0;j<3;j++) {
      const u=.13+j*.014;
      fill(j===0?m.cinnabar:m.ochre,u,.083,u+.007,.851-.073*j,.172);
    }
  } else if(work==='tide') {
    const tides=[m.iron,m.jade,m.indigo,m.ochre,m.blue,m.jade,m.iron];
    for(let j=0;j<17;j++) {
      const bend=(u:number)=>.28+.024*j+.165*Math.sin(4.86*u+.5*seed+j*.108)+.035*Math.cos(12.102*u+.587*j);
      const ink=tides[(seed+Math.floor(j/2))%tides.length],d=.058+.0016*j;
      const thick=.005+.016*(.5+.5*Math.sin(j*.763));
      for(let i=0;i<23;i++) {
        const a=.045+.91*i/23,b=.045+.91*(i+1)/23;
        ink.quad(p(a,bend(a),d),p(a,bend(a)+thick,d),p(b,bend(b)+thick,d),p(b,bend(b),d));
      }
    }
    dot(m.cinnabar,.26+.038*seed,.755,.068,.091,22);
    fill(m.shadow,.831,.094,.947,.105,.093);
  } else if(work==='yard') {
    const dims=[m.iron,m.steel,m.jade,m.shadow,m.ochre,m.indigo];
    fill(m.steel,.092,.14,.904,.21,.06);
    fill(m.shadow,.037,.229,.728,.253,.062);
    dot(m.cinnabar,.36,.712,.165,.065);
    for(let j=0;j<9;j++) {
      const u=.098+j*.0915,r=.383+.483*Math.abs(Math.sin(seed+j*.777)),d=.069+j*.0021;
      const pig=dims[(j+seed)%dims.length];
      pig.quad(p(u,.163,d),p(u+.127,r,d),p(u+.159,r,d),p(u+.022,.163,d));
      pig.triangle(p(u+.03,.171,d),p(u-.094,.663,d),p(u-.071,.687,d));
    }
    for(let i=0;i<7;i++) {
      const b=.052+i*.052;
      fill(m.iron,b,.823,b+.036,.83,.095);
    }
  } else if(work==='estuary'||work==='nocturne') {
    const q=(u:number,j:number)=>.504-.089*j+.073*Math.sin(u*9.23+j+seed)+.069*Math.cos(u*23.71-j*1.1);
    dot(night?m.paper:m.cinnabar,.762,.666,.21,.061,36);
    for(let j=0;j<4;j++) {
      const c=(night?[m.steel,m.jade,m.indigo,m.iron]:[m.ochre,m.jade,m.indigo,m.blue])[j];
      for(let i=0;i<35;i++) {
        const a=i/35,b=(i+1)/35,d=.064+.003*j;
        c.quad(p(a,0,d),p(a,q(a,j),d),p(b,q(b,j),d),p(b,0,d));
      }
    }
    for(let i=0;i<44;i++) {
      const t=(i*.206287+seed*.131)%1;
      const a=.04+t*.867, b=.049+.169*((i*.371)%1);
      fill(ink[(i+seed)%5],a,b,a+.05*(1+.71*Math.sin(i*.73)),b+.012,.081+i*.00022);
    }
    for(let j=0;j<8;j++) {
      const u=.09+.086*j,v=.413+.068*Math.cos(j*.73+seed),r=.76*h/w;
      const c=(night?[m.ochre,m.paper,m.cinnabar]:[m.iron,m.paper,m.cinnabar])[j%3];
      const d=.094+j*.0011;
      c.triangle(p(u,v,d),p(u,v+.29,d),p(u+.085*r,v+.043,d));
      c.quad(p(u-.031*r,v-.033,d),p(u-.041*r,v,d),p(u+.098*r,v,d),p(u+.074*r,v-.05,d));
    }
  } else if(work==='weave') {
    for(let i=0;i<37;i++) {
      const a=.032+.936*i/37;
      fill(ink[(i*7+(i%4)+seed)%6],a,.035,a+.024,.969,.06);
      const t=.47+.289*Math.sin(i*.17+seed);
      fill(ink[(i+1+seed)%5],a,t,a+.008,t+.189,.063);
    }
    for(let j=0;j<9;j++) {
      const v=.092+j*.101;
      fill(j%2?m.ochre:m.paper,.056,v,.945,v+.005+.001*(j%3),.066);
    }
  } else if(work==='arc') {
    dot(seed%2?m.cinnabar:m.ochre,.42,.59,.341,.064);
    dot(m.indigo,.508,.614,.279,.068);
    dot(seed%2?m.ochre:m.cinnabar,.64,.458,.219,.072);
    for(let i=0;i<16;i++) {
      const t=2*Math.PI*i/16;
      dot(i%5===0?m.ochre:m.paper,.5+.409*Math.cos(t),.5+.388*Math.sin(t),.007+.001*((i+seed)%4),.078,9);
    }
    for(let j=0;j<5;j++) {
      const q=.116+.021*j;
      fill(j%2?m.steel:m.jade,.274,q,.91,q+.011,.073);
    }
  } else if(work==='fold') {
    // Fanned triangular folds each have two differently lit sides.
    for(let j=0;j<12;j++) {
      const x=.084+j*.07,h=.631+.219*Math.cos(seed*.44+j*.83);
      const y=.165+.076*Math.sin(j*.59+seed);
      const a=p(x,y,.063),b=p(x+.032,y+.014,.102);
      const c=p(x+.032,h,.109),d=p(x,h+.017,.063);
      ink[(seed+j)%6].quad(a,d,c,b);
      ink[(seed+6-j%2)%6].quad(b,c,p(x+.067,h-.051,.063),p(x+.067,y+.026,.063));
    }
  } else {
    // Glazed half-domes stand proud of the pale board.
    for(let j=0;j<6;j++) {
      const x=.207+.288*(j%3)+.065*Math.sin(j*2.1),y=.245+.461*Math.floor(j/3)+.092*Math.cos(j*1.12);
      const radius=Math.min(h,w)*(.104+.017*Math.cos(j*2.43));
      const v=(i:number,n:number):Vec3=>{
        const a=i*Math.PI/6,b=n*Math.PI/8;
        return p(x+Math.cos(a)*radius/w*Math.cos(b),y+Math.sin(a)*radius/h*Math.cos(b),.061+radius*.748*Math.sin(b));
      };
      const c=j===seed%6?m.ochre:m.blue;
      for(let i=0;i<12;i++) {
        for(let n=0;n<3;n++) c.quad(v(i,n),v(i,n+1),v(i+1,n+1),v(i+1,n));
        c.triangle(v(i,3),v(i,4),v(i+1,3));
      }
    }
  }
}

// Cast rings, elliptical in section. Narrow feet and a pale stepped base
// make the changing profile legible from both levels of the museum.
function sculpture(k:Start,x:number,z:number,scale:number,variant:number,y=0) {
  const {m,box}=k,t=y+.473*scale;
  box(m.shadow,x,y+.072*scale,z,1.419*scale,.144*scale,1.293*scale);
  box(m.wall,x,y+.287*scale,z,1.573*scale,.371*scale,1.399*scale);
  box(m.iron,x,t+.059*scale,z,.924*scale,.124*scale,.434*scale);
  if(variant>=2) {
    // Flat cut-steel vanes on the western plinth and its small upper study.
    for(let j=0;j<11;j++) {
      const q=j*.354+variant*.553;
      const at=(radius:number,dy:number,da:number):Vec3=>[x+Math.cos(q+da)*radius*scale,
        t+dy*scale,z+Math.sin(q+da)*radius*scale];
      const a=at(.116,.071,0),b=at(.743,1.413+.469*Math.sin(q*1.56),.293);
      const c=at(.329,1.895+.304*Math.cos(q*2.875),.672),d=at(.074,.105,.491);
      const color=variant===2?[m.steel,m.iron,m.silver,m.steel][j%4]:[m.brass,m.ochre,m.brass][j%3];
      color.triangle(a,b,c); color.triangle(a,c,d);
      m.brass.strut(a,b,.026*scale);
      m.iron.strut(c,d,.031*scale);
    }
    return;
  }
  for(let j=-1;j<=1;j++) {
    const angle=.86*j+.505*variant;
    const ring=(i:number,r:number,h:number,d:number):Vec3=>{
      const a=i*Math.PI/18;
      const u=(r*Math.sin(a)+j*.19+Math.sin(2*a)*.092)*scale;
      return [x+u*Math.cos(angle)-d*scale*Math.sin(angle),t+(1.055+h*Math.cos(a))*scale,z+u*Math.sin(angle)+d*scale*Math.cos(angle)];
    };
    const c=variant%2?m.brass:[m.indigo,m.cinnabar,m.ochre][j+1];
    for(let i=0;i<36;i++) {
      const p1=(n:number)=>ring(n,.616,1,-.07),p2=(n:number)=>ring(n,.616,1,.07);
      const q1=(n:number)=>ring(n,.462,.84,-.07),q2=(n:number)=>ring(n,.462,.84,.07);
      c.quad(p1(i),p2(i),p2(i+1),p1(i+1));
      c.quad(q2(i),q1(i),q1(i+1),q2(i+1));
      c.quad(p2(i),q2(i),q2(i+1),p2(i+1));
      c.quad(q1(i),p1(i),p1(i+1),q1(i+1));
    }
  }
}

function galleryScreens(k:Start) {
  const {m,box}=k;
  function screen(x:number,z:number,width:number,h:number,one:Work,two:Work,seed:number,y=0) {
    box(m.wall,x,y+h/2,z,.264,h,width);
    box(m.iron,x,y+.037,z,.286,.074,width-.094);
    print(k,x-.133,y+h*.521,z,left,width*.782,h*.724,one,seed);
    print(k,x+.133,y+h*.521,z,right,width*.703,h*.686,two,seed+2);
  }
  screen(-29.329,.71,3.642,3.567,'ore','weave',1);
  screen(-16.346,-.174,3.371,3.229,'fold','yard',4);
  screen(10.674,-.157,3.891,3.447,'yard','tide',5);
  // The framing wall stops short of both long walls, leaving a loop
  // around its reverse and a view to the glazed gable from the mezzanine.
  screen(35.647,0,10.277,3.619,'estuary','weave',0);
  screen(25.712,.093,3.882,3.572,'yard','arc',2);
  for(const side of both) {
    const z=.093+side*1.894;
    box(m.wall,24.502,1.787,z,2.188,3.574,.215);
    print(k,24.5,1.831,z+side*.108,side===1?front:back,1.797,2.656,side===1?'weave':'fold',3);
  }

  box(m.wall,-10.526,1.58,.752,5.551,3.16,.205);
  print(k,-10.526,1.658,.855,front,4.626,2.324,'tide',2);
  for(let i=-1;i<=1;i++) print(k,-10.526+i*1.631,1.61,.648,back,1.302,1.891,'fold',i+4);

  screen(-17.116,.135,2.367,2.783,'weave','fold',2,mezz);
  screen(-2.219,-.14,2.846,2.823,'arc','yard',3,mezz);
  screen(10.837,.083,2.853,2.817,'tide','relief',1,mezz);
  box(m.wall,-10.748,mezz+1.339,-.774,5.291,2.678,.197);
  print(k,-10.748,mezz+1.379,-.674,front,4.622,1.902,'nocturne',3);
  print(k,-10.748,mezz+1.372,-.873,back,4.134,1.931,'weave',1);
}

function sideGalleries(k:Start) {
  for(const side of both) {
    const z=side*7.224,face=side>0?back:front;
    const sites:[number,number,number,Work,Work][]=[
      [-27.364,3.569,4.429,'weave','yard'],[-21.328,4.54,2.56,'tide','arc'],
      [-15.2,2.133,2.311,'arc','weave'],[-9.12,3.942,2.615,'yard','nocturne'],
      [21.28,4.523,3.113,'weave','fold'],[33.44,4.255,2.601,'tide','weave'],
      [39.52,2.854,3.517,'yard','arc'],
    ];
    for(const [i,[x,w,h,n,s]] of sites.entries()) {
      print(k,x,h*.5+.787,z,face,w,h,side>0?s:n,i+2);
    }
  }
  sculpture(k,-23.493,-.573,.916,2);
  sculpture(k,-4.886,.844,.992,0);
  sculpture(k,27.394,-4.351,1.147,1);
  sculpture(k,6.762,.342,.759,3,mezz);
}

export function startGallery(k:Start) {
  galleryScreens(k);
  sideGalleries(k);
}
