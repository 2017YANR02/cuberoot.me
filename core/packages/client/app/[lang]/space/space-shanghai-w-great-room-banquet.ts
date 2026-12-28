import type { Face } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { tau, type Events } from './space-shanghai-w-great-room-kit';
import { mega, split } from './space-shanghai-w-great-room-plan';

function chair(k: Events,f: Face) {
  const {batch,box,m}=k;
  const black=batch(m.black), seat=batch(m.charcoal);
  for(const s of [-1,1])for(const v of [-1,1]) {
    black.strut(f(.232*s,.001,.239*v),f(.199*s,.423,.195*v),.034);
  }
  box(f,[.495,.084,.469],[0,.439,0],m.charcoal);
  // Curved upholstered backs are raked away from the place setting.
  const p=(i: number,h: number,t: number)=>{
    const a=i*.773;
    return f(.342*Math.sin(a),h,.263*Math.cos(a)+.147*(h-.425)+t);
  };
  for(let i=-1;i<=0;i++) {
    const j=i+1;
    seat.quad(p(i,.411,0),p(j,.411,0),p(j,.922,.018),p(i,.922,.018));
    seat.quad(p(j,.433,-.042),p(i,.433,-.042),p(i,.917,-.028),p(j,.917,-.028));
    black.quad(p(i,.922,.018),p(j,.922,.018),p(j,.917,-.028),p(i,.917,-.028));
  }
  for(const s of [-1,1]) {
    const a=p(s,.411,0),b=p(s,.922,.018),c=p(s,.917,-.028),d=p(s,.433,-.042);
    if(s===1)seat.quad(a,d,c,b); else seat.quad(b,c,d,a);
  }
}

function cover(k: Events,f: Face) {
  const {batch,turned,m}=k;
  const top=.779, p=f(0,top,-.806);
  turned(p,[[.15,0],[.177,.024]],m.china,9,true);
  const cloth=batch(m.cream);
  cloth.quad(f(-.072,.808,-.941),f(-.072,.808,-.679),f(.019,.829,-.663),f(.019,.829,-.961));
  cloth.quad(f(.019,.829,-.961),f(.019,.829,-.663),f(.098,.808,-.686),f(.098,.808,-.932));
  for(const sign of [-1,1]) {
    const t=.236*sign;
    batch(m.mirror).quad(f(t-.011,.782,-.934),f(t-.011,.782,-.717),f(t+.011,.782,-.717),f(t+.024,.782,-.934));
  }
  const glass=f(.237,top,-1.053);
  batch(m.mirror).strut(glass,f(.237,.878,-1.053),.012);
  turned(glass,[[.008,.096],[.049,.133],[.042,.209]],m.clear,6);
}

function hydrangeas(k: Events,f: Face) {
  const {m,turned,batch}=k;
  // Slender cut-glass urns, crossing stems and white florets around a
  // denser core. Leave the view across the table open at seated eye level.
  turned(f(0,.779),[[.133,0],[.068,.056],[.047,.436],[.069,.746],[.163,.911]],m.clear,8);
  for(let i=0;i<5;i++) {
    const t=tau*i/5;
    batch(m.jade).strut(f(-.028*Math.cos(t),.802,-.028*Math.sin(t)),f(.095*Math.cos(t),1.813,.095*Math.sin(t)),.017);
  }
  turned(f(0,1.563),[[.089,0],[.239,.141],[.188,.328],[.099,.377]],m.china,7,true);
  for(let i=0;i<13;i++) {
    const t=i*2.39996, a=i/14, r=.223*Math.sqrt(1-a*a);
    const x=r*Math.cos(t), z=r*Math.sin(t), h=1.687+.262*a;
    const blossom=i%4===3?batch(m.cream):batch(m.china);
    const p=(j: number)=>f(x+.097*Math.cos(j*tau/5),h+(j%2?.021:-.019),z+.097*Math.sin(j*tau/5));
    for(let j=0;j<5;j++) {
      blossom.triangle(p(j),f(x,h+.085,z),p((j+1)%5));
      blossom.triangle(p((j+1)%5),f(x,h-.066,z),p(j));
    }
  }
}

function linen(k: Events,f: Face,w: number,d: number) {
  const {box,m,batch}=k;
  box(f,[w,.085,d],[0,.7365,0],m.charcoal);
  box(f,[w-.084,.633,d-.076],[0,.356,0],m.black);
  const edge=batch(m.charcoal);
  for(const s of [-1,1]) {
    const p=(i: number,y: number)=>f(s*(-w/2+i*w/64),y,s*(d/2+.022+(i%2)*.044*(1-y)));
    for(let i=0;i<64;i++)edge.quad(p(i,.038),p(i+1,.038),p(i+1,.769),p(i,.769));
    const end=(i: number,y: number)=>f(s*(w/2+.022+i%2*.041*(1-y)),y,-s*(-d/2+i*d/10));
    for(let i=0;i<10;i++)edge.quad(end(i,.024),end(i+1,.024),end(i+1,.767),end(i,.767));
  }
}

function drinks(k: Events,f: Face) {
  const {box,m,turned,disc}=k;
  box(f,[4.759,.163,1.157],[0,.092,0],m.black);
  box(f,[4.657,.892,1.13],[0,.591,0],m.brass);
  box(f,[4.818,.122,1.258],[0,1.089,0],m.stone);
  box(f,[4.411,.792,.046],[0,.589,.579],m.mirror);
  box(f,[4.601,.042,.12],[0,1.007,.581],m.amber);
  for(let i=-3;i<4;i++) {
    turned(f(i*.22,1.15,-.263),[[.068,0],[.066,.209],[.031,.246],[.031,.294]],i%3?m.clear:m.jade,6);
    disc(f(i*.22,1.453,-.263),.034,.032,m.brass,6);
    turned(f(i*.158,1.15,.224),[[.039,0],[.051,.129]],m.clear,6);
  }
  for(const s of [-1,1]) {
    disc(f(1.638*s,1.331,-.022),.178,.362,m.mirror,8,.113);
    disc(f(1.638*s,1.516,-.022),.142,.032,m.black,8);
  }
}

export function banquet(k: Events) {
  for(let i=0;i<4;i++) {
    const f=at(mega,-12.411+4.871*i,split,Math.PI/2);
    linen(k,f,17.544,1.455);
    for(const s of [-1,1])for(let j=0;j<14;j++) {
      const seat=at(f,(j-6.5)*1.214,1.171*s,s===1?0:Math.PI);
      chair(k,seat);
      cover(k,seat);
    }
    for(let j=-2;j<=2;j++)hydrangeas(k,at(f,j*3.64,0));
  }
  for(const x of [-10.543,.203])drinks(k,at(mega,x,-43.826));
}
