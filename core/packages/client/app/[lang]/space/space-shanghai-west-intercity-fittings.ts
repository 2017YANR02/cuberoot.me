import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { type IC, signs, pi, twoPi } from './space-shanghai-west-intercity-kit';

export function vase(k:IC,x:number,y:number,z:number,s=1) {
  const {m,drum,ellipse}=k;
  drum(m.glass,x,y+.139*s,z,.091*s,.278*s,.068*s,13);
  drum(m.steel,x,y+.278*s,z,.074*s,.008*s,.074*s,13);
  for(let i=0;i<13;i++){
    const a=i*2.39996,r=s*(.064+.095*(i%5)/4);
    const point:Vec3=[x+r*Math.sin(a),y+s*(.439+.119*Math.cos(i*1.8)),z+r*Math.cos(a)];
    m.leaf.strut([x,y+.036*s,z],point,.004*s);
    for(const d of signs){
      const t=a+d*1.24;
      const base:Vec3=[x+.683*(point[0]-x),point[1]-.117*s,z+.683*(point[2]-z)];
      const tip:Vec3=[base[0]+s*.099*Math.cos(t),base[1]+s*.091,base[2]+s*.099*Math.sin(t)];
      const side=(q:number):Vec3=>[(base[0]+tip[0])*.5-q*.024*s*Math.sin(t),
        tip[1]-.022*s,(base[2]+tip[2])*.5+q*.024*s*Math.cos(t)];
      m.leaf.quad(base,side(-1),tip,side(1));
    }
    ellipse(i%3===0?m.plaster:m.moss,...point,.052*s,.046*s,.049*s,6);
  }
}

export function cup(k:IC,x:number,y:number,z:number,scale=1) {
  const {m,drum}=k;
  drum(m.china,x,y+.007*scale,z,.095*scale,.014*scale,.101*scale,12);
  drum(m.china,x,y+.055*scale,z,.041*scale,.083*scale,.061*scale,12);
  drum(m.bronze,x,y+.098*scale,z,.052*scale,.004*scale,.052*scale,12);
  const ear=Array.from({length:7},(_,i):Vec3=>[x+scale*(.046+.042*Math.sin(i*pi/6)),
    y+scale*(.06+.029*Math.cos(i*pi/6)),z]);
  m.china.chain(ear,.01*scale,5);
}

export function coffeeTable(k:IC,x:number,y:number,z:number,r:number,h:number,top:Members) {
  const {m,drum}=k;
  drum(m.black,x,y+h*.462,z,r*.53,h*.915,r*.259,15);
  drum(top,x,y+h-.025,z,r,.046,r,20);
}

// The carved lounge chairs have low wraparound backs and a separate cushion.
// Their open ends point towards local +Z.
export function armchair(k:IC,b:Members,x:number,y:number,z:number,a:number,wide=1) {
  const {m,soft}=k;
  const c=Math.cos(a),s=Math.sin(a);
  const at=(u:number,h:number,d:number):Vec3=>[x+u*c-d*s,y+h,z+u*s+d*c];
  for(const i of signs)for(const j of signs)
    m.black.strut(at(i*.335*wide,.016,j*.308),at(i*.283*wide,.242,j*.266),.036,6);
  soft(b,...at(0,.283,0),.9*wide,.227,.812,.107,a);
  soft(b,...at(0,.436,.055),.727*wide,.161,.656,.079,a);
  const edge=(t:number,v:number,inside:boolean) => {
    const fx=(inside?.365:.46)*wide*(.92+.12*v),fz=(inside?.304:.402)*(.91+.167*v);
    const h=.247+v*(.535+.117*Math.cos(t));
    return at(fx*Math.sin(t),h,-.033-fz*Math.cos(t));
  };
  for(let i=0;i<18;i++){
    const l=-2.194+4.388*i/18,r=l+4.388/18;
    const a=edge(l,0,false),b0=edge(l,1,false),c0=edge(r,1,false),d=edge(r,0,false);
    const e=edge(l,0,true),f=edge(l,1,true),g=edge(r,1,true),h=edge(r,0,true);
    b.quad(a,b0,c0,d);
    b.quad(h,g,f,e);
    b.quad(b0,f,g,c0);
    if(i===0)b.quad(a,e,f,b0);
    if(i===17)b.quad(d,c0,g,h);
  }
}

export function sofa(k:IC,b:Members,x:number,y:number,z:number,a:number,w:number,cushion:Members) {
  const {m,soft}=k;
  const c=Math.cos(a),s=Math.sin(a);
  const at=(u:number,h:number,d:number):Vec3=>[x+u*c-d*s,y+h,z+u*s+d*c];
  for(const i of signs) {
    for(const j of signs)m.black.strut(at(i*(w*.5-.104),.01,j*.358),at(i*(w*.5-.136),.208,j*.333),.041,5);
    soft(b,...at(i*(.5*w-.088),.474,0),.176,.597,.878,.059,a);
    soft(cushion,...at(i*(.5*w-.425),.631,-.088),.412,.426,.172,.079,a,-.21,i*.13);
  }
  soft(b,...at(0,.249,.005),w-.16,.223,.851,.059,a);
  soft(b,...at(0,.424,.059),w-.325,.196,.672,.066,a);
  soft(b,...at(0,.604,-.36),w-.256,.619,.176,.068,a,-.106);
}

// Four monochrome prints share the same pale mat used in the hotel photos.
// Original reliefs suggest the riverside skyline, with no embedded imagery.
export function prints(k:IC,x:number,y:number,z:number,a:number,size=.53) {
  const {m,box}=k;
  const s=Math.sin(a),c=Math.cos(a);
  const at=(u:number,h:number,d:number):Vec3=>[x+u*c-d*s,y+h,z+u*s+d*c];
  for(const i of signs)for(const j of signs) {
    const u=i*size*.565,h=j*size*.548;
    box(m.black,...at(u,h,.028),size,.889*size,.039,a);
    box(m.plaster,...at(u,h,.052),.96*size,.849*size,.017,a);
    for(let t=0;t<14;t++) {
      const l=size*(.105+.382*(.5+.5*Math.sin(1.743*t+i*.55+j*.69))**2);
      const o=u+(t-6.5)*size*.043;
      box(t%3===0?m.graphite:m.ash,...at(o,h-.202*size+.5*l,.062),size*.039,l,.006,a);
    }
    box(m.graphite,...at(u,h-size*.24,.065),size*.623,.008,.007,a);
  }
}

export function tableLamp(k:IC,x:number,y:number,z:number,h:number) {
  const {m,drum,ellipse}=k;
  drum(m.black,x,y+.014,z,.094,.028,.094,10);
  drum(m.brass,x,y+h*.45,z,.014,h*.89,.014,9);
  ellipse(m.lamp,x,y+h-.119,z,.137,.139,.137,10);
}

export function downlight(k:IC,x:number,y:number,z:number,r=.078) {
  k.drum(k.m.black,x,y-.008,z,r,.019,r,10);
  k.drum(k.m.lamp,x,y-.02,z,r*.772,.012,r*.77,10);
}

export function potted(k:IC,x:number,y:number,z:number,scale=1) {
  const {m,drum,ellipse}=k;
  drum(m.black,x,y+.303*scale,z,.191*scale,.606*scale,.244*scale,12);
  drum(m.brass,x,y+.605*scale,z,.244*scale,.015*scale,.246*scale,12);
  drum(m.walnut,x,y+.616*scale,z,.231*scale,.007*scale,.231*scale,12);
  for(let i=0;i<11;i++){
    const a=i*twoPi/11,h=(.74+.234*(1+Math.sin(3.17*i)))*scale;
    const r=(.159+.096*Math.sin(5.163*i))*scale;
    const tip:Vec3=[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
    m.leaf.strut([x,y+.619*scale,z],tip,.012*scale);
    ellipse(i%4?m.leaf:m.moss,...tip,.127*scale,.152*scale,.125*scale,6);
  }
}
