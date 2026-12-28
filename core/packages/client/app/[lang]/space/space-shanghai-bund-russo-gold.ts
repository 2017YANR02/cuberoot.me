import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face, Lot, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { axis, east, first, floor, last, left, loop, middle, north, portal, rect, right, roomH, run,
  salonKit, shift, signs, south, span, west, type Room } from './space-shanghai-bund-russo-gold-kit';
import { caseDepth, curtainedWindow, doorway, doorwayTrim, head, recess, splitDado } from './space-shanghai-bund-russo-gold-joinery';
import { chandelier, lightAxes, sconce } from './space-shanghai-bund-russo-gold-lights';
import { canvas } from './space-shanghai-bund-russo-gold-paintings';
import { gildedCeiling, pilaster, tablet } from './space-shanghai-bund-russo-gold-ornament';
import { loggia } from './space-shanghai-bund-russo-gold-loggia';

// Four broad parquet panels across the narrow end wall. Dark oak
// double borders are tied together at the corners by square keys.
function parquet(k:Room) {
  const {m,box,sheet,ring}=k;
  box(axis,-.086,middle,span,.172,run,m.oak);
  const f=floor(axis,.002,middle),s=.267;
  const border=(gap:number)=>loop(rect(0,0,span-2*gap,run-2*gap));
  ring(f,border(.117),border(.174),.001,.001,m.inlay);
  ring(f,border(.179),border(.237),.001,.001,m.maple);
  const w=(span-2*s)/4,h=(run-2*s)/8;
  for(let i=0;i<4;i++)for(let j=0;j<8;j++) {
    const u=(i-1.5)*w,v=(j-3.5)*h;
    const inside=(r:number)=>loop(rect(u,v,w-2*r,h-2*r));
    ring(f,inside(.008),inside(.063),0,0,m.inlay);
    ring(f,inside(.064),inside(.083),0,0,m.maple);
    ring(f,inside(.111),inside(.13),0,0,m.inlay);
    const p=shift(f,u,v);
    for(const s of signs) {
      sheet(p,s*(w/2-.206),0,.001,.029,h-.292,m.maple);
      sheet(p,0,s*(h/2-.206),.001,w-.292,.029,m.maple);
      for(const t of signs){
        const x=s*(w/2-.192),y=t*(h/2-.192);
        sheet(p,x,y,.002,.171,.172,m.teak);
        sheet(p,x,y,.004,.109,.111,m.maple);
        sheet(p,x,y,.006,.073,.073,m.inlay);
      }
    }
  }
  for(let i=0;i<=4;i++)for(let j=0;j<=8;j++){
    const x=(i-2)*w,y=(j-4)*h;
    sheet(f,x,y,.001,.086,.405,m.inlay);
    sheet(f,x,y,.002,.414,.086,m.inlay);
    sheet(f,x,y,.004,.067,.065,m.maple);
  }
  box(south+caseDepth/2,-.024,portal,caseDepth,.048,doorway,m.teak);
  for(const x of [south+.025,south+caseDepth-.025])box(x,.003,portal,.019,.006,doorway,m.brass);
}

function roomWalls(k:Room){
  const {m,fill,streetLights}=k;
  const e=east(axis,first),w=west(axis,last),a=left(north,middle),b=right(south,middle);
  const boundary=(f:Face,width:number,holes:Plan[]=[])=>fill(f,rect(0,roomH/2,width,roomH),0,m.wall,holes);
  boundary(e,span,[recess(0)]);
  boundary(w,span);
  const lights=streetLights.map(d=>middle-d);
  boundary(a,run,lights.map(recess));
  const u=portal-middle,x=u-doorway/2,y=u+doorway/2;
  fill(b,[[-run/2,0],[x,0],[x,head],[y,head],[y,0],[run/2,0],[run/2,roomH],[-run/2,roomH]],0,m.wall);
  // The far window, narrow heaters and two shoulder-cut pictures establish
  // the proportions of the east end in the 2020 and 2024 photographs.
  curtainedWindow(k,e);
  tablet(k,e,0,3.924,1.833,.397);
  for(const s of signs){
    canvas(k,e,s*2.163,2.846,1.074,2.247,s<0?'ridge':'gorge');
    pilaster(k,e,s*1.231);
    pilaster(k,e,s*3.108,.321);
    sconce(k,shift(e,1.231*s,0,.171),2.083,.836);
    sconce(k,shift(e,3.108*s,0,.171),2.092,.769);
  }
  splitDado(k,e,-span/2,-.984);
  splitDado(k,e,.984,span/2);
  const cuts=[-run/2,...lights.slice().reverse().flatMap(t=>[t-.993,t+.993]),run/2];
  for(let j=0;j<cuts.length;j+=2)splitDado(k,a,cuts[j],cuts[j+1]);
  for(const t of lights) {
    curtainedWindow(k,shift(a,t));
    for(const s of signs)sconce(k,shift(a,t+s*1.229),2.075,.823);
  }
  for(const t of [-5.95,-.113,5.95])pilaster(k,a,t);
  tablet(k,a,-.17,2.888,2.122,2.19);
  for(const t of [-5.95,-2.396,2.768,5.95])pilaster(k,b,t);
  splitDado(k,b,-run/2,x-.151);
  splitDado(k,b,y+.151,run/2);
  doorwayTrim(k);
  for(const s of signs)sconce(k,shift(b,u+s*1.376),2.069,.784);
  canvas(k,b,.15,2.833,4.011,2.368,'valley');
  tablet(k,b,4.431,2.839,2.176,2.249);
  // No photograph fixes the opposite end. Continue the white panelled
  // wall rather than introducing another entrance or a fourth painting.
  splitDado(k,w,-span/2,span/2);
  for(const t of [-3.082,-1.112,1.112,3.082]) {
    pilaster(k,w,t);
    if(Math.abs(t)<2)sconce(k,shift(w,t,0,.171),2.114,.883);
  }
  for(const t of [-2.073,0,2.073])tablet(k,w,t,2.909,t?1.406:1.632,2.329);
}

export function bundRussoGold(lots:Lot,material:MaterialFactory,_font:Font){
  const k=salonKit(lots,material);
  parquet(k);
  roomWalls(k);
  gildedCeiling(k);
  for(const d of lightAxes)chandelier(k,d);
  loggia(k);
  return k.ready();
}
