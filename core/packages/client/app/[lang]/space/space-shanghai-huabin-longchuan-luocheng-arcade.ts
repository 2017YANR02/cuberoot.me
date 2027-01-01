import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { regentGlass } from './space-shanghai-glass';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  arcadeApron, arcadeEnd, arcadeFront, arcadeKey, arcadeLength, arcadeOrigin, arcadeShell,
  arcadeStart, arcadeSteps,
} from './space-shanghai-huabin-longchuan-luocheng-arcade-plan';
import { luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { luochengPortico } from './space-shanghai-huabin-longchuan-luocheng-portico';
import { surfaces } from './space-shanghai-huabin-longchuan-rows';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const local=([x,z]:Point):Point=>[x-arcadeOrigin[0],z-arcadeOrigin[1]];
export function finishes(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const enamel=(name:string,c:number,e:number)=>new Members(m.g,m.finish(name,c,.163,.628,e));
  const canopy=enamel('Dove grey band',0x72818f,.019);
  const blue=enamel('Enamel sign',0x21458b,.192);
  const orange=enamel('Orange sign',0xd95b23,.179);
  const white=enamel('Fascia lighting',0xf6eedb,.672);
  const warm=enamel('Warm displays',0xddc5a2,.372);
  const floor=enamel('Stone thresholds',0xa7a39c,.022);
  const glass=new Members(m.g,regentGlass(m.finish('Retail glazing',0x879ca4,.184,.295,.021)));
  m.batches.push(canopy,blue,orange,white,warm,floor,glass);
  return {...m,canopy,blue,orange,white,warm,floor,glass};
}
type Trim=ReturnType<typeof finishes>;

function visor(m:Trim,f:Face,font:Font){
  const corner=(end:number,d:number,r:number):Plan=>Array.from({length:9},(_,i)=>{
    const angle=i*Math.PI/16;
    return planPoint(f,end*(arcadeLength*.5+d-r+r*Math.sin(angle)),d-r+r*Math.cos(angle));
  });
  const ring=(d:number,r:number)=>{
    const side=arcadeLength*.5+d;
    return [planPoint(f,-side,-1.541),...corner(-1,d,r).reverse(),
      ...corner(1,d,r),planPoint(f,side,-1.541)];
  };
  m.g.extrude({points:ring(.916,1.111)},2.936,.921,m.canopy.material);
  m.g.extrude({points:ring(.962,1.154)},3.848,.081,m.grey.material);
  m.g.extrude({points:ring(.961,1.162)},2.847,.097,m.dark.material);
  for(let j=0;j<18;j++){
    const x=-arcadeLength/2+2.099+j*3.118;
    box(f,m.canopy,x,2.739,.385,.143,.222,.779);
  }
  const name=(text:string,x:number,y:number,d:number,h:number,ink:Members)=>
    paintedLetters(m.g,font,f,text,x,y,d,h,ink);
  // The names and the break in the grey fascia follow the February
  // 2020 sequence. Do not reproduce phone numbers or advertising.
  const x=(u:number)=>u-(arcadeStart+arcadeEnd)/2;
  box(f,m.orange,x(103.631),3.381,.941,6.398,.842,.105);
  box(f,m.chalk,x(113.346),3.381,.951,12.999,.859,.098);
  box(f,m.orange,x(121.821),3.381,.947,3.923,.851,.094);
  name('来伊份',x(102.465),3.383,1.036,.53,m.white);
  printSign(m.g,f,font,'LYFEN',[x(105.071),3.397,1.032],2.14,.387,m.white.material);
  name('联华',x(111.476),3.507,1.051,.532,m.blue);
  printSign(m.g,f,font,'LIANHUA',[x(111.514),3.146,1.042],1.314,.171,m.blue.material);
  box(f,m.blue,x(117.1),3.392,1.021,.832,.761,.045);
  box(f,m.chalk,x(116.946),3.443,1.057,.109,.543,.073);
  box(f,m.chalk,x(117.034),3.213,1.064,.281,.114,.074);
  for(const j of [-1,1])box(f,m.ochre,x(117.265+j*.072),3.411,1.077,.079,.557,.077);
  box(f,m.ochre,x(117.271),3.418,1.109,.21,.082,.037);
  box(f,m.chalk,x(121.36),3.398,1.005,1.422,.653,.071);
  name('百联',x(121.36),3.412,1.058,.369,m.blue);
  box(f,m.white,x(111.92),2.806,.782,22.429,.058,.096);
}

function display(m:Trim,f:Face,x:number,w:number,base:number,slot:number){
  const stocks=[m.red,m.chalk,m.ochre,m.orange,m.blue,m.ridge,m.dark,m.peach];
  for(let k=0;k<4;k++){
    const y=base+.344+k*.393;
    const types=slot*13+k*7,items=6+(types%4),step=(w-.435)/items;
    box(f,m.grey,x,y,-.469,w-.293,.062,.411);
    for(let j=0;j<items;j++){
      const n=types*7+j*5,tag=stocks[(types+j*3)%stocks.length];
      if((n+j*2+k)%17===3)continue;
      const u=x+(j+.5-items/2)*step,l=step*(.341+.029*(n%5));
      const z=-.327-.024*(n%4),h=y+.168+.034*(n%6);
      const item=stocks[n%stocks.length];
      sheet(item,f,y+.031,h,u-l,u+l,z);
      for(const s of [-1,1]){
        const r=u+s*l,a=s<0?z-.145:z,b=s<0?z:z-.145;
        item.quad(f(r,y+.031,a),f(r,y+.031,b),f(r,h,b),f(r,h,a));
      }
      item.quad(f(u-l,h,z),f(u+l,h,z),f(u+l,h,z-.145),f(u-l,h,z-.145));
      if(n%3)sheet(tag,f,h-.084,h-.052,u-l,u+l,z+.006);
      if(n%4===1)sheet(m.chalk,f,y-.016,y+.021,u-l*.81,u+l*.81,-.257);
    }
  }
}
export function bay(m:Trim,f:Face,x:number,w:number,base:number,kind:'shutter'|'window'|'door'|'louvre',i:number){
  const r=w*.5-.083,h=2.797;
  box(f,m.enamel,x-w*.5+.068,1.363,-.371,.137,3.076,.939);
  if(kind==='shutter'){
    sheet(m.grey,f,.041,h,x-r,x+r,.01);
    for(let j=0;j<19;j++)sheet(m.coal,f,.078+j*.141,.097+j*.141,x-r,x+r,.039);
    return;
  }
  const top=kind==='louvre'?2.135:h;
  sheet(i%4===0?m.warm:m.windows[2],f,base,h,x-r,x+r,-.747);
  box(f,m.coal,x,h-.019,-.316,2*r,.044,.818);
  sheet(m.glass,f,base,top,x-r,x+r,.016,0,0,2,1);
  box(f,m.coal,x,top-.357,.043,2*r,.063,.069);
  box(f,m.grey,x,base+.035,-.264,2*r,.066,.728);
  if(kind==='louvre'){
    sheet(m.coal,f,top,h,x-r,x+r,.056);
    for(let k=0;k<9;k++)sheet(m.grey,f,top+k*.073,top+k*.073+.035,x-r,x+r,.078);
    box(f,m.dark,x,(top+h)*.5,.07,.063,h-top,.093);
  }
  if(kind==='door'){
    sheet(m.windows[2],f,base+.031,top-.244,x-r*.781,x+r*.781,-.683);
    box(f,m.grey,x,(top+base)/2,.051,.049,top-base,.092);
    for(const s of [-1,1])box(f,m.chalk,x+s*.108,base+1.061,.157,.045,.759,.143);
    box(f,m.white,x,top-.113,-.171,w-.311,.053,.115);
    return;
  }
  display(m,f,x,w,base,i);
  for(const side of [-1,1])box(f,m.white,x+side*w*.239,top-.092,-.402,w*.372,.055,.119);
  sheet(i<5?m.orange:m.grey,f,base+.743,base+.827,x-r,x+r,.084);
  box(f,m.grey,x,base+.096,.028,2*r,.178,.115);
  box(f,m.enamel,x,base+.175,.033,2*r,.072,.161);
}
export const luochengArcade:ShanghaiSite={
  key:arcadeKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Luocheng shopfronts',arcadeOrigin,lots,material),m=finishes(site);
    const f=front(local(luochengPoint(arcadeEnd,arcadeFront)),local(luochengPoint(arcadeStart,arcadeFront)));
    const shell=arcadeShell.map(local);
    arcadeApron.build(m.floor,arcadeOrigin);
    for(const {top,points}of arcadeSteps)botanySlab(site.g,points.map(local),top,m.floor.material);
    botanySlab(site.g,[shell[0],shell[5],shell[6],shell[7]],3.792,m.dark.material);
    const r=arcadeLength/2;
    for(const side of [-1,1]){
      const ring:Plan=[planPoint(f,side*(r-1.012),-.988),planPoint(f,side*(r-1.012),0),
        ...(side===-1?shell.slice(0,3).reverse():shell.slice(3,6)),planPoint(f,side*r,-.988)];
      botanySlab(site.g,ring,2.914,m.enamel.material);
    }
    const spans=[arcadeStart+1.011,100.39,106.796,114.481,121.512,130.461,arcadeEnd-1.011];
    let index=0;
    for(let i=0;i<spans.length-1;i++){
      const a=spans[i],w=spans[i+1]-a,n=Math.round(w/2.721),step=w/n;
      for(let j=0;j<n;j++){
        const x=a+step*(j+.5)-(arcadeStart+arcadeEnd)*.5;
        const kind=i===5||i===0?'shutter':j===1&&i!==4?'door':i===4?'louvre':'window';
        bay(m,f,x,step,i>0&&i<4?.411:.034,kind,index++);
      }
    }
    visor(m,f,font);
    luochengPortico(m,font,bay);
    for(const b of m.batches)b.flush();
    return site.group();
  },
};
