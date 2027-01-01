import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  longyangAxis, longyangStops, longyangStopsKey, stopBack, stopBenches,
  stopFloor, stopHeight, stopLegs, stopPanes, stopRear,
} from './space-shanghai-banks31-nanmatou-longyang-plan';
import { shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

const curbYellow='platform-yellow';

function canopy(p:Plot,font:Font,{axis,edge,line}:typeof longyangStops[number]) {
  const {point,box,slab}=stations(p,axis);
  const xyz=(u:number,y:number,v=0):Vec3=>{
    const [x,z]=point(u,v);
    return [x,y,z];
  };
  const f:Face=(x,y,z)=>p.point(...xyz(x,y,z));
  function label(material:string,text:string,x:number,y:number,z:number,w:number,h:number) {
    printSign(p.g,f,font,text,[x,y,z],w,h,p.finishMaterial(material));
  }
  const low=stopHeight;
  slab('flags',stopFloor(edge),low);
  // Short raised kerbs leave a flush connection around each end.
  for (let i=0;i<16;i++) {
    const u=i-.826;
    box(i%2?curbYellow:'void',u,edge-.088,low-.009,.993,.169,.113);
    if (u<4.81||u>7.913) box('curb',u,stopBack+.108,low+.043,.99,.183,.158);
  }
  box(curbYellow,5.972,edge-.742,low+.006,18.581,.337,.019);
  for (const u of [-1.932,13.724]) box(curbYellow,u,edge-1.668,low+.008,.351,1.572,.021);
  for (let j=0;j<31;j++) box('curb',-3.17+.61*j,edge-.741,low+.018,.021,.326,.015);
  const r=stopRear;
  for (const x of stopLegs) {
    box('ink',x,r,1.013,.166,.188,3.039);
    box('zinc',x,r,low+.073,.315,.376,.152);
    p.beam('ink',xyz(x,2.397,-1.343),xyz(x,2.684,1.441),.108,4,.205);
    p.beam('zinc',xyz(x,1.961,r),xyz(x,2.555,.176),.061);
  }
  // The long black fascia hides the section ends. The brushed silver
  // lip and recessed strip light follow the nose of the pitched roof.
  const c=8.091,w=14.77;
  for (let j=0;j<16;j++) {
    const z=-1.273+j*.181;
    box('ink',c,z,2.701+.103*z,w,.187,.128);
  }
  box('ink',c,-1.414,2.531,w+.112,.146,.247);
  box('zinc',c,1.535,2.81,w+.116,.163,.247);
  box('ink',c,1.629,2.794,w-.124,.049,.157);
  box('glow',c,1.239,2.738,w-.294,.079,.047);
  for (const x of [c-w/2,c+w/2])
    p.beam('zinc',xyz(x,2.538,-1.418),xyz(x,2.836,1.581),.124,4,.241);

  for (const [i,[a,b]] of stopPanes.entries()) {
    const x=(a+b)/2,w=b-a;
    box('ink',x,r,1.049,w,.147,2.031);
    box(i?'pane':'chalk',x,r+.083,1.061,w-.171,.063,1.864);
    if (i) {
      box('zinc',x,r+.129,1.061,.045,.063,1.861);
      box('zinc',x,r+.129,1.626,w-.116,.051,.05);
      continue;
    }
    box('jade',x,r+.121,1.764,w-.195,.051,.344);
    label('chalk','龙阳路世博大道',x,1.751,r+.153,2.167,.264);
    label('ink',line,x-.893,1.24,r+.141,.818,.376);
    label('jade',line==='640'?'港城路地铁站':'御青路御桥路',x+.481,1.302,r+.166,1.531,.227);
    box('jade',x+.481,r+.138,1.115,1.519,.029,.021);
    // A simplified route diagram, without invented stop names or times.
    for (const y of [.451,.892]) {
      box('jade',x,r+.132,y,w-.578,.032,.046);
      for (let j=-5;j<=5;j++) box('ink',x+j*.236,r+.164,y,.051,.027,.121);
    }
  }
  for (const [a,b] of stopBenches) {
    const x=(a+b)*.5,w=b-a;
    for (const u of [a+.143,b-.143]) box('ink',u,-.425,low+.188,.13,.372,.467);
    for (let j=0;j<3;j++) box('zinc',x,-.571+j*.147,low+.448,w,.128,.079);
  }
  for (const x of [2.943,12.929]) {
    box('zinc',x,.488,2.216,2.791,.162,.517);
    box('ink',x,.578,2.216,2.706,.055,.452);
    label('chalk','龙阳路世博大道',x,2.213,.612,2.126,.261);
    for (const s of [-1,1]) box('ink',x+s*.88,.488,2.588,.05,.062,.284);
  }
  // The platform node marks the boarding end of the shelter.
  const [x,z]=point(0,0);
  p.taper('ink',[x,low,z],[x,2.811,z],.115,.078,8);
  box('ink',0,0,low+.132,.263,.257,.297);
  box('ink',0,0,.797,.682,.174,1.808);
  box('chalk',0,.094,.803,.593,.035,1.712);
  box('jade',0,.126,1.437,.549,.044,.294);
  label('chalk',line,0,1.441,.156,.438,.19);
  for (let j=0;j<9;j++) {
    box('jade',-.184,.128,1.146-j*.119,.056,.038,.057);
    box('ink',.043,.134,1.146-j*.119,.337,.027,j%3?.018:.038);
  }
  box('ink',0,0,2.274,.811,.154,.662);
  box('signal',0,.084,2.428,.751,.038,.221);
  label('chalk',line,0,2.123,.097,.421,.211);
  label('chalk','公交站',0,2.428,.113,.553,.143);
  box('glow',0,0,2.719,.221,.227,.223);
  p.beam('ink',xyz(0,2.731,0),xyz(0,3.118,-.451),.07);
  p.beam('pane',xyz(0,3.119,-.557),xyz(0,3.286,.184),.604,4,.057);
}

export const longyangStopsSite: ShanghaiSite={
  key:longyangStopsKey,ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(longyangAxis)(26,14),'Longyang Road at Shibo Avenue');
    p.palette();
    p.surface('flags','pavers',0xaca99f,.047,.77,.039);
    p.surface('curb','concrete',0xa3a196,.086,.633,.019);
    p.paint('jade',0x346477,.173,.44,.112);
    p.paint(curbYellow,0xe8bf57,.081,.57,.181);
    p.paint('glow',0xfce8bb,.123,.53,1.547);
    for (const stop of longyangStops) canopy(p,font,stop);
    return p.finish();
  },
};
