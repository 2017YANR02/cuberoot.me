import type { Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { offset, tau } from './space-xuhui-kit';
import { facade } from './space-xuhui-elements';
import signs from './space-shanghai-inscriptions.json';

// Pavement fixtures in a frame facing oncoming traffic. The traffic lanterns
// are static architectural detail, independent of the traffic simulation.
export function crossingPost(p:Plot,x:number,z:number,y:number) {
  p.pole('seam',x,z,y-.012,y+.028,.188,8);
  p.pole('chalk',x,z,y+.026,y+.923,.092,8);
  for(const h of [.393,.577,.83])p.pole('signal',x,z,y+h-.084,y+h+.082,.095,8);
  p.pole('lip',x,z,y+.92,y+.933,.102,8);
}

export function avenueLight(p:Plot,x:number,z:number,a:number,short=false){
  const y=-.407,h=short?5.7:8.928;
  const f=facade(p,x,z,a);
  p.taper('panel',[x,y,z],[x,h,z],.195,.092,8);
  p.pole('seam',x,z,y-.12,y+.28,.302,8);
  p.pole('zinc',x,z,y+.273,y+.94,.233,8);
  f.box('seam',0,y+.65,.115,.096,.351,.009);
  for(const s of short?[1]:[1,-1]){
    const r=s===1?2.308:1.206,H=s===1?h-.19:h-1.951;
    f.beam('panel',[0,H-.22,0],[s*r,H,0],.082,6);
    f.beam('seam',[0,H-.628,0],[s*r*.47,H-.12,0],.053);
    const [u,,v]=f.at(s*r,H,0);
    p.oval('panel',u,H+.032,v,.543,.093,.458,8);
    f.box('light',s*r,H-.062,0,.673,.026,.321);
    f.box('beacon',s*r,H-.082,0,.556,.013,.201);
  }
}

export function trafficSignals(p:Plot,x:number,z:number,a:number,sign?:string){
  const f=facade(p,x,z,a);
  p.pole('panel',x,z,-.48,5.518,.174,10);
  p.pole('seam',x,z,-.481,.117,.302,8);
  p.pole('zinc',x,z,.093,.605,.224,8);
  for(const s of [-1,1]){
    f.beam('panel',[0,4.605,0],[s*2.49,5.41,0],.081,6);
    f.beam('panel',[0,4.518,0],[s*2.49,4.773,0],.056);
    f.box('ink',s*2.463,5.228,0,.47,1.34,.185);
    f.box('void',s*2.463,5.228,.087,.412,1.271,.053);
    for(let j=-1;j<=1;j++){
      const y=5.228+j*.412,u=s*2.463;
      f.beam('liner',[u,y,.1],[u,y,.211],.369,10);
      f.beam(j===-1?'go':'ink',[u,y,.208],[u,y,.231],.293,10);
      for(let k=-2;k<=2;k++) {
        const angle=k*.504;
        f.box('void',u+Math.sin(angle)*.181,y+Math.cos(angle)*.18,.282,.127,.034,.228);
      }
    }
  }
  f.box('blue',0,2.434,.046,1.632,.555,.059);
  for(const s of [-1,1])for(const t of [-1,1]){
    const u=s*.601;
    f.beam('chalk',[u,2.43,.088],[u-s*.218,2.434+t*.222,.088],.077);
  }
  if(sign){
    f.box('blue',0,3.47,0,2.321,.724,.081);
    f.box('chalk',0,3.781,.041,2.252,.017,.016);
    f.label('reflector',sign,0,3.478,.054,1.818,.401,.018);
  }
}

export function roadSign(p:Plot,x:number,z:number,a:number){
  const f=facade(p,x,z,a);
  p.pole('panel',x,z,-.48,3.662,.096,8);
  p.pole('seam',x,z,-.361,.154,.162,8);
  for(const i of [-1,1])f.box('seam',0,3.092+i*.271,0,.157,.074,.242);
  f.box('blue',0,3.13,.139,2.025,.742,.056);
  f.box('chalk',0,2.998,.169,1.946,.018,.009);
  f.label('reflector',signs.longteng,0,3.235,.175,1.379,.342,.019);
  f.label('reflector','LONGTENG AVE',0,2.865,.173,1.428,.144,.014);
  for(const s of [-1,1]) {
    f.box('chalk',s*.825,3.236,.17,.127,.025,.017);
    for(const d of [-1,1])f.beam('chalk',[s*.895,3.236,.182],[s*.814,3.236+d*.071,.182],.026);
  }
}

// Thin geometry follows the lane even at street level. The two wheel
// glyphs lie flat so they read correctly from the saddle in each direction.
export function bicycleMark(p:Plot,x:number,z:number,a:number,y:number){
  const at=(u:number,v:number)=>offset(x,z,a,u,v);
  const stroke=(l:Point,r:Point,w=.052)=>p.stick('stripe',l,r,y,.004,w);
  for(const v of [-.708,.708]){
    const wheel=(t:number)=>at(.24*Math.cos(t),v+.44*Math.sin(t));
    for(let i=0;i<14;i++)stroke(wheel(i*tau/14),wheel((i+1)*tau/14));
  }
  for(const [u,v,s,t] of [[0,.696,-.362,.26],[-.362,.26,0,-.57],[-.362,.26,.121,.048],
    [.121,.048,0,.696],[.121,.048,0,-.57],[-.27,-.464,.037,-.798],[-.27,-.464,-.255,-.216],
    [-.438,.426,-.438,.101]])stroke(at(u,v),at(s,t),.069);
}

export function arrow(p:Plot,x:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  const y=-.596;
  f.box('stripe',0,y,.417,.218,.005,3.82);
  for(const s of [-1,1]){
    const head=f.at(0,y,-2.42),tip=f.at(s*.585,y,-.739),back=f.at(0,y,-1.343);
    if(s>0)p.tri('stripe',head,back,tip);
    else p.tri('stripe',head,tip,back);
  }
}
