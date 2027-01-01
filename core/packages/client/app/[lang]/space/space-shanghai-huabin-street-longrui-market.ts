import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { front, length, localFace, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-huangpu-street-kit';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenueKit, type AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import { ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import {
  marketBeds, marketEast, marketFront, marketKey, marketLevel, marketSteps, marketTop,
  marketTower, marketTowerTop, marketUnits, marketWing,
} from './space-shanghai-huabin-street-longrui-market-plan';
import { arcadeWay } from './space-shanghai-huabin-street-longrui-north-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function awning(f:Face,m:Members,frame:Members,x:number,w:number,depth=.937) {
  const left=x-w/2,right=x+w/2;
  const top=3.735,bottom=3.282;
  m.quad(f(left,top,.137),f(left,bottom,depth),f(right,bottom,depth),f(right,top,.137));
  sheet(m,f,bottom-.195,bottom+.005,left,right,depth);
  for(const u of [left,right]){
    frame.strut(f(u,top,.131),f(u,bottom,depth),.039);
    frame.strut(f(u,bottom-.165,.123),f(u,bottom,depth),.037);
  }
}
function marketEnd(k:AvenueKit,font:Font) {
  const {frame,clay,coping,dark,stone,glass,g}=k;
  const gold=k.batch(k.finish('Gold canopy',0xb9a274,.348,.571,.219));
  const tower=k.local(marketTower);
  k.slab(clay,tower,marketTop,marketTowerTop-.219);
  k.slab(dark,tower,marketTowerTop-.219,marketTowerTop);
  sides(tower,(a,b,i,w)=>{
    const f=front(a,b);
    if(w>2.287) {
      const width=w-.937;
      k.window(f,0,7.016,9.127,width,.053,Math.max(2,Math.round(width/1.132)),i,dark);
      box(coping,f,0,9.357,.071,w+.099,.293,.346);
      for(const s of [-1,1])box(clay,f,s*(w/2-.171),8.283,.089,.327,3.297,.239);
    }
    if(i>1)return;
    box(clay,f,0,3.502,.041,w-.025,6.415,.138);
    const step=marketLevel;
    if(i===1)k.entrance(f,0,step+.052,3.37,2.958,.166,1,dark);
    else {
      sheet(dark,f,.844,3.311,-1.682,1.682,.159);
      sheet(glass,f,.936,3.238,-1.62,1.62,.178,i,0,i+3,1);
      for(const x of [-.527,.527])box(frame,f,x,2.118,.213,.057,2.291,.077);
    }
    for(const s of [-1,1])box(clay,f,s*(w/2-.226),2.676,.187,.393,4.585,.376);
    for(const y of [3.753,4.392])sheet(stone,f,y,y+.049,-w/2,w/2,.121);
    box(gold,f,0,5.61,.589,w+.194,1.247,1.355);
    box(dark,f,0,6.257,.586,w+.199,.071,1.397);
    if(i===1)paintedLetters(g,font,f,'铭言生鲜',0,5.612,1.292,.603,k.enamel);
  });
  // The side return spans the wider shop behind the faceted end.
  const f=front(tower[2],tower[1]);
  const width=marketUnits[0]-148.152;
  const x=-(length(tower[2],tower[1])+width)/2;
  box(gold,f,x,5.61,.589,width-.071,1.247,1.355);
  box(dark,f,x,6.257,.586,width-.065,.071,1.397);
}

function shopRow(k:AvenueKit,font:Font) {
  const {g,batch,finish,dark,frame,enamel,shop}=k;
  const ivory=batch(finish('White plaster',0xe8e4d9,.034,.811,.038));
  const jade=batch(finish('Green canvas',0x285143,.039,.706,.173));
  const coffee=batch(finish('Brown canvas',0x593d34,.041,.741,.097));
  const walnut=batch(finish('Dark joinery',0x473233,.062,.588,.132));
  const lemon=batch(finish('Cafe render',0xbec458,.032,.764,.031));
  const gilt=batch(finish('Gilded letters',0xc1a766,.29,.425,.63));
  const violet=batch(finish('Salon lettering',0x685983,.086,.468,.406));
  const lamp=batch(finish('Red paper lanterns',0xc44232,.041,.567,.527));
  const signs=[jade,ivory,k.coping,walnut],paint=[k.clay,ivory,coffee,lemon];
  for(let i=0;i<marketUnits.length-1;i++){
    const a=marketUnits[i],b=marketUnits[i+1],w=b-a;
    const centre=ruiPoint((a+b)/2,marketFront);
    const f=localFace(...k.local([centre])[0],longruiBearing+Math.PI);
    const n=[2,3,3,2][i],pitch=w/n;
    sheet(paint[i],f,marketLevel,marketTop,-w/2,w/2,.027);
    box(signs[i],f,0,5.602,.171,w-.028,1.598,.358);
    box(dark,f,0,6.452,.131,w-.017,.077,.397);
    if(i===0) {
      paintedLetters(g,font,f,'御邸地产',.311,5.942,.377,.422,enamel);
      printSign(g,f,font,'NOBLE HOUSE',[.309,5.319,.377],2.28,.197,enamel.material);
      sheet(enamel,f,5.542,5.571,-.826,1.447,.38);
    } else if(i===1) {
      paintedLetters(g,font,f,'一里',.587,5.771,.374,.358,gilt);
      for(const u of [-2.782,2.782])sheet(frame,f,4.841,6.364,u-.016,u+.016,.366);
    } else if(i===2) {
      paintedLetters(g,font,f,'茗艺护肤造型',-.943,5.606,.374,.486,violet);
      printSign(g,f,font,'SPA',[2.117,5.613,.377],1.598,.403,violet.material,.161);
    } else paintedLetters(g,font,f,'晴天咖啡',.466,5.638,.374,.533,enamel);
    for(let j=0;j<n;j++) {
      const u=(j+.5)*pitch-w/2,clear=pitch-.391,idx=i*4+j;
      const entry=j===(i===3?1:Math.floor(n/2));
      if(entry)k.entrance(f,u,marketLevel+.034,3.17,Math.min(pitch-.483,2.192),.086,idx,walnut);
      else {
        sheet(walnut,f,.548,3.207,u-clear/2,u+clear/2,.069);
        sheet(shop,f,.679,3.098,u-clear/2+.115,u+clear/2-.115,.097,idx,0,idx+2,1);
        box(walnut,f,u,1.921,.133,.066,2.59,.092);
        box(walnut,f,u,.561,.131,clear,.178,.178);
      }
      const top=clear*.318;
      sheet(walnut,f,3.568,4.532,u-top,u+top,.071);
      sheet(shop,f,3.667,4.433,u-top+.078,u+top-.078,.101,idx,0,idx+1,.452);
      if(i===0)for(let d=-2;d<=2;d++){
        const x=u+d*.333;
        const y=2.938+.026*d*d;
        sheet(lamp,f,y-.16,y,x-.079,x+.079,.617);
        frame.strut(f(x,y,.619),f(x,3.37,.619),.012);
      }
      if(i===2&&entry)for(const s of [-1,1]){
        const x=u+s*1.079;
        lamp.strut(f(x,2.408,.434),f(x,2.881,.434),.261,8);
        gilt.strut(f(x,2.382,.434),f(x,2.438,.434),.199,7);
        gilt.strut(f(x,2.863,.434),f(x,3.357,.434),.037);
      }
    }
    if(i===3) {
      awning(f,coffee,dark,-1.854,3.296);
      awning(f,coffee,dark,1.852,2.116);
    } else if(i===1) {
      awning(f,coffee,dark,-1.891,6.846);
      awning(f,coffee,dark,3.671,3.633);
    } else awning(f,i===0?jade:coffee,dark,0,w-.383);
  }
  const first=marketUnits[0],w=marketEast-first;
  const f=localFace(...k.local([ruiPoint((marketEast+first)/2,marketFront)])[0],longruiBearing+Math.PI);
  for(const y of [6.534,7.016])box(dark,f,0,y,.041,w,.063,.074);
  const n=Math.round(w/.209);
  for(let i=0;i<n;i++) {
    const u=((i+.5)/n-.5)*w;
    sheet(dark,f,6.495,7.042,u-.035,u+.035,.086);
  }
}

export const huabinLongruiMarket:ShanghaiSite={
  key:marketKey,ways:[],requires:[arcadeWay],
  build(lots,material,font) {
    const k=avenueKit('Longrui Road market and cafe',ruiPoint(162,18),lots,material);
    const p=new Plot(material,font,0,0,'Market planter beds'),plants=new Plants(p);
    const wall=k.batch(k.finish('Pale market render',0xd8d6ce,.037,.78,.027));
    const plan=k.local(marketWing);
    k.slab(wall,plan,-.214,marketTop);
    for(const {points,top} of marketSteps)k.slab(k.coping,k.local(points),-.084,top);
    marketEnd(k,font);
    shopRow(k,font);
    sides(plan,(a,b,i,w)=>{
      if(i<2)return;
      const f=front(a,b),n=Math.round(w/4.167);
      box(k.stone,f,0,.267,.049,w-.014,.394,.146);
      box(k.coping,f,0,marketTop-.174,.059,w+.116,.226,.26);
      for(let j=0;j<n;j++) {
        const u=w*((j+.5)/n-.5);
        if(i===3&&j===2)k.entrance(f,u,.115,3.072,1.868,.061,j);
        else if(i!==2)k.window(f,u,1.288,3.168,1.461,.056,2,j,k.dark);
        if(i===2||j%3===1){
          box(k.coping,f,u,3.69,.314,.936,.679,.599);
          for(let l=0;l<5;l++)sheet(k.dark,f,3.449+.098*l,3.497+.098*l,u-.387,u+.387,.624);
        }
      }
    });
    for(const b of marketBeds) {
      k.slab(k.coping,k.local(b.points),.101,.748);
      const [[x,z]]=k.local([ruiPoint(b.u,9.568)]);
      plants.tuft(leaf.privet,x,.713,z,1.793,.563,6,.311);
    }
    plants.flush();
    return k.flush().add(...p.finish().children);
  },
};
