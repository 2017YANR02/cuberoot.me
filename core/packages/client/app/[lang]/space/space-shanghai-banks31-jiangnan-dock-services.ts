import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { annexes, annexKey, dockAngle, dockOrigin, museumWay, waterPedestal } from './space-shanghai-banks31-jiangnan-dock-plan';
import { signs, yard, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// The public opening aerial shows the low, square service wings and
// upper windows along the path immediately west of the exhibition.
// https://k.sina.cn/article_2149981442_p80261d0202702fn35.html
// https://www.openstreetmap.org/node/9551554976
function finishes(k:Yard) {
  const {paint}=k;
  const tile=paint('Warm precast',0xb5afa4,.089,.739,.063,'cladding');
  const basalt=paint('Stone skirt',0x686865,.084,.757,.058,'promenade');
  const coping=paint('Porcelain panels',0xd7d3c5,.093,.589,.184);
  const roof=paint('Flat membrane',0x7b7a77,.093,.829,.057,'terrace');
  const steel=paint('Satin metal',0x979a9a,.491,.436,.121);
  const iron=paint('Graphite frames',0x3a4045,.389,.519,.044);
  const glass=paint('Upper panes',0x415967,.452,.312,.057,'glass');
  const fin=paint('Ventilation panels',0x726f69,.482,.497,.087,'louvre');
  const light=paint('Entry strips',0xffe7bd,.126,.427,1.842);
  const green=paint('Enamel signs',0x27605b,.269,.473,.263);
  const paving=paint('Concrete squares',0xb6afa1,.089,.792,.077,'promenade');
  const wood=paint('Weathered timber',0x986948,.099,.732,.073,'timber');
  return {...k,tile,basalt,coping,roof,steel,iron,glass,fin,light,green,paving,wood};
}
type Kit=ReturnType<typeof finishes>;
type Block=typeof annexes[number];

// The upper storey is the most legible part of the long facade. Set the
// windows behind square pale heads, with the end panes facing the court.
function ribbon(k:Kit,f:Face,w:number,h:number,full:boolean) {
  const {box,tile,steel,coping,iron,glass,fin}=k;
  const span=w-(full?1.833:3.77),n=Math.max(3,Math.round(span/1.751)),pitch=span/n;
  const base=h-3.057,head=h-1.061;
  box(iron,0,(base+head)/2,.053,span+.21,head-base+.271,.128,f);
  for(let j=0;j<n;j++) {
    const u=(j-(n-1)/2)*pitch;
    const slatted=!full&&j===n-1;
    sheet(slatted?fin:glass,f,base,head,u-pitch/2+.017,u+pitch/2-.017,.137);
    if(j)box(steel,u-pitch/2,(base+head)/2,.151,.068,head-base+.071,.082,f);
    if(!slatted&&j%3===1)box(iron,u,head-.683,.17,pitch,.057,.083,f);
    if(j&&j%3===0)box(tile,u-pitch/2,(base+head)/2,.172,.22,head-base+.157,.341,f);
  }
  for(const s of signs)box(tile,s*(span/2+.126),(head+base)/2,.161,.241,head-base+.39,.331,f);
  box(steel,0,base-.09,.204,span+.551,.137,.412,f);
  box(coping,0,head+.136,.207,span+.613,.192,.456,f);
  box(iron,0,h-3.591,.063,w-.031,.064,.113,f);
}

function returnBays(w:number) {
  const n=Math.max(3,Math.floor((w-1.143)/2.681)),pitch=(w-1.143)/n;
  return {n,pitch,axis:(i:number)=>(i-(n-1)/2)*pitch};
}
function returnWall(k:Kit,f:Face,w:number,doors:boolean) {
  const {box,tile,glass,fin,iron,steel,light}=k;
  const {n,pitch,axis}=returnBays(w);
  for(let i=0;i<n;i++) {
    const a=axis(i);
    if (doors && i===1) {
      box(iron,a,1.503,.089,2.079,2.931,.202,f);
      for(const s of signs) {
        const u=a+s*.453;
        box(steel,u,1.443,.208,.884,2.723,.077,f);
        box(iron,u,1.084,.27,.442,.816,.052,f);
        sheet(fin,f,.721,1.429,u-.187,u+.187,.312);
        box(iron,a+s*.094,1.601,.306,.051,.431,.164,f);
      }
      box(tile,a,3.217,.356,2.757,.237,.811,f);
      box(light,a,3.081,.56,1.348,.048,.081,f);
      continue;
    }
    box(tile,a,2.046,.03,pitch-.031,3.46,.084,f);
    const lo=(i%3===1?1.513:2.259);
    box(iron,a,(lo+3.166)/2,.089,pitch-.29,3.351-lo,.086,f);
    sheet(i%2?glass:fin,f,lo,3.166,a-pitch/2+.212,a+pitch/2-.212,.154);
    box(steel,a,lo-.062,.159,pitch-.229,.092,.167,f);
    if(i%2)box(iron,a,(lo+3.166)/2,.18,.052,3.171-lo,.063,f);
  }
}

function entrance(k:Kit,f:Face,span:number,wc:boolean,font:Font) {
  const {box,iron,steel,light,coping,glass,wood,green,basalt}=k;
  const u=wc?-2.047:2.875;
  const a=wc?5.464:6.137;
  box(iron,u,1.786,.089,a,3.544,.184,f);
  box(steel,u,.056,.272,a+.024,.092,.744,f);
  for(const s of signs) {
    const v=u+s*a/2;
    box(coping,v,1.839,.201,.471,3.702,.457,f);
    box(iron,v,1.891,.437,.163,3.517,.051,f);
    for(let j=0;j<2;j++) {
      const p=(a/2-.219)/2,b=u+s*(j+.5)*p;
      sheet(glass,f,.139,2.941,b-p/2+.023,b+p/2-.023,.197);
      box(steel,b+p/2*s,1.592,.234,.063,2.919,.101,f);
      box(coping,b,1.06,.223,p-.117,.089,.041,f);
    }
    box(steel,u+s*.165,1.456,.291,.061,.875,.078,f);
    for(const h of [1.071,1.822])box(steel,u+s*.165,h,.257,.071,.053,.171,f);
    box(light,u+s*1.23,3.07,.793,2.186,.073,.099,f);
  }
  box(iron,u,1.536,.235,.097,3.038,.105,f);
  box(iron,u,3.306,.568,a+.783,.416,1.297,f);
  box(coping,u,3.532,.626,a+.817,.101,1.236,f);
  box(steel,u,3.061,.581,a+.646,.079,1.204,f);
  if(wc) {
    box(green,u,3.311,1.229,4.871,.521,.071,f);
    printSign(k.g,f,font,'公共厕所',[u,3.316,1.287],2.395,.364,coping.material);
    box(green,u+a/2+1.118,2.08,.159,1.257,.988,.241,f);
    printSign(k.g,f,font,'WC',[u+a/2+1.118,2.098,.29],.957,.564,light.material);
  }
  const start=wc?u+a/2+1.993:-span/2+.536, end=wc?span/2-.364:u-a/2-.528;
  const n=Math.ceil((end-start)/.19);
  for(let j=0;j<n;j++)box(wood,start+(end-start)*(j+.5)/n,1.953,.141,.078,3.534,.227,f);
  box(basalt,(start+end)/2,.17,.124,end-start+.169,.243,.264,f);
  if(!wc) {
    box(steel,u+a/2+1.762,1.981,.141,2.569,2.158,.227,f);
    sheet(glass,f,1.039,2.876,u+a/2+.619,u+a/2+2.916,.273);
    box(iron,u+a/2+1.77,1.961,.288,.079,1.857,.137,f);
    box(steel,u+a/2+1.764,.911,.31,2.614,.093,.632,f);
  }
}

function block(k:Kit,b:Block,font:Font) {
  const {tile,roof,basalt,steel,fin,iron,coping,box,foundation}=k;
  const {x,z,w,d,h,angle,role}=b;
  const at=localFace(x,z,angle);
  const wc=role==='wc';
  foundation(basalt,0,.497,0,w+.071,d+.073,at);
  box(tile,0,(h+.459)/2,0,w,h-.459,d,at);
  box(roof,0,h+.023,0,w-.092,.146,d-.114,at);
  for(let i=0;i<4;i++) {
    const a=angle+i*Math.PI/2;
    const half=(i%2?w:d)/2;
    const span=i%2?d:w;
    const f=localFace(x-half*Math.sin(a),z+half*Math.cos(a),a);
    const main=i===3&&(role==='front'||wc);
    box(iron,0,h-.26,.077,span+.012,.149,.163,f);
    box(coping,0,h+.047,.016,span+.164,.436,.174,f);
    box(steel,0,h+.251,.047,span+.248,.092,.223,f);
    if(!wc)ribbon(k,f,span,h,i%2===1);
    if(main)entrance(k,f,span,wc,font);
    else returnWall(k,f,span,i===(role==='south'?2:0));
    if(i%2)for(const u of signs) {
      const v=u*(span/2-.211);
      steel.strut(f(v,.091,.113),f(v,h-.261,.113),.11,6);
      for(const y of [.817,3.637,h-1.017])box(iron,v,y,.093,.196,.133,.208,f);
    }
  }
  const unit=role==='north'?1.16:2.32;
  box(basalt,-.442,h+.194,unit,5.76,.241,2.975,at);
  for(const u of [-2.27,-.513,1.244]) {
    box(steel,u,h+.711,unit,1.598,.849,1.785,at);
    for(const s of signs)box(fin,u,h+.746,unit+s*.893,1.323,.536,.041,at);
    const [v,,q]=at(u,0,unit);
    k.post(iron,v,q,h+1.127,h+1.247,.594,.594,10);
    for(let j=-3;j<=3;j++)box(steel,u+j*.16,h+1.254,unit,.031,.026,2*Math.sqrt(.573**2-(j*.16)**2),at);
  }
  for(let i=0;i<5;i++)box(basalt,(i-2)*w/5,h+.102,0,.039,.021,d-.169,at);
}

// The water point is a separate mapped fixture. Keep the approach level.
// https://www.openstreetmap.org/node/13854715635
export function drinkingPoint(k:Pick<Kit,'box'|'post'|'steel'|'iron'|'basalt'>,
  {x,z,w,d,h}:typeof waterPedestal) {
  const {box,steel,iron,basalt}=k;
  box(basalt,x,.084,z,w+.19,.276,d+.251);
  box(steel,x,.498,z,w-.06,.738,d-.069);
  box(iron,x+w/2-.024,.542,z,.071,.497,d-.266);
  for(let j=0;j<7;j++)box(steel,x+w/2+.021,.397+j*.049,z,.048,.019,d-.343);
  for(const s of signs) {
    const v=z+s*.268;
    k.post(iron,x,v,.846,.894,.227,.227,12);
    k.post(steel,x-.158,v,.819,h,.038,.038,8);
    steel.chain([[x-.158,h,v],[x-.156,h+.102,v],[x-.094,h+.158,v],[x+.047,h+.158,v],
      [x+.114,h+.113,v],[x+.114,h+.063,v]],.059,6);
  }
}

export const dockServices:ShanghaiSite={
  key:annexKey,ways:[],requires:[museumWay,441878350],
  build(lots,material,font) {
    const k=finishes(yard('Jiangnan Dock West Services',dockOrigin,lots,material));
    const {build}=k.axes([0,0],[Math.cos(dockAngle),Math.sin(dockAngle)]);
    // The running lane is 3.94 m wide. End this slab at the edge of
    // the stone separator on its western side.
    k.foundation(k.paving,-123.824,-.014,53.421,47.682,46.56);
    for(const b of annexes)block(k,b,font);
    // Cantilever over the two court-side doors, leaving the route
    // between all four blocks open from the canopy to the river.
    for(const {x,z,w,d,angle,role} of annexes) {
      if (role!=='north'&&role!=='south') continue;
      const s=role==='south'?-1:1;
      const at=localFace(x,z,angle);
      const v=d/2*s;
      const u=returnBays(w).axis(1)*s;
      k.box(k.iron,u,3.484,v+s*1.165,w*.559,.247,2.38,at);
      k.box(k.coping,u,3.647,v+s*1.197,w*.588,.149,2.468,at);
      for(const dx of [-3,-1,1,3]) {
        const a=u+dx;
        k.steel.strut(at(a,3.62,v+s*2.184),at(a,4.618,v),.059,6);
        k.box(k.wood,a,3.331,v+s*1.178,1.951,.079,2.287,at);
        k.box(k.light,a,3.275,v+s*1.767,1.176,.053,.088,at);
      }
    }
    for(let i=0;i<5;i++) {
      const x=-129.286+2.32*i;
      k.box(k.basalt,x,-.016,52.642,.043,.026,39.82);
    }
    for(const x of [-128.776,-120.133])for(let i=0;i<9;i++) {
      const z=33.621+i*4.262;
      k.box(k.steel,x,.004,z,.207,.027,1.364);
      for(let j=0;j<8;j++)k.box(k.iron,x,.015,z+(j-3.5)*.138,.166,.013,.063);
    }
    drinkingPoint(k,waterPedestal);
    return build();
  },
};
