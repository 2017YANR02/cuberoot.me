import { localFace } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Worksite } from './space-shanghai-banks31-jiangnan-industry-kit';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// Two dark blue cranes on the December 30 skyline, including one
// slim suspended hook. Mast heights and slewing angles are estimates.
// https://www.51ldb.com/picture/9e236a90-2653-48f4-b7a2-7025820d1109.jpg
export function cranes(k:Worksite,glass:Members,light:Members) {
  const {paint,box,yellow,concrete,black,silver}=k;
  const blue=paint('Blue jib',0x293c59,.421,.621,.131);
  const units=[
    {x:-159.811,z:-51.022,h:66.143,long:72.51,heading:.27},
    {x:-132.028,z:92.331,h:58.372,long:65.39,heading:-.512},
  ];
  for(const {x,z,h,long,heading} of units) {
    const foot=localFace(x,z,0),jib=localFace(x,z,heading);
    k.foundation(concrete,x,.842,z,4.715,4.715);
    const n=16;
    const a=1.238;
    for(const s of signs)for(const t of signs) {
      const p=(y:number)=>foot(a*s,y,a*t),q=(y:number)=>foot(-a*s,y,a*t);
      const end=(y:number)=>s===t?q(y):foot(a*s,y,-a*t);
      blue.strut(p(.302),p(h),.278);
      for(let j=0;j<n;j++) {
        const y=.753+(h-.753)*j/n,top=.753+(h-.753)*(j+1)/n;
        blue.strut(p(y),end(top),.156);
        if(j%2===0)blue.strut(p(top),end(top),.157);
      }
    }
    box(blue,x,h-.958,z,3.75,2.053,3.75);
    box(silver,x,h+.134,z,5.876,.384,5.241);
    box(blue,0,h+1.086,0,3.282,1.69,3.586,jib);
    box(yellow,2.477,h+1.716,1.347,2.267,2.637,1.569,jib);
    box(glass,2.602,h+1.856,1.399,2.124,1.891,1.58,jib);
    box(black,2.57,h+2.985,1.457,2.672,.163,1.889,jib);
    for(const s of signs) {
      const m=s*2.447;
      blue.strut(jib(-2.68,h+1.547,m),jib(2.68,h+1.547,m),.088);
      for(const t of [-1,0,1])box(blue,2.68*t,h+.953,m,.088,1.276,.092,jib);
    }
    const y=h+2.741;
    box(blue,-12.266,y,0,22.483,1.173,2.349,jib);
    box(yellow,-21.156,y+1.49,0,5.314,3.311,2.551,jib);
    for(let i=0;i<6;i++)box(concrete,-13.103-.882*i,y+1.349,0,.811,2.015,2.273,jib);
    box(blue,-4,y+2.415,0,3.798,4.132,2.446,jib);
    for(const s of signs) {
      blue.strut(jib(-3.191,y+3.794,0),jib(-19.12,y+.621,s),.182);
      blue.strut(jib(-3.191,y+3.794,0),jib(long*.451,y+1.675,s*.056),.162);
      blue.strut(jib(-3.191,y+3.794,0),jib(long*.819,y+1.675,s*.056),.091);
    }
    const sections=Math.ceil(long/3.313);
    for(const t of [-1,0,1]) {
      const p=(i:number,s:number)=>jib(i*long/sections,y+(s===0?1.675:0),.968*s);
      blue.strut(p(0,t),p(sections,t),.187);
      for(let i=0;i<sections;i++) {
        const q=t===1?-1:t+1;
        blue.strut(p(i,t),p(i+1,q),.123);
        if(i%2===1) blue.strut(p(i,t),p(i,q),.093);
      }
    }
    box(yellow,long-.317,y+.736,0,.716,1.652,1.996,jib);
    for(const u of [-23.562,long-.321])box(light,u,y+2.041,0,.272,.337,.273,jib);
    const at=long*.697;
    box(blue,at,y-.248,0,1.661,.778,2.089,jib);
    for(const s of signs)black.strut(jib(at,y,s*.592),jib(at,y-10.997,s*.183),.059);
    box(yellow,at,y-11.177,0,.954,.882,.638,jib);
    black.strut(jib(at+.344,y-11.471,0),jib(at+.344,y-11.738,0),.137);
    for(let j=0;j<5;j++) {
      const p=(i:number)=>jib(at+.344*Math.cos(i*.648),y-11.718-.352*Math.sin(i*.648),0);
      black.strut(p(j),p(j+1),.138);
    }
  }
}
