import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { reception, type Reception } from './space-shanghai-banks31-jiangnan-jumen-kit';
import { gallery, northTent, palace, palaceKey, romanAxis, sideStair,
  westService } from './space-shanghai-banks31-jiangnan-jumen-plan';
import { column, fascia, portico } from './space-shanghai-banks31-jiangnan-jumen-portico';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

function bay(k:Reception,f:Face,x:number,y:number,w:number,h:number,blind:boolean,gable=true) {
  const {box,ivory,stone,reveal,glass,gold}=k;
  box(reveal,x,y+h/2,.043,w+.094,h+.156,.169,f);
  sheet(blind?stone:glass,f,y,y+h,x-w/2,x+w/2,.132);
  for(const s of signs) {
    box(ivory,x+s*(w/2+.078),y+h/2,.174,.185,h+.271,.227,f);
    box(ivory,x,y+(s>0?h:0),.189,w+.519,.191,.381,f);
  }
  if(blind) {
    for(const s of signs)box(ivory,x+s*w*.416,y+h/2,.175,.078,h-.254,.099,f);
    box(ivory,x,y+h+.134,.247,.369,.437,.229,f);
  } else {
    for(const a of [-.25,0,.25])box(ivory,x+a*w,y+h/2,.159,.066,h,.082,f);
    for(const a of [.25,.5,.75])box(ivory,x,y+a*h,.167,w,.065,.093,f);
    if(!gable)return;
    for(const s of signs)gold.strut(f(x+s*(w/2+.271),y+h+.164,.213),
      f(x,y+h+.894,.213),.126);
    ivory.triangle(f(x-w/2-.209,y+h+.111,.176),f(x+w/2+.209,y+h+.111,.176),f(x,y+h+.842,.176));
  }
}

function avenue(k:Reception) {
  const {box,plinth,belt,ivory,stone,roof,caps,entablature,gold,light,reveal}=k;
  const f=romanAxis,p=palace;
  plinth(stone,p,fascia+.933);
  belt(ivory,p,fascia+1.016,.263,.381);
  box(roof,p.x,fascia+1.173,p.z,p.w-.23,.114,p.d-.287);
  const west=localFace(p.l,p.z,Math.PI/2);
  for(const s of signs) {
    for(const [i,x] of [7.487,8.698,22.033,23.195].entries())
      column(k,west,x*s,i>1?1.106:.422,.008,fascia,i===0?.592:.517);
    for(const [i,x] of [4.566,11.585,15.762,19.939].entries()) {
      bay(k,f,s*x,1.397,1.733,2.788,i!==0);
      bay(k,f,s*x,7.238,1.864,3.006,true);
      if(!i)continue;
      const u=s*x;
      const a=f(u-1.293,4.491,.226),b=f(u+1.293,4.491,.226),c=f(u,5.207,.226);
      ivory.triangle(a,b,c);ivory.strut(a,c,.168);ivory.strut(c,b,.168);
    }
    box(stone,s*22.583,7.3,.466,3.329,14.582,1.114,f);
    box(ivory,s*22.583,14.596,.614,3.791,.303,1.333,f);
    box(gold,s*12.163,.19,.247,15.762,.249,.501,f);
    box(light,s*12.163,.356,.382,15.631,.098,.16,f);
  }
  entablature(f,p.d,fascia);
  box(ivory,0,12.618,.227,p.d,.376,.547,f);
  box(gold,0,12.91,.271,p.d,.101,.139,f);
  box(light,0,12.983,.329,p.d,.059,.071,f);
  box(ivory,0,13.815,.169,p.d,1.636,.519,f);
  // Upper flat roofs and the separate lower service pavilion on Jumen Road.
  box(stone,p.x,16.687,p.z-.161,38.617,2.488,37.783);
  box(ivory,p.x,17.948,p.z-.161,38.934,.231,38.016);
  box(caps,p.x,18.039,p.z-.161,38.641,.083,37.719);
  box(roof,p.x-3.406,18.263,p.z-3.169,6.551,.446,5.247);
  for(const s of signs) {
    box(ivory,p.x,18.161,p.z+s*7.991,39.731,.357,.453);
    for(let i=0;i<9;i++)box(reveal,p.x-17.32+i*4.239,18.097,p.z+13.189*s,.077,.05,9.138);
  }
  const a=westService,b=localFace(a.x,a.n,Math.PI);
  plinth(reveal,a);
  belt(ivory,a,a.h+.087,.263,.281);
  for(let i=-3;i<=3;i++) {
    bay(k,b,i*4.62,6.194,2.652,3.731,false);
    if(i===0)k.door(b,0,0,3.748,4.008);
    else bay(k,b,i*4.62,.901,2.652,3.171,false);
  }
  box(ivory,a.x,4.839,-119.641,40.692,.271,8.497);
  for(const {x,z,w,d,h} of northTent) {
    k.foundation(ivory,x,h,z,w,d);
    box(caps,x,5.072,-119.639,.13,.217,8.577);
    caps.strut([x,3.521,z],[x,4.752,z+1.384],.095);
  }
  box(caps,a.x,5.133,-123.881,40.751,.346,.229);
}

// The riverside veranda is over a solid lower storey. Keep the short
// stair beside it out of the cycle lane.
// https://16102703.s21i.faiusr.com/2/ABUIABACGAAglOq8kAYozLqfPTDAKziAHQ.jpg
function veranda(k:Reception) {
  const {box,plinth,belt,ivory,stone,glass,gold,light,caps,reveal,entablature}=k;
  const p=gallery,h=p.h,x=p.x,f=localFace(x,p.s,0),wall=localFace(x,p.n,0);
  plinth(reveal,p);
  belt(ivory,p,h-.171,.337,.243);
  box(stone,x,fascia+.475,p.z,p.w,.998,p.d+.263);
  box(ivory,x,fascia+1.093,p.z,p.w+.269,.263,p.d+.41);
  entablature(f,p.w,fascia);
  const count=9,span=(p.w-1.417)/count;
  for(let j=0;j<=count;j++) {
    const u=span*(j-count/2);
    column(k,f,u,-.317,h,fascia,.444);
    box(ivory,u,h/2,.156,.572,h,.294,f);
    if(!j)continue;
    const a=u-span/2;
    sheet(glass,f,.43,h-.573,a-span*.39,a+span*.39,.054);
    for(const v of [-.377,0,.377])box(caps,a+v*span,1.514,.102,.087,2.327,.088,f);
    box(light,a,2.782,.164,2.874,.104,.084,f);
    bay(k,wall,a,4.283,2.471,5.941,false,false);
    k.arched(wall,glass,a,10.206,2.467,1.873,.152);
    for(const s of signs) {
      gold.strut(f(a,h+.171,-.134),f(a+s*span*.42,h+.386,-.134),.081);
      box(light,u,h+.025,s*.687-.466,.576,.063,.152,f);
    }
    box(ivory,a,h+1.092,-.126,span-.459,.132,.19,f);
    for(let i=-4;i<=4;i++)ivory.strut(f(a+.396*i,h+.023,-.134),f(a+.396*i,h+1.048,-.134),.121);
  }
  const s=sideStair;
  for(let i=0;i<18;i++) {
    const d=s.d/18,h=(s.h+.081)*(i+1)/18-.081;
    k.foundation(stone,s.x,h,s.n+d*(i+.5),s.w,d);
    box(ivory,s.x,h-.045,s.n+d*i,s.w+.073,.091,.114);
    if(i%3===0)box(light,s.x,h-.12,s.n+d*i-.039,s.w-.21,.05,.033);
  }
  for(const u of [s.l,s.r]) {
    ivory.strut([u,1.001,s.n],[u,h+1.101,s.s],.19);
    for(let i=0;i<=9;i++)ivory.strut([u,h*i/9,s.n+s.d*i/9],[u,h*i/9+1.096,s.n+s.d*i/9],.174);
  }
}
export const lubinHall:ShanghaiSite={
  key:palaceKey,ways:[],requires:[441870728,985832361],
  build(lots,material,font) {
    const k=reception('Lubin Wedding Hall',palace,lots,material);
    avenue(k);
    veranda(k);
    portico(k,font);
    return k.build();
  },
};
