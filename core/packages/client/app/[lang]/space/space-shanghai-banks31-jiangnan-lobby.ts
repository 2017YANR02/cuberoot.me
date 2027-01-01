import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { arenaKit, doors, type ArenaKit } from './space-shanghai-banks31-jiangnan-arena-kit';
import { dockAngle, dockOrigin, lobbyBoard, lobbyBoxes, lobbyHouse, lobbyKey, lobbyLantern, lobbyTents } from './space-shanghai-banks31-jiangnan-dock-plan';
import { foliage, sprays } from './space-shanghai-banks31-jiangnan-foliage';
import { curvedSign, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

// The competition floor is underground. Only the glass entrance and
// the two smaller service tents are above the quay opposite the bow.
// https://sports.ifeng.com/c/8XY5GVFAD
// https://m.thepaper.cn/detail/26453010
const eave=3.78;
function tents(k:ArenaKit,font:Font) {
  const {box,foundation,white,trim,iron,face,ribs,glass,clear,light}=k;
  for(const [i,{x,z,w,d,h}] of lobbyTents.entries()) {
    const count=i===0?8:6;
    foundation(trim,x,.131,z,w+.174,d+.151);
    box(ribs,x,.134,z,w-.14,.036,d-.138);
    for(const s of signs) {
      const end=z+s*d/2,edge=x+s*w/2;
      const fa=localFace(x,end,s<0?Math.PI:0);
      const fb=localFace(edge,z,-s*Math.PI/2);
      for(const f of [fa,fb]) {
        const head=f===fa,span=head?w:d,n=head?5:count;
        const door=head&&s<0;
        const glazing=!i||head;
        for(const y of [.211,3.202,eave-.087])box(white,0,y,.022,span+.14,.117,.14,f);
        for(let j=0;j<n;j++) {
          const a=span*(j/n-.5),b=a+span/n;
          if(door&&j===2)doors(k,f,1,w/n);
          else if(glazing)sheet(clear,f,.245,3.154,a+.046,b-.046,.016);
          else {
            const opaque=i===2&&j%3===1;
            box(opaque?white:ribs,(a+b)/2,1.68,-.034,b-a-.067,2.991,.099,f);
            if(!opaque)sheet(glass,f,1.347,2.847,a+.086,b-.086,.031);
          }
          sheet(clear,f,3.25,eave-.087,a+.051,b-.051,.018);
          box(white,a,1.98,.021,.108,3.756,.154,f);
          box(ribs,a,1.948,.107,.047,3.534,.044,f);
        }
        box(white,0,eave-.041,.032,span+.193,.153,.217,f);
        box(trim,0,eave-.082,.144,span+.219,.105,.066,f);
      }
      const slope:Face=(u,y,v=0)=>[x+s*w/4+u,(h+eave)/2+y-s*(h-eave)*2*u/w,z+v];
      box(white,0,.014,0,w/2+.054,.088,d+.222,slope);
      for(let j=0;j<=count;j++) {
        const t=d*(j/count-.5);
        box(ribs,0,-.124,t,w/2,.194,.083,slope);
        box(white,0,.087,t,w/2+.061,.059,.061,slope);
        if(s===1)box(trim,x,eave-.157,z+t,w,.14,.142);
        if(j<count)box(light,x+s*2.04,3.569,z+t+d/count/2,.068,.057,d/count-.32);
      }
      white.triangle(fa(w/2,eave,.018),fa(0,h,.018),fa(-w/2,eave,.018));
      if(!i&&s<0) {
        box(face,0,4.004,.212,w+.286,1.738,.219,fa);
        for(const t of signs) {
          const y=4.004+t*.806;
          box(glass,0,y,.334,w+.241,.084,.085,fa);
          box(ribs,0,y,.274,w+.292,.051,.152,fa);
          box(glass,0,y,.136,d+.23,.091,.134,localFace(x+t*w/2,z,-t*Math.PI/2));
        }
        for(const t of signs) {
          const side=localFace(x+t*w/2,z,-t*Math.PI/2);
          box(white,0,4.004,.035,d+.212,1.673,.132,side);
          for(let j=0;j<=count;j++) {
            const v=d*(j/count-.5);
            ribs.strut(side(v,4.788,.023),side(v,3.883,-1.051),.08,4);
          }
        }
        curvedSign(light,(u,y)=>fa(u,y,.349),font,'VCT CN',3.01,4.125,2.792,.526,.097);
        canopy(k,fa);
      }
    }
    box(white,x,h+.06,z,.18,.117,d+.346);
    // A glimpse through the first row of doors, then an opaque lining.
    const b=z-d/2;
    box(face,x,1.953,b+5.866,w-.166,3.621,.168);
    box(glass,x,1.999,b+5.748,w-.533,2.716,.091);
    for(const s of signs) {
      box(iron,x+s*2.609,.643,b+3.602,2.992,1.048,1.158);
      box(white,x+s*2.609,1.192,b+3.602,3.054,.116,1.306);
      box(light,x+s*2.609,1.068,b+3.016,2.927,.044,.06);
    }
  }
  const {x,z,w,d,h}=lobbyHouse;
  foundation(trim,x,h-.158,z,w,d);
  box(white,x,h-.104,z,w+.196,.208,d+.151);
  for(let i=0;i<6;i++)box(ribs,x-.028,h+.011,z+(i-2.5)*.918,w+.076,.058,.082);
  for(const s of signs) {
    const f=localFace(x,z+s*d/2,s===1?0:Math.PI);
    sheet(glass,f,.173,3.079,-1.192,1.192,.037);
    for(const u of [-1.189,0,1.189])box(ribs,u,1.696,.085,.103,3.253,.142,f);
  }
}

function canopy(k:ArenaKit,f:Face) {
  const {box,ribs,white,clear}=k;
  const arc=(i:number,v:number)=>f((i-5)*.247,2.729+.337*Math.sin(Math.PI*i/10),v);
  for(const t of signs) {
    box(white,t*1.206,1.338,1.416,.059,2.758,.079,f);
    box(ribs,t*1.206,2.715,.789,.078,.067,1.343,f);
  }
  for(let i=0;i<10;i++) {
    clear.quad(arc(i,.129),arc(i,1.464),arc(i+1,1.464),arc(i+1,.129));
    for(const v of [.149,1.447])white.strut(arc(i,v),arc(i+1,v),.073,5);
  }
}

function forecourt(k:ArenaKit,font:Font) {
  const {box,foundation,post,face,paving,red,iron,white,ribs,trim,light}=k;
  // Keep both north ramps and the retained rails free. The dark roof
  // stops short of the landing, within the existing twin dock walls.
  foundation(paving,-28.011,.028,39.616,21.699,92.139);
  // Let the visitor apron taper along the actual cycleway without
  // masking its surface. At the ends it meets the existing stonework.
  paving.quad([-38.862,.027,-6.453],[-17.161,.027,-6.453],
    [-17.161,-.028,-12.282],[-38.862,-.028,-9.153]);
  foundation(face,-55.011,.038,17.172,31.203,21.826);
  for(let j=-5;j<=5;j++)box(trim,-55.011+j*2.875,.042,17.172,.042,.021,21.84);
  for(let j=-3;j<=3;j++)box(iron,-55.011,.047,17.172+j*3.278,31.192,.026,.043);
  for(const s of signs) {
    box(ribs,-55.011+s*15.524,.061,17.172,.113,.079,21.845);
    box(light,-55.011+s*15.478,.103,17.172,.054,.027,21.741);
    box(trim,-20.114+s*2.794,.043,37.44,.096,.031,86.28);
  }
  const {x,z,w,h,d}=lobbyBoard,f=localFace(x,z,Math.PI);
  foundation(iron,x,.206,z,w+.296,d+.441);
  box(face,x,(h+.123)/2,z,w,h-.123,d);
  curvedSign(red,(u,y)=>f(u,y,d/2+.023),font,'VCT CN',0,.86,3.123,.685,.121);
  const p=lobbyLantern;
  foundation(trim,p.x,.259,p.z,p.w,p.d);
  box(ribs,p.x,2.191,p.z,.314,p.h-.207,.318);
  box(light,p.x,p.h-.262,p.z,.339,.519,.341);
  for(const s of signs)box(trim,p.x+s*.086,2.171,p.z,.038,3.313,.364);
  const leaves=k.paint('Evergreen troughs',foliage.hedge,.011,.936,foliage.light);
  for(const {x,z,w,d,h} of lobbyBoxes) {
    foundation(iron,x,.097,z,w+.026,d+.029);
    if(h>1) {
      post(ribs,x,z,.069,h,.044,.036,7);
      post(white,x,z,.518,h-.16,.272,.092,8);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        ribs.strut([x+.269*Math.cos(a),.517,z+.269*Math.sin(a)],
          [x+.089*Math.cos(a),h-.194,z+.089*Math.sin(a)],.022,4);
      }
      post(trim,x,z,.964,1.056,.247,.238,8);
      continue;
    }
    for(let i=-1;i<=1;i++) {
      const u=x+i*.774;
      box(white,u,.414,z,.72,.451,.678);
      for(const y of [.338,.491])box(trim,u,y,z,.727,.035,.682);
      box(iron,u,.631,z,.596,.039,.554);
      sprays(k.g,leaves.material,u,.718,z,.467,.269+.059*Math.sin(i*4.71+z),16);
      for(const s of signs)sprays(k.g,leaves.material,u+s*.247,.645,z+s*.231,.288,.279,10);
    }
    for(const s of signs) {
      box(iron,x+s*1.127,.143,z,.066,.188,d);
      box(iron,x,.182,z+s*.331,w,.088,.061);
    }
  }
}

export const dockLobby:ShanghaiSite={
  key:lobbyKey,ways:[],requires:[1459898017,441878350,441878356],
  build(lots,material,font) {
    const k=arenaKit(yard('No 3 Dock Entrance',dockOrigin,lots,material),dockAngle);
    tents(k,font);
    forecourt(k,font);
    return k.build();
  },
};
