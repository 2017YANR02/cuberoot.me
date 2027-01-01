import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { revolvingDoor } from './space-shanghai-banks31-jiangnan-jumen-doors';
import { reception, type Reception } from './space-shanghai-banks31-jiangnan-jumen-kit';
import { westOfficeKey, westHall as p } from './space-shanghai-banks31-jiangnan-jumen-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

function finial(k:Reception,f:Face,x:number,y:number,z:number,r=1) {
  const {stone,ivory,caps,box}=k;
  box(stone,x,y+.291,z,1.412*r,.617,1.394*r,f);
  box(ivory,x,y+.657,z,1.706*r,.235,1.714*r,f);
  const at=(v:number)=>f(x,y+v,z);
  ivory.strut(at(.764),at(1.028),1.354*r,10);
  stone.strut(at(.992),at(1.478),1.118*r,10);
  ivory.strut(at(1.433),at(1.649),.808*r,10);
  caps.strut(at(1.612),at(2.109),.111,6);
}

function arch(k:Reception,f:Face,x:number,y:number,w:number,h:number,out:number) {
  const {ivory,reveal,light}=k;
  const point=(i:number,r:number,d:number)=>f(x-(w/2+r)*Math.cos(Math.PI*i/16),y+(h+r)*Math.sin(Math.PI*i/16),out+d);
  for(let i=0;i<16;i++) {
    const a=(r:number,d:number)=>point(i,r,d),b=(r:number,d:number)=>point(i+1,r,d);
    // The arch rises above the roof deck. Close the tympanum behind
    // the glazing on both sides, including the view down onto the roof.
    ivory.triangle(f(0,y,.026),b(.419,.026-out),a(.419,.026-out));
    ivory.triangle(f(0,y,-.171),a(.419,-.171-out),b(.419,-.171-out));
    reveal.quad(a(.419,-.171-out),b(.419,-.171-out),b(.419,-.317),a(.419,-.317));
    ivory.quad(a(0,0),b(0,0),b(.694,0),a(.694,0));
    reveal.quad(a(.694,0),b(.694,0),b(.694,-.498),a(.694,-.498));
    ivory.quad(a(0,-.496),b(0,-.496),b(0,0),a(0,0));
    light.quad(a(.096,.023),b(.096,.023),b(.171,.023),a(.171,.023));
  }
}

// Set the transoms within the blue glass openings. On the long sides,
// the lower shafts span two floors before the semi-circular heads.
function windowBay(k:Reception,f:Face,u:number,y:number,w:number,t:number,h:number) {
  const {box,ivory,dark,caps,glass,gold}=k;
  sheet(glass,f,y,t,u-w/2,u+w/2,.079);
  k.arched(f,glass,u,t,w,h,.081,12);
  for(const s of signs) {
    box(ivory,u+s*(w/2+.229),(y+t)/2,.224,.445,t-y,.471,f);
    box(caps,u+s*w/2,(y+t)/2,.157,.092,t-y,.132,f);
    const x=u+s*w*.238;
    dark.strut(f(x,y,.137),f(x,t+.874*h,.137),.074);
  }
  const n=Math.ceil((t-y)/2.517);
  for(let i=0;i<n;i++)box(dark,u,t-(t-y)*i/n,.143,w,.081,.126,f);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/6;
    gold.strut(f(u,t,.15),f(u+w*.485*Math.cos(a),t+h*.983*Math.sin(a),.15),.051);
  }
  box(ivory,u,y-.121,.221,w+.465,.247,.631,f);
}

// The east end has a blank inset below the central arch. The west end
// carries continuous glass instead, and meets the pedestrian path.
// https://www.quanhuaoffice.com/images/hpq/puxishibo01.jpg
// https://cdn.vanshidc.com/wm/pu-xi-shi-bo-guan-li-center/exterior-01-wm.jpg
function endWall(k:Reception,s:number) {
  const {box,stone,ivory,reveal,dark,gold,caps}=k;
  const f=localFace(s>0?p.r:p.l,p.z,-s*Math.PI/2);
  const h=p.h-2.439;
  const a=8.157;
  for(const b of signs) {
    const x=b*a;
    windowBay(k,f,x,18.111,3.312,19.588,1.451);
    const tall=b<0;
    windowBay(k,f,x,tall?3.691:10.343,3.314,15.184,1.467);
    if(tall) {
      box(dark,x,6.755,.091,3.258,6.421,.03,f);
      for(let j=0;j<7;j++)box(caps,x,3.836+.968*j,.119,3.266,.055,.066,f);
    }
    const u=b*(p.d/2-.278);
    box(stone,u,h/2,.214,1.031,h+.037,.801,f);
    box(ivory,u,h+1.828,.148,.923,3.73,.829,f);
    box(caps,u,h+3.774,.173,.267,.362,.25,f);
    box(stone,b*4.159,15.443,.161,.636,16.316,.577,f);
    box(ivory,b*4.156,h+.247,.28,1.139,.177,.98,f);
    box(reveal,b*8.422,17.793,.327,8.87,.44,.757,f);
    box(ivory,b*8.422,17.965,.346,8.966,.17,.778,f);
    box(reveal,b*8.493,h-.034,.326,8.841,.344,.657,f);
    finial(k,f,b*7.39,h-.316,.141,.849);
  }
  windowBay(k,f,0,17.946,5.608,22.218,2.618);
  arch(k,f,0,22.163,7.274,3.142,.719);
  finial(k,f,0,25.626,.144);
  if(s>0) {
    box(stone,0,13.056,.173,5.886,8.238,.396,f);
    box(reveal,0,8.797,.307,8.566,.267,.824,f);
    box(ivory,0,12.361,.414,4.254,5.464,.061,f);
    for(const b of signs) {
      gold.strut(f(b*1.257,13.761,.479),f(0,11.442,.479),.11);
      for(let i=0;i<4;i++) {
        const t=1-i*.187;
        gold.strut(f(0,11.317+i*.463,.487),f(b*t,11.581+i*.442,.487),.087);
      }
    }
    gold.strut(f(0,10.245,.503),f(0,13.982,.503),.117);
    k.arched(f,stone,0,15.182,5.773,1.974,.386);
  } else windowBay(k,f,0,5.312,5.612,15.614,1.433);
}

function elevation(k:Reception,s:number,bronze:Members) {
  const {stone,ivory,reveal,dark,caps,light,gold,box}=k;
  const f=localFace(p.x,s>0?p.s:p.n,s>0?0:Math.PI);
  const outer=p.w/2-5.351;
  revolvingDoor(k,f,bronze);
  for(const b of signs) {
    const x=outer*b;
    box(stone,x,12.431,.044,9.187,24.884,.722,f);
    const tall=localFace(p.x+x*s,(s>0?p.s:p.n)+s*.418,s>0?0:Math.PI);
    windowBay(k,tall,0,.638,5.151,19.709,2.882);
    arch(k,tall,0,21.873,7.446,3.403,.73);
    finial(k,tall,0,25.694,.226);
    for(const d of signs) {
      box(stone,x+d*3.987,11.049,.681,.991,22.312,.897,f);
      box(ivory,x+d*3.988,21.636,.803,1.379,.374,1.181,f);
    }
    for(const [y,w,h] of [[6.411,8.816,.327],[17.93,8.808,.243],[22.778,8.68,.282]])
      box(ivory,x,y,.786,w,h,.832,f);
    for(let j=0;j<5;j++) {
      const a=b*(8.021+5.377*j);
      if(j===2) {
        box(reveal,a,11.13,.148,2.331,22.267,.533,f);
        for(const d of [-.746,0,.746])box(dark,a+d,11.169,.461,.574,21.932,.14,f);
        continue;
      }
      windowBay(k,f,a,.446,3.689,4.751,1.813);
      windowBay(k,f,a,7.087,3.69,17.569,2.088);
      box(bronze,a,12.294,.337,3.241,.379,.579,f);
      for(const t of signs) {
        box(ivory,a+t*2.487,10.478,.291,.427,20.956,.711,f);
        box(gold,a+t*2.487,19.842,.613,.608,.137,.373,f);
      }
      box(reveal,a,21.184,.22,5.214,.448,.778,f);
      box(ivory,a,21.406,.257,5.486,.239,.847,f);
      if(j%2===0)finial(k,f,a,22.815,.316,.744);
      box(light,a,6.498,.437,4.226,.09,.131,f);
      box(light,a,21.093,.489,4.628,.095,.094,f);
    }
    box(stone,b*16.839,22.128,.014,33.647,1.271,.519,f);
    box(ivory,b*16.846,22.878,.048,33.654,.214,.644,f);
    box(caps,b*16.777,22.657,.38,33.276,.114,.137,f);
  }
  windowBay(k,f,0,8.976,6.23,18.229,2.637);
  arch(k,f,0,19.057,8.797,3.322,.583);
  box(ivory,0,8.186,.357,9.312,.448,.691,f);
  box(light,0,7.955,.453,9.093,.094,.122,f);
}

export const westExpoOffice:ShanghaiSite={
  key:westOfficeKey,ways:[],requires:[985832361,496382750],
  build(lots,material) {
    const k=reception('Puxi Expo Management Building',p,lots,material);
    const {plinth,belt,box,stone,caps,dark,roof,reveal}=k;
    const bronze=k.paint('Entrance bronze',0xb26f49,.646,.395,.157,'bronze');
    plinth(stone,p,22.669);
    belt(reveal,p,.271,.573,.133);
    belt(roof,p,22.753,.194,.021);
    for(const s of signs) {
      endWall(k,s);
      elevation(k,s,bronze);
      box(stone,p.x+s*(p.w/2-2.771),23.413,p.z,5.516,1.37,p.d-.281);
      box(caps,p.x+s*(p.w/2-2.817),24.117,p.z,5.521,.223,p.d-.473);
      box(dark,p.x+s*6.17,23.164,p.z,4.869,.743,p.d-.721);
      for(let i=0;i<4;i++) {
        const x=p.x+s*(13.914+i*6.479);
        for(const b of signs) {
          box(reveal,x,23.036,p.z+b*5.713,6.266,.478,11.194);
          box(caps,x,23.287,p.z+b*5.722,6.117,.129,10.985);
        }
      }
    }
    return k.build();
  },
};
