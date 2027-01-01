import { type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { quayOrigin, quayPoint } from './space-shanghai-banks31-jiangnan-quay-plan';
import type { palace } from './space-shanghai-banks31-jiangnan-jumen-plan';

export function reception(name:string,at:typeof palace,lots:Lot,material:MaterialFactory) {
  const [x,z]=quayPoint(at.x,at.z);
  const k=yard(name,[x,z],lots,material);
  const end=quayPoint(1,0);
  const {build}=k.axes([quayOrigin[0]-x,quayOrigin[1]-z],[end[0]-x,end[1]-z]);
  const {paint,box}=k;
  const ivory=paint('Moulded stone',0xe1dace,.046,.751,.173);
  const stone=paint('Coursework',0xcfc6b7,.061,.779,.19,'ashlar');
  const reveal=paint('Deep reveals',0x908777,.092,.761,.114);
  const dark=paint('Under cornice',0x534d44,.21,.617,.092);
  const glass=paint('Tinted bays',0x395461,.37,.247,.047,'glass');
  const gold=paint('Brass thresholds',0xba975f,.71,.37,.182);
  const caps=paint('Roof details',0x96948d,.403,.53,.073);
  const light=paint('Cove lights',0xffce8c,.035,.456,1.917);
  const roof=paint('Flat roof',0x575451,.142,.813,.052,'terrace');

  function plinth(m:Members,p:typeof palace,h=p.h) {
    k.foundation(m,p.x,h,p.z,p.w,p.d);
  }
  function belt(m:Members,p:typeof palace,y:number,h:number,reach:number) {
    box(m,p.x,y,p.z,p.w+2*reach,h,p.d+2*reach);
  }
  function door(f:Face,x:number,y:number,w:number,h:number) {
    box(dark,x,y+h/2,.047,w+.292,h+.17,.191,f);
    sheet(glass,f,y,y+h,x-w/2,x+w/2,.153);
    const top=y+h;
    for(const u of [-.5,-.257,0,.257,.5])box(gold,x+u*w,y+h/2,.197,.082,h,.091,f);
    for(const t of [y+.183,y+h*.537,top-.818,top])box(gold,x,t,.196,w,.094,.105,f);
    for(const s of signs)box(gold,x+s*.147,y+1.257,.292,.057,.795,.091,f);
    box(ivory,x,top+.237,.158,w+.531,.331,.386,f);
    box(light,x,top+.066,.249,w+.156,.07,.094,f);
  }

  // The lower and upper courses are independent of individual windows.
  // Cappings and dentils cast shadows between two fine continuous bands.
  function entablature(f:Face,w:number,y:number,balustrade=true) {
    for(const [v,height,t] of [[-.081,.241,.517],[.393,.746,.36],[.765,.128,.464],
      [.961,.222,.539],[1.187,.276,.813],[1.418,.183,.704]])box(ivory,0,y+v,t/2-.116,w+.383,height,t,f);
    box(reveal,0,y+.776,.406,w+.273,.096,.164,f);
    box(light,0,y+1.055,.567,w+.179,.064,.075,f);
    const n=Math.round(w/.616);
    for(let i=0;i<n;i++)box(stone,w*((i+.5)/n-.5),y+.913,.516,.271,.242,.253,f);
    if(!balustrade)return;
    box(ivory,0,y+2.087,.151,w+.272,.153,.449,f);
    const spacing=w/Math.round(w/.424);
    const count=Math.round(w/spacing);
    for(let i=0;i<=count;i++) {
      const u=w*(i/count-.5);
      if(i%15===0||i===count) {
        box(ivory,u,y+1.843,.151,.523,.761,.447,f);
        box(ivory,u,y+2.258,.162,.589,.132,.535,f);
      } else {
        const p=(v:number)=>f(u,y+v,.155);
        stone.strut(p(1.452),p(2.071),.139);
      }
    }
  }
  function arched(f:Face,m:Members,u:number,y:number,w:number,h:number,d:number,n=14) {
    const p=(j:number,dy=0,r=0)=>f(u-(w/2+r)*Math.cos(j*Math.PI/n),y+(h+r)*Math.sin(j*Math.PI/n)+dy,d+r*.273);
    for(let i=0;i<n;i++) {
      m.triangle(f(u,y,d),p(i+1),p(i));
      ivory.quad(p(i),p(i+1),p(i+1,0,.194),p(i,0,.194));
      if(i%2===1)gold.strut(p(i,0,.181),p(i,0,.278),.088);
    }
  }
  return {...k,build,ivory,stone,reveal,dark,glass,gold,caps,light,roof,plinth,belt,door,entablature,arched};
}

export type Reception=ReturnType<typeof reception>;
