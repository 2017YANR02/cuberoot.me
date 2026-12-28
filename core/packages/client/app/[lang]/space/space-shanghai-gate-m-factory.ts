import { ExtrudeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, planPoint, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { makeMediaPort, type MediaPortKit } from './space-shanghai-media-port-kit';
import { displayBays } from './space-shanghai-media-port-retail';
import { gateFinish } from './space-shanghai-gate-m-finish';
import { factoryAxis, factoryWay, factoryGrade as grade, pierXs, hallHalf, glassZ, pierZ } from './space-shanghai-gate-m-plan';
import { conveyor } from './space-shanghai-gate-m-ramp';
import signs from './space-shanghai-inscriptions.json';

// GATE M, former cement warehouse #8. The MVRDV section and four elevations
// give the roof pitch, end bays, conveyor return and open truss spacing.
// https://www.mvrdv.com/projects/847/gate-m-west-bund-dream-center
// https://www.gooood.cn/gate-m-west-bund-dream-center-by-mvrdv.htm
const levels=[grade,6.81,7.955,11.87,15.54,18.98,22.32];
const top=levels[6], eave=24.51, ridge=26.59;
const roofAt=(z:number)=>ridge-(ridge-eave)*Math.abs(z)/20.73;
function finishes(k:MediaPortKit) {
  const {batch,finish}=k;
  return {
    shell:batch(gateFinish(finish('Cast cement',0xd8c8ac,.019,.786,.105),'board')),
    joint:batch(gateFinish(finish('Lower cement',0xbaa991,.028,.776,.077),'board')),
    girder:batch(finish('Web iron',0x384147,.51,.477,.054)),
    deck:batch(gateFinish(finish('Galvanised roof',0xd1d2ca,.26,.51,.107),'seam')),
    cobalt:batch(finish('Cobalt roof type',0x1144bd,.113,.47,.105)),
    red:batch(gateFinish(finish('Vermilion casing',0xf25519,.188,.38,.324),'enamel')),
    amber:batch(finish('Amber glass',0x693524,.33,.213,.239)),
    chrome:batch(finish('Bright caps',0xe8e6d9,.39,.33,.076)),
  };
}
export type FactoryFinish=ReturnType<typeof finishes>;

function galleries(k:MediaPortKit,f:Face,s:FactoryFinish,side:number) {
  const {m,strip}=k;
  const gl:Face=(x,y,d=0)=>f(x*side,y,(glassZ+d)*side);
  const last=hallHalf;
  strip(m.reveal,gl,-last,last,grade,top,-.05);
  const offset=side>0?0:78;
  for(let j=0;j<12;j++) {
    const a=Math.max(-last,pierXs[j]),b=Math.min(last,pierXs[j+1]),span=b-a;
    const n=(j===0||j===11)?4:6;
    const back=(j===0||j===11||(side<0&&j%4===2));
    const braced=j===3||j===8;
    const display=side>0&&(j===1||j===2||j===4||j===5||j===10);
    if(display) {
      const frame:Face=(u,y,z)=>gl((a+b)*.5+u,y,z);
      displayBays(k,frame,span-.23,grade,levels[1]-grade-.04,17+j);
    } else {
      strip(back?m.vent:m.arcade,gl,a,b,grade,levels[1],0,(j*6+offset)*1.49,10.299,n*1.49,5.136);
      strip(m.dark,gl,a,b,grade,grade+.354,.057);
      strip(s.girder,gl,a,b,3.84,3.97,.063);
    }
    strip(m.vent,gl,a,b,levels[1]-.26,levels[2]+.24,.117,0,0,span,1.54);
    strip(back?m.vent:m.office,gl,a,b,levels[2],top,0,offset+j*6,0,n,4*4.32);
    for(let p=0;p<n;p++){
      const x=a+span*p/n;
      m.dark.strut(gl(x,display?levels[1]:grade,.06),gl(x,top,.06),.114,4,.077);
    }
    if(braced) {
      for(const [lo,hi] of [[grade+.46,levels[3]],[levels[3],top-.13]]) {
        for(const sign of [1,-1]){
          const dep=.947+sign*.118;
          const l=sign>0?a:b,r=sign>0?b:a;
          s.girder.strut(gl(l,lo,dep),gl(r,hi,dep),.205,4,.21);
          s.girder.strut(gl(l,.5*(lo+hi),dep),gl(l,hi,dep),.27);
          for(const [x,y] of [[l,lo],[r,hi]]) {
            const z=x+(sign*(x===l?1:-1))*.399;
            m.base.strut(gl(x,y,dep),gl(z,y+(x===l?.48:-.48),dep),.284,4,.431);
          }
        }
      }
    }
  }
  for(const [j,x] of pierXs.entries()) {
    const d=pierZ-glassZ;
    const p=(h:number,t=0)=>gl(x,h,d+t);
    s.shell.strut(p(.11),p(top+.27),.933,4,.828);
    s.joint.strut(p(grade),p(grade+.664),1.027,4,.962);
    m.base.strut(p(.815,.04),p(.861,.04),.988,4,.863);
    m.light.strut(p(.326,.524),p(.409,.524),.097,4,.413);
    if(j===0||j===12||j===6){
      m.base.strut(gl(x-.521,grade,d),gl(x-.521,eave-.23,d),.116,8);
      for(let l=2;l<24;l+=3.04)m.sill.strut(gl(x-.52,l,d),gl(x-.52,l+.064,d),.173,8);
    }
  }
  for(let j=1;j<levels.length;j++){
    const y=levels[j];
    const bottom=y-(j===1?.61:j===2?.34:j===6?.72:.45);
    const h=y-bottom,c=(bottom+y)/2;
    s.shell.strut(gl(-52.27,c,.734),gl(52.27,c,.734),1.71,4,h);
    s.joint.strut(gl(-52.3,bottom+.015,1.591),gl(52.3,bottom+.015,1.591),.118,4,.095);
    if(j===1||j===6) {
      m.light.strut(gl(-51.73,bottom-.067,.83),gl(51.73,bottom-.067,.83),.091,4,.066);
      m.dark.strut(gl(-51.73,bottom-.022,.83),gl(51.73,bottom-.022,.83),.161,4,.071);
    }
  }
}

function gable(k:MediaPortKit,f:Face,s:FactoryFinish,side:number,font:Font) {
  const {m,strip,g}=k;
  const gl:Face=(x,y,d=0)=>f((hallHalf+d)*side,y,-x*side);
  const span=glassZ,n=18;
  for(let j=0;j<3;j++){
    const a=-span+2*span*j/3, b=a+2*span/3;
    const face:Face=(u,y,d)=>gl(u+(a+b)/2,y,d);
    displayBays(k,face,b-a-.058,grade,levels[1]-grade-.05,6*j+5,j===1?[font,'GATE M']:undefined);
  }
  strip(m.office,gl,-span,span,levels[1],top,0,side>0?38:116,0,n,4*4.32);
  strip(m.vent,gl,-span,span,levels[1],levels[2],.12);
  for(let j=0;j<=n;j++){
    const u=(j*2/n-1)*span;
    m.dark.strut(gl(u,grade,.18),gl(u,top,.18),.108,4,.182);
    if(j%3===0){
      const w=j===0||j===n?.637:.264;
      s.shell.strut(gl(u,grade,.266),gl(u,top,.266),.436,4,w);
    }
  }
  for(const y of levels.slice(1)) {
    const b=y>8&&y<21;
    (b?s.girder:s.shell).strut(gl(-17.37,y-.165,.203),gl(17.37,y-.165,.203),b?.49:1.34,4,b?.28:.543);
  }
  m.reveal.strut(gl(-16.66,5.14,.99),gl(16.66,5.14,.99),2.34,4,.234);
  m.light.strut(gl(-16.66,5.01,1.68),gl(16.66,5.01,1.68),.076);
  wordmark(g,gl,font,'8',[0,16.47,.596],3.63,4.167,m.sign.material,{weight:0,depth:.111});
  const band:Face=(u,y,d=0)=>gl(u,y,d+.56);
  for(const u of [-14.83,14.83]){
    strip(m.reveal,band,u-.428,u+.428,grade,4.323);
    for(let i=0;i<4;i++){
      const y=grade+.769+i*.133;
      m.chalk.strut(band(u-.28,y,.027),band(u+.13+.047*(i%3),y,.027),.023,4,.039);
    }
    wordmark(g,band,font,'M',[u,3.46,.043],.55,.51,s.red.material,{weight:0,depth:.046});
  }
}

function roof(k:MediaPortKit,f:Face,s:FactoryFinish,font:Font) {
  const {m,strip,slab}=k;
  const ring:Plan=[[-hallHalf,-glassZ],[hallHalf,-glassZ],[hallHalf,glassZ],[-hallHalf,glassZ]].map(([x,z])=>planPoint(f,x,z));
  slab(m.reveal,ring,top-.35,top-.07);
  for(const x of pierXs){
    const w=Math.abs(x)>50?.571:.347;
    s.shell.strut(f(x,top,-19.76),f(x,top,19.76),w,4,.504);
    for(const side of [-1,1]){
      s.shell.strut(f(x,ridge-.405,0),f(x,eave-.405,20.73*side),w,4,.527);
      for(let j=0;j<5;j++) {
        const z0=side*j*3.9,z1=z0+side*3.9;
        if(j>0||side>0)s.girder.strut(f(x,top,z0),f(x,roofAt(z0)-.46,z0),.181);
        s.girder.strut(f(x,top,z0),f(x,roofAt(z1)-.45,z1),.152);
      }
    }
  }
  for (const side of [-1,1]){
    const r:Face=(u,v,h=0)=>f(u*side,roofAt(v)+h,-v*side);
    strip(s.deck,r,-54.01,54.01,-20.75,0,0,0,0,108,20.75);
    strip(s.joint,(u,v,t)=>r(-u,v,t),-54.01,54.01,-20.75,0,-.133);
    s.chrome.strut(r(-54.03,-20.72,-.127),r(54.03,-20.72,-.127),.271,4,.371);
    for (const a of [-54,54])s.chrome.strut(r(a,-20.74,-.126),r(a,0,-.126),.21,4,.327);
    for (let j=0;j<5;j++){
      const v=-1.41-4.4*j;
      s.girder.strut(r(-53.87,v,-.194),r(53.87,v,-.194),.116,4,.247);
    }
  }
  m.sill.strut(f(-54,ridge+.091),f(54,ridge+.091),.491,4,.22);
  for(let j=0;j<10;j++){
    const x=(j-4.5)*9.4;
    for(const center of [1,11]){
      const z=-center,w=center===1?2.46:1.87,l=center===1?1.96:2.49;
      const r:Face=(u,v,d=0)=>f(u,roofAt(-v)+.315+d,-v);
      strip(s.girder,r,x-w,x+w,z-l,z+l);
      for(let p=-1;p<=1;p+=2) {
        m.reveal.strut(r(x+p*w,z-l,-.128),r(x+p*w,z+l,-.128),.19,4,.467);
        m.base.strut(r(x-w,z+l*p,-.128),r(x+w,z+l*p,-.128),.19,4,.49);
      }
      for(let n=0;n<=4;n++){
        const u=x+(n-2)*w*.5;
        m.sill.strut(r(u,z-l,.056),r(u,z+l,.056),.056);
      }
      m.sill.strut(r(x-w,z,.061),r(x+w,z,.061),.081);
    }
    s.girder.strut(f(x,ridge-.2,3),f(x,roofAt(8.56)+.12,8.56),.567,4,.224);
  }
  // Fit lettering to the pitched roof. Rotating a conventional upright
  // shop sign about Y would leave it sticking through the ridge.
  const roofFace:Face=(x,y,t=0)=>f(x,roofAt(-11.9-y)+.071+t,-11.9-y);
  for(const [text,center,width,height] of [['GATE M',-18.1,48.16,9.45],[signs.gateM.slice(2),25.96,32.3,8.48]] as const){
    const shapes=font.generateShapes(text,1);
    const geo=new ExtrudeGeometry(shapes,{depth:.047,bevelEnabled:false,curveSegments:3});
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox!;
    geo.translate(-.5*(min.x+max.x),-.5*(min.y+max.y),0);
    geo.scale(width/(max.x-min.x),height/(max.y-min.y),1);
    geo.translate(center,0,0);
    onFace(k.g,roofFace,geo,s.cobalt.material);
  }
}

export const factory:ShanghaiSite={
  key:'westBundFactory',ways:[factoryWay],
  build(lots,material,font){
    const k=makeMediaPort('Gate M cement works',lots,material);
    const s=finishes(k), f=factoryAxis(k.outline(factoryWay),true);
    for(const side of [-1,1]){
      galleries(k,f,s,side);
      gable(k,f,s,side,font);
    }
    roof(k,f,s,font);
    conveyor(k,s,f,font);
    for(const part of Object.values(s))part.flush();
    return k.complete();
  },
};
