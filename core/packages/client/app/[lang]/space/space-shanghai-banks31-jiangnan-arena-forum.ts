import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { arenaFeet, arenaForum, arenaForumKey, arenaOrigin } from './space-shanghai-banks31-jiangnan-arena-plan';
import { arenaKit, doors, type ArenaKit } from './space-shanghai-banks31-jiangnan-arena-kit';
import { curvedSign, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

// 500 m² visitor pavilion, photographed with clear sidelights, white
// steelwork, a shallow tent roof and suspended concentric strip lights.
// https://mz2.eastday.com/images/17394623/122f94a711fa4cf1b847c65f958f3cce.jpeg
const {x,z,w,d,h}=arenaForum;
const eave=4.458;

function frame(k:ArenaKit) {
  const {box,foundation,white,trim,ribs,clear}=k;
  foundation(trim,x,.119,z,w+.102,d+.102);
  box(ribs,x,.133,z,w-.162,.034,d-.175);
  for(const s of signs) {
    const end=z+s*d/2, edge=x+s*w/2;
    const fa=localFace(x,end,s<0?Math.PI:0);
    const fb=localFace(edge,z,-s*Math.PI/2);
    const face=(f:Face,span:number,count:number,gate:boolean)=>{
      for(const y of [.212,3.232,eave-.178])box(white,0,y,.026,span+.123,y===.212 ? .159 : .122,.164,f);
      for(let i=0;i<count;i++) {
        const a=span*(i/count-.5),b=a+span/count;
        const door=gate&&Math.abs((a+b)/2)<3.685;
        if(!door) sheet(clear,f,.214,3.169,a+.036,b-.036,.024);
        sheet(clear,f,3.281,eave-.176,a+.047,b-.047,.026);
        const low=gate&&Math.abs(a)<3?3.21:.128;
        box(white,a,(low+eave)/2,.022,.121,eave-low,.181,f);
        box(ribs,a,(low+eave)/2,.117,.076,eave-low,.049,f);
      }
      box(white,0,eave-.048,.003,span+.319,.237,.347,f);
      box(ribs,0,eave+.038,.198,span+.39,.082,.069,f);
      if(gate)doors(k,f,3,span/count);
    };
    face(fa,w,8,false);
    face(fb,d,11,true);
    clear.triangle(fa(w/2,eave,.032),fa(0,h,.032),fa(-w/2,eave,.032));
    for(let j=-3;j<=3;j++) {
      const y=h-(h-eave)*Math.abs(j)/4;
      box(white,j*w/8,(y+eave)/2,.024,.126,y-eave,.164,fa);
    }
    const slope:Face=(u,y,v=0)=>[x+s*w/4+u,y+(h+eave)/2-s*u*2*(h-eave)/w,z+v];
    box(white,0,.032,0,w/2+.055,.105,d+.317,slope);
    for(let i=0;i<=11;i++) {
      const v=d*(i/11-.5);
      box(ribs,0,-.121,v,w/2,.238,.139,slope);
      box(white,0,.113,v,w/2,.102,.11,slope);
      for(const t of signs)ribs.strut([x+s*(5+t*2),eave-.154,z+v],[x+s*5,eave+.391,z+v],.078);
    }
    for(const t of signs) {
      const cx=edge+s*.187,cz=z+t*(d/2-.367);
      k.post(white,cx,cz,.042,eave-.264,.059,.059,7);
      white.strut([cx,eave-.32,cz],[edge,eave-.173,cz],.136,7);
      for(const y of [.34,2.96])box(trim,cx,y,cz,.167,.052,.164);
    }
  }
  box(white,x,h+.122,z,.241,.13,d+.512);
  for(let i=0;i<=11;i++)box(white,x,eave-.132,z+d*(i/11-.5),w,.157,.164);
}

function interior(k:ArenaKit,font:Font) {
  const {box,post,iron,white,ribs,red,face,light,glass}=k;
  for(const r of [3.932,4.421]) {
    const ring=(i:number,y:number):Vec3=>[x+r*Math.cos(i*Math.PI/16),y,z+r*Math.sin(i*Math.PI/16)];
    for(let i=0;i<32;i++) {
      light.strut(ring(i,3.439),ring(i+1,3.439),.132,4,.094);
      iron.strut(ring(i,3.497),ring(i+1,3.497),.147,4,.046);
      if(i%4===0)iron.strut(ring(i,3.497),ring(i,eave+.158),.024);
    }
  }
  // Keep the furnishing silhouettes visible behind the glass without
  // baking event posters, game artwork or a specific tenant into the site.
  for(const s of signs) {
    const f=localFace(x,z-s*(d/2-2.762),s>0?0:Math.PI);
    box(face,0,2.14,-.096,13.552,3.991,.324,f);
    const rear=localFace(x,z-s*(d/2-2.762),s>0?Math.PI:0);
    curvedSign(white,(u,y)=>rear(u,y,.287),font,'KING PRO LEAGUE',0,2.358,5.913,.699,.098);
    for(const t of signs)for(let i=0;i<9;i++) {
      const u=(3.49+i*.353)*t;
      box(i%3===0?ribs:iron,u,2.142,.272,.122,3.993,.136,rear);
    }
    for(const t of signs)box(light,0,2.38+t*.662,.287,6.34,.046,.045,rear);
    box(iron,0,1.938,.113,5.845,3.446,.185,f);
    sheet(glass,f,.377,3.548,-2.795,2.795,.226);
    for(const t of signs) {
      const u=t*4.918;
      for(let j=0;j<5;j++) {
        const y=.705+j*.562;
        box(white,u,y,.284,3.229,.111,.558,f);
        box(light,u,y-.047,.534,3.103,.049,.063,f);
        for(let i=0;i<5;i++) {
          const v=u+(i-2)*.587;
          box((j+2*i)%3===1?red:ribs,v,y+.231,.311,.399,.343,.276,f);
        }
      }
      box(iron,u,.69,2.081,3.268,1.106,1.033,f);
      box(white,u,1.247,2.081,3.349,.104,1.193,f);
      box(light,u,1.148,2.603,3.257,.066,.064,f);
    }
    for(let j=-1;j<=1;j++) {
      const a=x+j*3.392,b=z+s*3.397;
      post(iron,a,b,.147,1.231,.081,.069,7);
      post(white,a,b,1.193,1.252,.729,.702,12);
      for(const t of signs) {
        post(iron,a+t*.976,b,.147,.863,.062,.049,6);
        post(face,a+t*.976,b,.826,.916,.321,.307,9);
      }
    }
  }
}

function flags(k:ArenaKit,font:Font) {
  const {box,foundation,iron,ribs,white,paint}=k;
  const navy=paint('Blue pennants',0x304476,.018,.762,.159);
  const red=paint('Scarlet pennants',0xb32839,.035,.791,.182);
  for(const [i,base] of arenaFeet.entries()) {
    const {x,z,w,d,h}=base;
    const cloth=(i*3+1)%5<2?red:navy;
    foundation(iron,x,h*.757,z,w,d);
    box(ribs,x,h*.774,z,w+.032,.073,d+.029);
    box(iron,x,h*.895,z,w*.619,h*.243,d*.616);
    const pole=z-.426,top=6.558+(i%3)*.097;
    k.post(iron,x,pole,h*.951,top,.052,.037,8);
    ribs.strut([x,top,pole],[x,top-.348,z+.565],.058,7);
    // The height and wave vary slightly along the row, with the mast
    // edge pinned. Keep the pedestrian gap clear at both doorways.
    const at=(u:number,v:number,off=0):Vec3=>{
      // Keep the central strip in one plane so the lettering rests
      // on the fabric, even when the flag is viewed from behind.
      const wave=v>=3/7&&v<=4/7 ? .5 : v;
      return [x+u*.167*Math.sin(wave*6.174+i)+off,1.57+(top-1.57)*v+u*(.116-.464*v),
        pole+u*(.924+.106*Math.sin(2.713*wave+i*.374))];
    };
    for(let j=0;j<7;j++) {
      const a=j/7,b=(j+1)/7;
      cloth.quad(at(0,a),at(1,a),at(1,b),at(0,b));
      cloth.quad(at(0,b),at(1,b),at(1,a),at(0,a));
    }
    for(const s of signs) {
      const f:Face=(u,h)=>at(.5-u*s,.5+h/(top-1.57),s*.014);
      curvedSign(white,f,font,'KPL',0,0,.792,.492,.032);
    }
  }
}

export const arenaForumSite:ShanghaiSite={
  key:arenaForumKey,ways:[],requires:[307448822,441878356],
  build(lots,material,font) {
    const k=arenaKit(yard('Shanghai KPL Visitor Hall',arenaOrigin,lots,material));
    // Two distinct apron edges leave a north-south route to the
    // public WC and a free strip on the west of the cycle lane.
    k.foundation(k.paving,36.073,.044,25.951,72.565,89.615);
    k.foundation(k.paving,51.119,.043,-42.661,42.588,48.373);
    frame(k);
    interior(k,font);
    flags(k,font);
    return k.build();
  },
};
