import type { Font } from 'three/addons/loaders/FontLoader.js';
import {wordmark,type Face} from './space-shanghai-block';
import type {FactoryFinish} from './space-shanghai-gate-m-factory';
import {conveyorFeet,factoryGrade as grade,groundRamp} from './space-shanghai-gate-m-plan';
import type {MediaPortKit} from './space-shanghai-media-port-kit';

// The orange folds follow the old conveyor line on the riverside face.
// The two levels meet at one casing, so there is no hidden pair of
// coplanar end panels where the runs change direction.
export function conveyor(k:MediaPortKit,s:FactoryFinish,f:Face,font:Font) {
  const {m,strip}=k;
  const back=18.06, front=23.36, depth=front-back, h=6.39;
  const start=groundRamp[0][0],loc=40.39,end=51.53,landing=5.38;
  const head=-.32,crown=15.77;
  const line=(x:number)=>landing+(crown-landing)*Math.min(1,(loc-x)/(loc-head));
  const foot=(x:number)=>grade+(landing-grade)*Math.max(0,Math.min(1,(x-17.63)/(loc-17.63)));
  for(const [x,z] of conveyorFeet) {
    const level=x<start?line(x):foot(x);
    if(level<=.37)continue;
    s.shell.strut(f(x,.09,z),f(x,level,z),.554);
    s.joint.strut(f(x,.09,z),f(x,.436,z),.661);
    const delta=x<start?1.94:x>45?-1.74:1.105;
    s.girder.strut(f(x,Math.max(grade,level-1.86),z),f(x+delta,level+.14,z),.16);
    if(z>20)s.girder.strut(f(x,level-.24,back+.053),f(x,level-.24,front-.053),.31,4,.266);
  }

  // The window is set back between the folded hems, with a second line
  // of slim supports, amber reveals and a continuous low light.
  function segment(a:number,b:number,lo:number,hi:number,entry=false) {
    const pitch=(hi-lo)/(b-a), width=b-a;
    const q:Face=(u,y,d=0)=>f(u,y+lo+(u-a)*pitch,front+d);
    const inset:Face=(u,y,d=0)=>q(u,y,d-.221);
    const lintel=4.38,sill=2.41;
    strip(s.red,q,a,b,0,sill);
    strip(s.red,q,a,b,lintel,h);
    strip(s.amber,inset,a,b,sill-.03,lintel+.03);
    strip(m.glass,q,a,b,sill,lintel,-.098);
    const rear:Face=(x,y,d=0)=>q(-x,y,-depth-d);
    strip(s.red,rear,-b,-a,0,h);
    strip(s.girder,rear,-b,-a,sill,lintel,.04);
    m.base.quad(q(a,0),q(a,0,-depth),q(b,0,-depth),q(b,0));
    s.red.quad(q(b,h),q(b,h,-depth),q(a,h,-depth),q(a,h));
    for(const [y,d] of [[sill,-.09],[lintel,-.09],[.097,-.071],[h-.097,-.071]]) {
      s.red.strut(q(a,y,d),q(b,y,d),.29,4,.175);
    }
    m.light.strut(q(a,sill+.115,-.171),q(b,sill+.115,-.171),.053,4,.083);
    m.copper.strut(q(a,lintel-.175,-.134),q(b,lintel-.175,-.134),.086);
    s.girder.strut(q(a,-.089,-.61),q(b,-.089,-.61),.191,4,.183);
    const panes=Math.ceil(width/1.36);
    for(let j=0;j<panes;j++){
      const x=a+width*j/panes;
      m.dark.strut(q(x,sill,-.131),q(x,lintel,-.131),.066,4,.075);
      if(j%3===0){
        m.light.strut(q(x+.246,lintel-.214,-.159),q(Math.min(b,x+.813),lintel-.214,-.159),.046,4,.049);
        s.girder.strut(q(x,-.04,-.18),q(x,-.04,-depth+.06),.136,4,.111);
      }
    }
    if(entry) {
      strip(m.reveal,q,a+.45,b-.35,.004,h-.517,.048);
      const mid=(a+b)/2;
      strip(m.arcade,q,a+.517,b-.459,.04,4.31,.069,7.45,10.299,8.94,5.136);
      for(let j=-2;j<=2;j++){
        const x=mid+j*1.251;
        m.dark.strut(q(x,0,.137),q(x,4.322,.137),.137,4,.093);
      }
      for(const sign of [-1,1]){
        const x=mid+sign*.145;
        m.sill.strut(q(x,.719,.275),q(x,1.847,.275),.064,6);
        for(const y of [.748,1.82])m.sill.strut(q(x,y,.137),q(x,y,.299),.048);
      }
      s.red.strut(q(a+.104,4.249,.394),q(b-.104,4.249,.394),.996,4,.175);
      m.light.strut(q(a+.54,4.13,.66),q(b-.56,4.13,.66),.085);
      wordmark(k.g,q,font,'GATE M',[mid,5.037,.102],4.286,.798,m.sign.material,{weight:0,depth:.06});
    }
  }
  // Intersect the two runs once, at the leading edge of the orange
  // folds, and again where the two window slots become one. Continuing
  // both ribbons into the turn gives coincident panels at a distance.
  const angle=(crown-landing)/(loc-head)+(landing-grade)/(loc-17.63);
  const endFold=loc-h/angle,endSlot=loc-(4.38-2.41)/angle;
  segment(start,17.63,grade,grade,true);
  segment(17.63,endFold,grade,foot(endFold));
  segment(loc,end,landing,landing);
  segment(head,endFold,crown,line(endFold));
  segment(-8.56,head,crown,crown);
  const a=endFold,b=endSlot,c=loc;
  const rise:Face=(x,y,d=0)=>f(x,foot(x)+y,front+d);
  const fall:Face=(x,y,d=0)=>f(x,line(x)+y,front+d);
  strip(s.red,rise,a,c,0,2.41);
  strip(s.red,fall,a,c,4.38,h);
  s.red.triangle(rise(a,4.38),rise(b,4.38),fall(a,2.41));
  s.red.quad(rise(a,0,-depth),fall(a,h,-depth),fall(c,h,-depth),rise(c,0,-depth));
  m.base.quad(rise(a,0),rise(a,0,-depth),rise(c,0,-depth),rise(c,0));
  s.red.quad(fall(c,h),fall(c,h,-depth),fall(a,h,-depth),fall(a,h));
  for(const [mat,d] of [[s.amber,-.221],[m.glass,-.098]] as const){
    strip(mat,rise,a,b,2.41,4.38,d);
    strip(mat,fall,a,b,2.41,4.38,d);
    mat.quad(rise(b,2.41,d),rise(c,2.41,d),fall(c,4.38,d),fall(b,4.38,d));
  }
  for(const [fn,heights] of [[rise,[.097,2.41]],[fall,[4.38,h-.097]]] as const){
    for(const y of heights)s.red.strut(fn(a,y,-.09),fn(c,y,-.09),.29,4,.175);
  }
  m.light.strut(rise(a,2.525,-.171),rise(c,2.525,-.171),.053,4,.083);
  m.light.strut(fall(a,2.525,-.171),fall(b,2.525,-.171),.053,4,.083);
  for(let j=0;j<10;j++){
    const x=a+j*(c-a)/10;
    m.dark.strut(rise(x,2.41,-.131),fall(x,4.38,-.131),.066,4,.075);
    if(j%3===0)s.girder.strut(rise(x,-.04,-.18),rise(x,-.04,-depth+.06),.136,4,.111);
  }
  for(const [x,hand,height] of [[-8.56,-1,crown],[end,1,landing],[start,-1,grade]]) {
    const cheek:Face=(u,y,d=0)=>f(x+hand*d,height+y,front-hand*u);
    const l=hand>0?0:-depth,r=l+depth;
    strip(s.red,cheek,l,r,0,h);
    strip(s.amber,cheek,l+.27,r-.27,2.41,4.38,.014);
    for(let j=0;j<=4;j++){
      const u=l+.27+j*(depth-.54)/4;
      m.dark.strut(cheek(u,2.41,.082),cheek(u,4.38,.082),.079);
    }
    m.light.strut(cheek(l+.26,2.55,.076),cheek(r-.26,2.55,.076),.062);
    // Branch back to the old galleries at the three landings.
    const width=hand>0?7.79:7.69;
    const v=x-hand*width;
    for(const y of [height+.16,height+h-.162])s.red.strut(f(x,y,16.875),f(v,y,16.875),2.411,4,.33);
    for(const p of [x,v])s.red.strut(f(p,height+.12,16.85),f(p,height+h-.14,16.85),2.345,4,.236);
  }
}
