import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-huangpu-street-kit';
import { avenueKit, type AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import { ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { storeBeds, storefronts, storeKey, storeSteps } from './space-shanghai-huabin-street-longrui-east-plan';
import { marketLevel } from './space-shanghai-huabin-street-longrui-market-plan';
import { cornerWay } from './space-shanghai-huabin-street-longrui-north-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type Front={f:Face;w:number;top:number};
function finScreen({f,w,top}:Front,trim:Members,panel:Members) {
  box(trim,f,0,top-.489,.079,w-.021,.983,.229);
  const n=Math.ceil(w/.17);
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*w;
    sheet(panel,f,top-.906,top-.044,x-.04,x+.038,.217);
  }
  box(trim,f,0,top+.045,.088,w+.121,.104,.332);
}

// In 2020 the two white returns carried leasing panels and translucent
// window film. The terrace above had a second line of open screening.
function returnShops(k:AvenueKit,frontage:Front,font:Font,west:boolean,wood:Members,ivory:Members) {
  const {f,w,top}=frontage;
  const {g,dark,glass,shop,enamel}=k;
  const h=west?marketLevel:.11;
  const bays=5,pitch=w/bays;
  finScreen(frontage,wood,dark);
  box(ivory,f,0,top-.451,.314,2.544,1.243,.184);
  const recessed:Face=(u,y,d=0)=>f(u,y,d-2.18);
  box(wood,recessed,0,top+.671,-1.1,w-.671,1.419,2.411);
  for(let j=0;j<bays;j++){
    const x=pitch*((j+.5)-bays/2),span=pitch-.264;
    box(ivory,recessed,x,top+.757,.186,pitch*.572,1.318,.156);
    if(j<bays-1)sheet(glass,recessed,top+.118,top+.837,x+pitch*.332,x+pitch*.671,.158,j,0,j+1,.4);
    const display=west?j===4:j===0;
    const left=x-span/2,right=x+span/2;
    const high=display?3.265:4.54;
    box(wood,f,x,(high+h)/2,.057,span,high-h,.165);
    if(display) {
      sheet(glass,f,h+.163,high-.146,left+.106,right-.106,.163,j,0,j+3,1);
      for(const s of [-1,1])box(wood,f,x+s*span/6,(h+high)/2,.193,.071,high-h,.075);
      continue;
    }
    if(j===2)k.entrance(f,x,h+.026,2.938,span-.294,.176,3*j,dark);
    else {
      const hw=span/2-.073;
      sheet(shop,f,h+.145,2.898,x-hw,x+hw,.168,j*2,0,j*2+2,1);
      for(const s of [-1,1])box(dark,f,x+s*span/6,(h+2.897)/2,.198,.049,2.9-h,.064);
    }
    sheet(glass,f,3.883,4.431,left+.092,right-.092,.154,j,0,j+1,.419);
    if(j===1||j===3) {
      paintedLetters(g,font,f,'招商',x,3.548,.176,.182,enamel);
      paintedLetters(g,font,f,'进行时',x,3.233,.176,.135,enamel);
    } else if(j===2)paintedLetters(g,font,f,'龙腾',x,3.451,.159,.321,enamel);
    if(j>0&&j<bays-1) {
      box(wood,f,left-.121,(4.523+h)/2,.109,.239,4.523-h,.219);
      for(let i=0;i<5;i++){
        const y=h+.072+i*.736;
        dark.strut(f(left-.22,y,.239),f(left-.036,y+.705,.239),.032);
        dark.strut(f(left-.036,y,.244),f(left-.22,y+.705,.244),.032);
      }
    }
  }
}

function highBay(k:AvenueKit,face:Front,corner:boolean,wood:Members) {
  const {f,w,top}=face,{dark,clay,frame,shop,glass,coping}=k;
  const half=w/2,door=corner?.166:.232;
  finScreen(face,dark,wood);
  for(const s of [-1,1]){
    const x=s*w*.166,span=corner?w*.259:w*.248;
    box(wood,f,x,5.147,.043,span+.207,8.743,.192);
    if(corner) {
      sheet(shop,f,door,3.624,x-span/2,x+span/2,.147,s+1,0,s+3,1);
      box(dark,f,x,1.92,.192,.083,3.421,.083);
      sheet(glass,f,3.741,4.489,x-span/2,x+span/2,.172,0,0,2,.43);
    } else {
      k.entrance(f,x,door,3.177,span-.046,.149,s*2,wood);
      sheet(glass,f,3.733,4.492,x-span/2,x+span/2,.177,0,0,2,.49);
    }
    sheet(dark,f,5.327,8.112,x-span/2-.077,x+span/2+.077,.168);
    sheet(glass,f,5.431,8.013,x-span/2,x+span/2,.188,s*2,0,s*2+2,1);
    for(let i=0;i<7;++i){
      const x0=x+(i-3)*span/7;
      sheet(dark,f,4.55,5.234,x0-.031,x0+.031,.173);
      sheet(dark,f,8.237,9.481,x0-.031,x0+.031,.173);
    }
    const light=s*w*.379;
    box(dark,f,light,2.77,.246,.14,.946,.34);
    box(coping,f,light,2.77,.427,.107,.724,.093);
    if(corner)k.window(f,s*(half-.712),5.165,8.281,.657,.046,1,2);
  }
  box(clay,f,0,5.027,.094,.477,9.648,.416);
  box(coping,f,0,top-.211,.231,w+.216,.123,.476);
  for(const side of [-1,1])box(frame,f,side*w*.13,top-.473,.303,w*.212,.758,.149);
}

function riverShops(k:AvenueKit,face:Front) {
  const {f,w,top}=face;
  const {coping,frame,dark,shop,glass,stone}=k;
  finScreen(face,frame,coping);
  const pitch=w/8;
  for(let i=0;i<8;i++) {
    const x=pitch*(i-3.5),span=pitch-1.143,half=span/2;
    if(i===2||i===5)k.entrance(f,x,.141,2.985,span,.061,i*2,dark);
    else {
      sheet(dark,f,.11,3.168,x-half-.081,x+half+.081,.046);
      sheet(shop,f,.178,3.046,x-half,x+half,.068,i,0,i+2,1);
      box(dark,f,x,1.642,.135,.064,2.947,.077);
    }
    sheet(frame,f,3.177,4.021,x-half-.066,x+half+.066,.062);
    for(let n=0;n<6;n++)sheet(coping,f,3.21+n*.123,3.247+n*.123,x-half,x+half,.083);
    sheet(dark,f,4.025,4.923,x-half-.053,x+half+.053,.069);
    sheet(glass,f,4.117,4.808,x-half,x+half,.083,i,0,i+2,.445);
    box(stone,f,x,4.95,.142,span+.269,.133,.346);
    box(stone,f,x+pitch/2-.472,.444,.056,.877,.784,.167);
  }
  // Small rear housings and a louvred equipment screen on the flat roof.
  for(const x of [-4.82,4.85]) {
    box(coping,f,x,top+1.141,-6.11,4.19,2.321,3.978);
    box(frame,f,x,top+2.304,-6.11,4.428,.121,4.112);
    box(dark,f,x,top+1.11,-4.069,2.242,1.477,.263);
    for(let n=0;n<9;n++)box(frame,f,x,top+.47+n*.151,-3.897,2.361,.077,.146);
  }
}
export const huabinLongruiStorefronts:ShanghaiSite={
  key:storeKey,ways:[],requires:[cornerWay],
  build(lots,material,font){
    const k=avenueKit('Longrui Road river shopfronts',ruiPoint(212,48),lots,material);
    const p=new Plot(material,font,0,0,'Longrui corner shrubs'),plants=new Plants(p);
    const ivory=k.batch(k.finish('White plaster',0xdedcd6,.05,.797,.036));
    const wood=k.batch(k.finish('Brown fins',0x55484a,.12,.682,.09));
    for(const {name,top,front:main,ring} of storefronts) {
      const plan=k.local(ring);
      const corner=name==='corner',high=corner||name==='south',low=name==='lane';
      const frontWall=high||low?k.clay:ivory;
      k.slab(frontWall,plan,-.278,top);
      sides(plan,(a,b,i,w)=>{
        const f=front(a,b),face={f,w,top};
        if(i===main) {
          if(high)highBay(k,face,corner,wood);
          else if(low)riverShops(k,face);
          else returnShops(k,face,font,name==='north',wood,ivory);
          return;
        }
        // Party walls are exposed only above the lower neighbouring roofs.
        if((corner&&(i===1||i===3)) || (name==='south'&&i===0)) {
          k.window(f,0,7.721,9.436,2.349,.047,2,i);
          return;
        }
        if(name==='north'&&i===2 || name==='side'&&i===4 || low&&i===2)return;
        const end=name==='north'&&i===1 || name==='side'&&i===0 || low&&i===0;
        box(k.stone,f,0,.299,.021,w-.074,.482,.134);
        box(k.dark,f,0,top-.076,.073,w+.111,.138,.268);
        if(end){
          const width=Math.min(4.226,w-.658);
          box(wood,f,0,2.252,.036,width,3.798,.124);
          sheet(k.shop,f,.467,3.333,-width/2+.159,width/2-.159,.138,0,0,3,1);
          for(const s of [-1,1])box(k.dark,f,s*width/6,1.992,.173,.054,3.151,.082);
        } else if(w>4.94) {
          const n=Math.max(1,Math.round(w/4.06));
          for(let j=0;j<n;j++) {
            const u=w*((j+.5)/n-.5);
            if(j===1)k.entrance(f,u,.119,3.07,1.826,.074,j,k.dark);
            else k.window(f,u,1.554,3.598,1.262,.076,2,i*3+j);
            if(high)k.window(f,u,5.913,8.232,1.77,.072,2,i*2+j);
          }
        }
      });
    }
    for(const {points,top} of storeSteps)k.slab(k.coping,k.local(points),-.097,top);
    for(const {points,u} of storeBeds) {
      k.slab(k.stone,k.local(points),.049,.711);
      const [[x,z]]=k.local([ruiPoint(u,9.606)]);
      plants.tuft(leaf.privet,x,.659,z,1.773,.572,6,.318);
    }
    plants.flush();
    return k.flush().add(...p.finish().children);
  },
};
