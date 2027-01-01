import { DoubleSide } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { busKey, cabin, edge, gates, half, hall, hangers, islands, kerb, rails, ramp, seat, stops } from './space-shanghai-banks31-jiangnan-bus-plan';
import { dockAngle, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';
import { curvedSign, signs, yard, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// The 2023 opening view shows four cream roofs with red stays, eight
// shuttered boxes and the two-storey staff wing beyond the boarding lanes.
// https://p6.itc.cn/q_70/images03/20230223/5768df592e2548d18afe9d514c30d919.jpeg
// https://www.51ldb.com/picture/76446c66-12e3-4e76-904b-2a9a31a7b7c2.jpg
function kit(k:Yard) {
  const {paint}=k;
  const {build}=k.axes([0,0],[Math.cos(dockAngle),Math.sin(dockAngle)]);
  const steel=paint('Steel tubing',0x959a9d,.462,.389,.158,'aluminium');
  const red=paint('Oxide red columns',0x702e29,.438,.511,.093);
  const membrane=paint('Canvas shelters',0xe3d7c0,.093,.719,.18);
  membrane.material.side=DoubleSide;
  const trim=paint('Brushed silver',0xb7b6ad,.494,.431,.122);
  const boxwork=paint('Grey dispatch panels',0x45474d,.391,.477,.071,'cladding');
  const pane=paint('Station glass',0x293941,.337,.325,.078,'glass');
  const lamp=paint('LED lamps',0xffedd2,.063,.47,1.769);
  const white=paint('White enamel',0xe7e9e6,.182,.578,.343);
  const blue=paint('Blue flags',0x345d7a,.224,.419,.282);
  const stone=paint('Light paving',0xbab29f,.035,.783,.129,'promenade');
  const cream=paint('Rendered masonry',0xdacdad,.039,.718,.142,'ashlar');
  return {...k,build,steel,red,membrane,trim,boxwork,pane,lamp,white,blue,stone,cream};
}
type Kit=ReturnType<typeof kit>;

function island(k:Kit,f:Face) {
  const {box,foundation,stone,trim,cream}=k;
  foundation(stone,0,kerb,0,2*half,edge*2,f);
  for(let j=0;j<3;j++)box(cream,0,kerb+.007,-.76-j*.087,half*2-.414,.019,.036,f);
  for(const s of signs) {
    const slope:Face=(x,y,v)=>f(x+s*(half+ramp/2),y+(kerb-.028)/2-s*x*(kerb+.028)/ramp,v);
    box(stone,0,-.217,0,ramp,.434,edge*2,slope);
    box(trim,0,kerb-.031,s*(edge-.074),2*half,.086,.138,f);
    for(let j=-4;j<=4;j++)box(cream,s*(half-.322)+j*.061,kerb+.005,-.034,.022,.015,2.984,f);
  }
}

function canopy(k:Kit,f:Face,s:number) {
  const {box,steel,trim,red,membrane,lamp}=k;
  const span=25.637,x=14.025*s;
  const arc=(i:number,u:number,y=0)=>{
    const v=i/3-1;
    return f(u,y+3.509-.419*v*v,v*1.742);
  };
  const a=x-span/2,b=x+span/2;
  for(let i=0;i<6;i++) {
    membrane.quad(arc(i,a),arc(i+1,a),arc(i+1,b),arc(i,b));
    for(let j=0;j<=8;j++) {
      const u=a+j*span/8;
      trim.strut(arc(i,u,-.028),arc(i+1,u,-.028),.052,4,.116);
    }
  }
  for(const v of [-1.714,1.714]) {
    box(steel,x,3.093,v,span+.111,.118,.114,f);
    box(red,x,3.139,v,span+.131,.048,.129,f);
  }
  box(red,x,3.541,0,span+.183,.146,.223,f);
  for(let j=0;j<5;j++)box(lamp,a+span*(j+.5)/5,3.281,-.478,2.58,.074,.112,f);
  for(const m of hangers) {
    const u=s*m;
    box(red,u,2.974,.994,.149,5.681,.161,f);
    box(steel,u,.281,.994,.239,.356,.241,f);
    box(k.white,u,5.773,.994,.154,.129,.171,f);
    for(const t of signs) {
      const v=Math.max(a+.161,Math.min(b-.161,u+t*5.419));
      trim.strut(f(u,5.176,.994),f(v,3.618,0),.054);
      red.strut(f(u,4.787,.994),f(u,3.163,t*1.701),.067);
    }
  }
  // High column and paired swan-neck lamps at the end of each island.
  const u=s*hangers[2];
  box(trim,u,6.884,.994,.121,2.231,.127,f);
  for(const t of signs) {
    const arch=(i:number)=>{
      const a=i*Math.PI/8;
      return f(u,7.513+1.433*Math.sin(a),.994+t*1.593*(1-Math.cos(a)));
    };
    for(let i=0;i<4;i++)steel.strut(arch(i),arch(i+1),.083,6);
    box(trim,u,8.946,.994+1.796*t,.349,.162,.744,f);
    box(lamp,u,8.837,.994+1.796*t,.278,.071,.623,f);
  }
}

function dispatch(k:Kit,f:Face,s:number,font:Font,route:string) {
  const {box,boxwork,steel,pane,white,red,trim}=k;
  const {u,v,w,d,h}=cabin;
  const x=u*s;
  box(boxwork,x,(kerb+h)/2,v,w,h-kerb,d,f);
  box(trim,x,h-.034,v,w+.189,.157,d+.168,f);
  for(const t of signs) {
    const end:Face=(a,y,out=0)=>f(x+t*a,y,v+t*(d/2+out));
    for(let i=-1;i<=1;i++) {
      const z=i*w/3;
      sheet(pane,end,1.029,2.278,z-.652,z+.652,.034);
      box(steel,z-.659,1.659,.057,.074,1.283,.088,end);
    }
    for(const y of [.974,2.302])box(steel,0,y,.033,w+.091,.071,.092,end);
    for(let i=0;i<6;i++)box(steel,0,.283+i*.108,.045,w-.128,.045,.069,end);
    const side:Face=(a,y,out=0)=>f(x+t*(w/2+out),y,v-t*a);
    sheet(pane,side,.573,2.244,-.756,.756,.042);
    for(const a of [-.741,0,.741])box(steel,a,1.268,.059,.089,2.237,.061,side);
    box(red,.197,1.141,.093,.044,.486,.059,side);
    if(t===-1&&route)curvedSign(white,(a,y)=>end(a,y,.051),font,route,0,2.443,route.length*.231,.179,.031);
  }
}

function waiting(k:Kit,f:Face,s:number,font:Font,route:string) {
  const {box,red,steel,trim,boxwork,blue,white,lamp}=k;
  const a=s*rails.u-rails.w/2;
  for(let i=0;i<=9;i++)box(steel,a+i*rails.w/9,.599,rails.v,.068,.997,.067,f);
  for(const h of [.317,.678,rails.h])box(trim,s*rails.u,h,rails.v,rails.w+.053,.057,.057,f);
  for(const t of signs) {
    const u=seat.u*s+t*1.412;
    box(boxwork,u,.339,seat.v,.091,.462,.499,f);
    box(boxwork,u,.647,seat.v+.219,.084,.523,.084,f);
  }
  for(const v of [-.217,-.067,.083,.233])box(trim,seat.u*s,.553,seat.v+v,seat.w,.057,.119,f);
  for(const y of [.775,.901])box(trim,seat.u*s,y,seat.v+.251,seat.w,.102,.049,f);
  const u=stops.u*s;
  box(red,u,.534,stops.v,.141,.812,.14,f);
  box(steel,u,.268,stops.v,.268,.318,.299,f);
  const side:Face=(a,y,out=0)=>f(u+s*(out+.041),y,stops.v-s*a);
  box(boxwork,0,1.864,0,.688,1.958,.129,side);
  box(lamp,0,2.899,0,.671,.055,.163,side);
  const number=route==='浦西滨江1路'?'1':route.slice(0,-1);
  for(const t of signs) {
    const flag:Face=(a,y,out=0)=>side(a*t,y,out*t);
    box(blue,0,2.574,.068,.624,.399,.064,flag);
    box(white,0,1.623,.082,.604,1.365,.036,flag);
    curvedSign(white,(a,y)=>flag(a,y,.111),font,number,0,2.571,.161*number.length,.218);
    box(blue,0,2.154,.112,.526,.104,.021,flag);
    for(let i=0;i<6;i++)box(steel,-.041,1.101+i*.146,.111,.442,.037,.024,flag);
    if(number==='66')curvedSign(blue,(a,y)=>flag(a,y,.127),font,'306',0,2.002,.341,.115);
  }
}

function office(k:Kit) {
  const {box,foundation,cream,trim,steel,boxwork,pane,red,white,lamp}=k;
  const {x,z,w,d,h}=hall;
  foundation(cream,x,h,z,w,d);
  box(steel,x,h+.014,z,w-.394,.199,d-.372);
  for(const s of signs) {
    for(const side of [true,false]) {
      const f=side?localFace(x+s*w/2,z,-s*Math.PI/2):localFace(x,z+s*d/2,s>0?0:Math.PI);
      const n=side?8:3,span=side?d:w,step=span/n;
      for(const y of [.341,3.771,h-.227,h+.263])box(white,0,y,.037,span+.219,.124,.188,f);
      box(cream,0,h+.082,.035,span+.136,.378,.114,f);
      for(let i=0;i<n;i++) {
        const a=i*step-span/2+step/2;
        for(let j=0;j<=1;j++) {
          const door=side&&s<0&&i===3&&!j;
          const y=door ? .126 : .837+3.513*j,top=3.119+3.521*j;
          box(boxwork,a,(top+y)/2,.027,1.679,top-y+.147,.132,f);
          sheet(pane,f,y,top,a-.757,a+.757,.099);
          box(trim,a,(top+y)/2,.121,.069,top-y,.076,f);
          box(trim,a,top-.636,.137,1.561,.069,.079,f);
          box(white,a,y-.056,.109,1.796,.136,.223,f);
          if(door) {
            box(trim,a,3.372,.942,3.446,.192,1.887,f);
            box(lamp,a,3.263,1.621,2.613,.069,.078,f);
            box(steel,a,.089,.572,2.461,.241,1.121,f);
            for(const t of signs)box(steel,a+t*.152,1.413,.189,.049,.619,.082,f);
          }
        }
      }
    }
    const a=x+s*w/2;
    for(const t of signs) {
      const b=z+t*(d/2-.332);
      box(trim,a+s*.185,3.836,b,.123,7.816,.143);
      box(steel,a+s*.073,7.662,b,.271,.128,.166);
    }
    for(let i=-1;i<=1;i++) {
      const u=x+1.614*s,v=z+5.671*i;
      box(trim,u,h+.546,v,1.643,.865,2.619);
      box(boxwork,u,h+.999,v,1.408,.118,2.326);
      for(let j=0;j<6;j++)box(steel,u,h+1.072,v+(j-2.5)*.376,1.415,.057,.122);
    }
  }
  for(const g of gates) {
    const face=localFace(g.x,g.z,g.angle);
    foundation(boxwork,0,g.h,0,g.w,g.d,face);
    box(trim,0,g.h,.021,g.w+.398,.221,g.d+.559,face);
    box(red,0,g.h-.163,0,g.w+.262,.119,g.d+.387,face);
    for(let i=0;i<4;i++) {
      const f=localFace(g.x,g.z,g.angle+i*Math.PI/2);
      const a=i%2?g.d:g.w,b=(i%2?g.w:g.d)/2;
      sheet(pane,f,.888,2.333,-a/2+.114,a/2-.114,b+.032);
      box(steel,0,1.677,b+.066,.064,1.571,.085,f);
      box(white,0,.821,b+.071,a-.111,.129,.162,f);
    }
  }
}

export const longhuaBus:ShanghaiSite={
  key:busKey,ways:[],requires:[441878350,441878356],
  build(lots,material,font) {
    const k=kit(yard('Longhua East Bus Terminal',dockOrigin,lots,material));
    for(const {x,z,angle,west,east} of islands) {
      const f=localFace(x,z,angle);
      island(k,f);
      for(const s of signs) {
        const route=s<0?west:east;
        canopy(k,f,s);
        dispatch(k,f,s,font,route);
        waiting(k,f,s,font,route||east);
      }
    }
    office(k);
    return k.build();
  },
};
