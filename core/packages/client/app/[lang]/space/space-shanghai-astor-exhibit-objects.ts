import { DoubleSide } from 'three';
import { pair, seq, shift, tau } from './space-bund-astor-kit';
import { ribbon, type Face } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';
import { banker } from './space-shanghai-astor-exhibit-light';
import { ringFace } from './space-shanghai-astor-exhibit-plan';

// A small original print of the trusses. The museum photographs stay
// outside the model, including the book covers and the framed pictures.
export function bridgePrint(k: ReadingKit, f: Face, width: number, framed = true) {
  const {m,box,print,stroke}=k;
  const h=width*.568;
  if (framed) {
    box(f,0,0,0,width*1.112,h*1.191,.024,m.dark);
    print(f,0,0,.014,width*1.062,h*1.101,m.cloth);
  }
  print(f,0,0,.016,width,h,m.mist);
  print(f,0,-h*.298,.018,width,h*.406,m.ink);
  for (const i of seq(12)) {
    const w=width/12;
    const height=h*(.149+.166*((13*i+2)%9)/8);
    print(f,(i-5.5)*w,-h*.119+height/2,.02,w*.953,height,i%3?m.cool:m.marble);
    print(f,(i-5.5)*w,-h*(.324+.039*Math.sin(i*1.33)),.02,w*.556,h*.016,m.gilt);
  }
  print(f,0,-h*.119,.022,width,h*.06,m.dark);
  const beam = width*.009;
  for (const s of pair) {
    const tip=(j:number):[number,number]=> [width*s*(.026+j*.115),h*(.144-Math.abs(j-2)*.05)];
    for (const i of seq(4)) {
      stroke(f,tip(i),tip(i+1),.023,beam,m.dark);
      stroke(f,tip(i+i%2),[width*s*(.026+.115*(i+1-i%2)),-h*.11],.024,beam,m.dark);
    }
  }
}

export function flowerJar(k: ReadingKit,f: Face,large=false) {
  const {m,profile,g,diamond}=k;
  const scale=large?1.67:1;
  const vase: Face=(x,y,z=0)=>f(x*scale,y*scale,z*scale);
  profile(vase,[[.108,.041],[.084,.037],[.063,.054],[.012,.046],[0,.033]],large?m.ink:m.bronze,8);
  const count=large?10:6;
  for(const i of seq(count)) {
    const t=tau*i/count, d=(large?.153:.058)*(.97-.233*Math.sin(2.5*i));
    const y=.164+.037*Math.sin(1.6*i)+(large?.067:.0);
    const head=vase(d*Math.cos(t),y,d*Math.sin(t));
    g.beam(vase(0,.049),head,.005*scale,m.pine);
    diamond(head,(large?.026:.039)*scale,.035*scale,[m.white,m.cloth,m.curtains][i%3]);
  }
}

export function palm(k: ReadingKit, f: Face, factor=1) {
  const {m,profile,g}=k;
  const p:Face=(x,y,z=0)=>f(x*factor,y*factor,z*factor);
  profile(p,[[.416,.203],[.397,.203],[.018,.126],[0,.119]],m.terrazzo,6);
  k.cyl(p,0,.394,0,.194*factor,.018*factor,m.dark,.191*factor,6);
  m.pine.side=DoubleSide;
  for (const i of seq(12)) {
    const a=tau*i*.382, d=.281+.022*i, len=1.497-.081*i;
    const at=(r:number,y:number,off=0)=>p(r*Math.cos(a)-off*Math.sin(a),y,r*Math.sin(a)+off*Math.cos(a));
    const point=(t:number,side:number) => {
      const spread=Math.sin(.14+2.86*t);
      return at(d*(.272+t*.728),.347+len*(.467+.496*t)+.207*Math.sin(t*Math.PI)
        +Math.abs(side)*.039*spread,side*(.102+.017*Math.sin(i))*spread);
    };
    g.beam(at(.072,.367),point(0,0),.013*factor,m.pine);
    const strip=(s:number)=>seq(6).map(j=>point(j/5,s));
    ribbon(g,strip(-1),strip(0),m.pine);
    ribbon(g,strip(0),strip(1),m.pine);
  }
}

export function tribute(k: ReadingKit,f: Face) {
  const {m,disc,box}=k;
  const stand=shift(f,0,.161,0);
  for (const s of pair) box(f,.092*s,.046,.012,.036,.092,.136,m.leather);
  disc(stand,0,0,0,.309,.309,.017,m.gilt,24);
  disc(stand,0,0,.009,.298,.298,.009,m.blue,24);
  disc(stand,0,0,.015,.226,.226,.006,m.gilt,24);
  for(const i of seq(16)) {
    const a=tau*i/16;
    k.diamond(stand(.132*Math.cos(a),.132*Math.sin(a),.017),.011,.012,m.mist);
  }
  k.print(stand,0,-.005,.021,.14,.009,m.red);
}

export function balance(k: ReadingKit,f: Face) {
  const {m,box,cyl,g}=k;
  box(f,0,.018,0,.155,.036,.107,m.dark);
  cyl(f,0,.199,0,.008,.337,m.bronze,.006,6);
  box(f,0,.314,0,.312,.011,.011,m.gilt);
  for (const s of pair) {
    const x=s*.142;
    const y=.17+s*.008;
    for (let j=0; j<3; j++) {
      const t=tau*j/3;
      g.beam(f(x,.316),f(x+.063*Math.cos(t),y,.063*Math.sin(t)),.003,m.bronze);
    }
    cyl(f,x,y,0,.038,.014,m.gilt,.068,10);
  }
}

function fan(k: ReadingKit, f: Face) {
  const {m,box,disc,g}=k;
  box(f,0,.022,0,.218,.043,.179,m.bronze);
  k.cyl(f,0,.171,0,.052,.282,m.bronze,.021,8);
  disc(f,0,.352,0,.087,.087,.166,m.bronze,10);
  for (const z of [.086,-.036]) k.oval(f,0,.352,z,.437,.437,.006,m.bronze,18);
  k.oval(f,0,.352,.11,.167,.167,.006,m.bronze,14);
  for (const i of seq(16)) {
    const t=tau*i/16, c=Math.cos(t), s=Math.sin(t);
    g.beam(f(.031*c,.352+.031*s,.118),f(.217*c,.352+.217*s,.086),.006,m.bronze);
    g.beam(f(.217*c,.352+.217*s,.086),f(.217*c,.352+.217*s,-.044),.005,m.bronze);
    if(i%4===0) {
      const blade:Face=(u,h,v=0)=>f(u*c-h*s,.352+u*s+h*c,v);
      k.cutout(blade,[[.016,.008],[.15,-.05],[.19,-.018],[.177,.072],[.114,.073]],.016,m.silver);
    }
  }
}

function cabinet(k: ReadingKit, f: Face) {
  const {box,m,sheet}=k;
  for(const side of pair) {
    box(f,side*.628,.649,0,.062,1.043,.442,m.dark);
    for(const v of pair) {
      box(f,side*.594,.082,v*.154,.092,.169,.089,m.leather);
      box(f,side*.187,.071*v+.613,.217,.054,.019,.073,m.bronze);
    }
  }
  box(f,0,.646,-.178,1.259,1.013,.041,m.leather);
  for (const y of [.169,.51,.859,1.164]) box(f,0,y,0,1.294,.038,.426,m.wood);
  box(f,0,1.207,0,1.344,.059,.468,m.dark);
  for(const i of [-1,0,1]) {
    box(f,i*.571,.672,.195,.054,.972,.038,m.dark);
    for(const j of seq(3)) box(f,i*.387,.227+j*.33,-.043,.271,.067,.204,j===2?m.ink:m.cloth);
  }
  sheet(f,0,.659,.185,1.16,.945);
  banker(k,shift(f,-.34,1.237,.011));
  fan(k,shift(f,.34,1.237,0));
}

function spindleSeat(k: ReadingKit, f: Face) {
  const {m,box,cyl}=k;
  box(f,0,.422,0,.493,.051,.443,m.wood);
  for(const s of pair) {
    for(const v of pair) {
      const y=v<0?.834:.631;
      cyl(f,s*.218,y/2,v*.191,.023,y,m.leather,.029,7);
    }
    box(f,s*.217,.631,0,.057,.054,.45,m.wood);
  }
  box(f,0,.818,-.194,.513,.065,.079,m.wood);
  for(const i of seq(6)) cyl(f,(i-2.5)*.069,.61,-.195,.013,.37,m.leather,.017,5);
}

export function vestibuleCollection(k: ReadingKit) {
  const {m,box,print}=k;
  const low=(a:number,r:number)=>shift(ringFace(a,r),0,.023,0);
  cabinet(k,low(1.457,2.133));
  palm(k,low(2.43,1.831),.881);
  const console=low(-1.697,2.076);
  box(console,0,.757,0,.819,.083,.35,m.wood);
  for(const s of pair) {
    for(const v of pair) box(console,s*.346,.358,.134*v,.042,.716,.046,m.leather);
    spindleSeat(k,low(-1.7+s*.385,1.939));
  }
  flowerJar(k,shift(console,0,.798,0),true);
  box(ringFace(-1.696,2.396),0,2.282,0,.587,.412,.14,m.dark);
  bridgePrint(k,shift(ringFace(-1.696,2.321),0,2.282,0),.826);
  const table=low(-.953,2.071);
  box(table,0,.703,0,.86,.044,.421,m.wood);
  for(const a of pair) {
    for(const b of pair) box(table,.361*a,.342,.168*b,.047,.683,.041,m.wood);
    bridgePrint(k,shift(table,.192*a,.824,-.03),.298);
  }
  const sign=low(-2.425,1.826);
  k.cyl(sign,0,.023,0,.146,.047,m.dark,.114,12);
  k.cyl(sign,0,.411,0,.016,.798,m.dark,.016,7);
  box(sign,0,1.013,0,.424,.572,.032,m.dark);
  print(sign,0,1.013,.017,.397,.541,m.white);
  k.caption(sign,labels.securities,0,1.193,.021,.32,.041,m.ink);
  for(const i of seq(8)) print(sign,0,1.106-.039*i,.022,i%3?.304:.241,.008,m.cool);
}
