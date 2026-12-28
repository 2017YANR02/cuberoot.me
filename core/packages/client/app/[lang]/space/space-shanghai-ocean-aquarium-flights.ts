import { type Flight } from './space-shanghai-ocean-aquarium-layout';
import { box, deck, frame, span, type Kit, type Station } from './space-shanghai-ocean-aquarium-kit';

// Static escalator combs and separate, walkable treads. The pitch can
// bridge one stair, while the visible skirt closes the sides of each run.
export function escalator({m}:Kit,r:Flight,mode:'entry'|'ocean'|'return'|'glass') {
  const {f,len}=span(r.a,r.b),w=r.half,steps=r.steps,dy=(r.top-r.base)/steps;
  const y=(t:number)=>r.base+t*(r.top-r.base)/len;
  const cut=(t:number)=>Math.max(0,Math.min(len,t));
  const point=(t:number,h:number,v:number)=>f(t,y(cut(t))+h,v);
  const interval=len/steps;
  for(let i=0;i<steps;i++){
    const t=i*interval,u=t+interval,h=r.base+dy*(i+1);
    const next=i===steps-1?len+.115:u;
    const a=f(t,h,-w),b=f(t,h,w);
    m.belt.quad(f(t,h-dy,-w),f(t,h-dy,w),b,a);
    deck(m.tread,f,t,next,-w,w,h);
    deck(m.stripe,f,t+.014,t+.039,-w+.085,w-.085,h+.005);
    if(i%2===0){
      for(const sign of [-1,1])deck(m.steel,f,t+.09,t+.23,sign*(w-.17),sign*(w-.12),h+.004);
    }
  }
  for(const s of [-1,1]) {
    const v=w*s;
    m.navy.quad(point(0,-.31,v),point(0,.24,v),point(len,.24,v),point(len,-.31,v));
    m.steel.quad(point(0,.236,v),point(0,.236,v-s*.084),point(len,.236,v-s*.084),point(len,.236,v));
  }
  deck(m.belt,f,0,len,-w,w,r.base-.308,r.top-.308);
  for(const side of [-w,0,w]) {
    const c=side===0?0:side-Math.sign(side)*.052;
    const feet=.21,rail=1.055;
    for(const [t,u] of [[-.38,0],[0,len],[len,len+.38]]) {
      m.glass.quad(point(t,feet,c),point(t,rail,c),point(u,rail,c),point(u,feet,c));
      m.steel.strut(point(t,.192,c),point(u,.192,c),.102,4,.184);
      m.cyan.strut(point(t,.34,c),point(u,.34,c),.022);
      m.belt.strut(point(t,rail,c),point(u,rail,c),.089,8);
    }
    for(const sideSign of [-1,1]) {
      const x=sideSign===1?len+.38:-.38;
      const rim=Array.from({length:10},(_,j)=>{
        const a=Math.PI*j/9;
        return point(x+sideSign*.406*Math.sin(a),.649+.406*Math.cos(a),c);
      });
      m.belt.chain(rim,.087,8);
      for(let j=1;j<rim.length;j++)m.glass.triangle(point(x,.646,c),rim[j-1],rim[j]);
      box(m.steel,f,x,y(cut(x))+.119,c,.65,.212,.133);
      box(m.surf,f,x+sideSign*.331,y(cut(x))+.144,c,.022,.071,.087);
    }
    const n=Math.ceil(len/1.58);
    for(let j=1;j<n;j++)m.steel.strut(point(j*len/n,.22,c),point(j*len/n,rail,c),.022);
  }
  for(const x of [-.465,len+.465]){
    const h=y(cut(x));
    deck(m.steel,f,x-.336,x+.336,-w,w,h+.012);
    deck(m.stripe,f,x-.027,x+.027,-w+.103,w-.103,h+.023);
  }
  if(mode==='glass')return;
  const d=w+.082;
  const sideMaterial=mode==='entry'?m.blue:mode==='ocean'?m.deep:m.navy;
  const soffit=mode==='return'?m.warm:m.belt;
  const roof=mode==='entry'?2.48:2.456;
  for(const s of [-1,1]) {
    const v=s*d;
    sideMaterial.quad(point(0,-.329,v),point(0,roof,v),point(len,roof,v),point(len,-.329,v));
    for(const h of [1.32,roof-.11]){
      (h===1.32?m.steel:m.cyan).strut(point(0,h,v-s*.032),point(len,h,v-s*.032),.044);
    }
  }
  deck(soffit,f,0,len,-d,d,r.base+roof,r.top+roof);
  const n=Math.ceil(len/2.14);
  for(let i=0;i<n;i++){
    const t=(i+.5)*len/n;
    const mtl=mode==='return'?m.warm:m.cyan;
    mtl.strut(point(t,roof-.05,-.75),point(t,roof-.05,.75),.157,4,.045);
    for(const s of [-1,1]){
      const v=s*(d-.03);
      m.steel.strut(point(t,.3,v),point(t,roof-.016,v),.032);
      const light=mode==='entry'?m.surf:m.blue;
      light.quad(point(t-.7,1.54,v),point(t-.7,1.76,v),point(t-.119,2.034,v),point(t-.119,1.686,v));
    }
  }
}

// Structural guards follow the exact hole in a slab. The head landing
// stays free and each toe has space to move between the two escalators.
export function guards({m}:Kit,r:Flight,height:number,wide=0) {
  const {from,to,width}=r.slot(height,wide);
  const f=frame(...r.a,Math.atan2(r.s,r.c));
  function bay(q:Station,a:number,b:number,v:number) {
    const p=(u:number,h:number)=>q(u,height+h,v);
    m.glass.quad(p(a,.138),p(a,1.058),p(b,1.058),p(b,.138));
    m.steel.strut(p(a,1.07),p(b,1.07),.068,8);
    m.navy.strut(p(a,.084),p(b,.084),.081,4,.167);
    const n=Math.ceil(Math.abs(a-b)/1.65);
    for(let i=0;i<=n;i++){
      const t=a+(b-a)*i/n;
      m.steel.strut(p(t,0),p(t,1.071),.042);
    }
  }
  for(const sign of [-1,1])bay(f,from,to,sign*(width+.054));
  if(r.base<height-.31) {
    const g=frame(...r.at(from-.067),Math.atan2(r.s,r.c)+Math.PI/2);
    bay(g,-width,width,0);
  }
  if(r.top>height+.31) {
    const g=frame(...r.at(to+.067),Math.atan2(r.s,r.c)+Math.PI/2);
    bay(g,-width,width,0);
  }
}
