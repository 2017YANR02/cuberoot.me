import type { Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { facade, type Facade } from './space-xuhui-elements';
import { mix, plaza, right } from './space-xuhui-survey';
import { crown, lobby } from './space-xuhui-lumina-entries';

// Henderson's 280 m, 61 physical storeys and 10 m lobby replace the OSM
// height inferred from marketed floor numbers. The two opposite corners of
// 863990736 fix the centre and the long northern edge fixes the orientation.
export const officeCentre:Point=[-248.078,339.047];
export const officeYaw=Math.atan2(-21.145,52.378);
const storey=(i:number)=>10+i*4.445+(i>=35?1.17:0);
const parapet=275.86;
const plant=new Set([3,14,25,36,47]);

// Interpolate the published 2,600 to 3,400 m² floor plates, including
// the cut corners. Use a common generator for glass, fins and corner lights
// so the profile remains continuous through the wider sky lobby.
const radius=(h:number)=>24.875+4.535*(1-((h-119)/157)**2);
const half=(h:number)=>radius(h)*.837-.14;
const blade=(h:number)=>.247+Math.min(1,Math.max(0,(h-storey(54))/10))*1.267;
const at=(f:Facade,u:number,h:number,d=0,dx=0)=>f.at(u*half(h)+dx,h+plaza,radius(h)+d);
const diagonal=(f:Facade,t:number,h:number,d=0)=>{
  const a=half(h)-.124,b=radius(h)-1.064;
  return f.at(mix(a,b,t)+d,h+plaza,mix(b,a,t)+d);
};

function curtainWall(p:Plot,f:Facade,side:number){
  const strip=(k:string,a:number,b:number,y:number,h:number,d:number)=>{
    p.quad(k,at(f,a,y,d),at(f,b,y,d),at(f,b,h,d),at(f,a,h,d));
  };
  const chamfer=(k:string,a:number,b:number,y:number,h:number,d:number)=>{
    p.quad(k,diagonal(f,a,y,d),diagonal(f,b,y,d),diagonal(f,b,h,d),diagonal(f,a,h,d));
  };
  // Different tenants occupy groups of adjacent bays. The same neutral
  // glass is retained by day, with warm light concentrated on lit floors.
  for(let i=0;i<=59;i++){
    const low=storey(i),high=i===59?parapet:storey(i+1);
    const service=plant.has(i)||i===59;
    const glass=high-(service?.49:1.178);
    const ribbon=[15,18,24].includes(i);
    const bright=(Math.sin((i+.46)*.687+side*.81)+1)*.078+.21;
    const occupied=Array.from({length:12},()=>p.random()<bright);
    if(service){
      strip('interlock',-1,1,low,high,0);
      for(let j=1;j<11;j++){
        const y=mix(low,high,j/11);
        strip('steel',-1,1,y,y+.045,.05);
      }
    }else{
      for(let j=0;j<24;j++){
        const warm=occupied[Math.floor(j/2)];
        const k=ribbon?'sky-lobby':warm?'lit-suite':(j+3*i+side)%8<3?'pane':'quiet-suite';
        strip(k,(j-12)/12,(j-11)/12,low,glass,0);
        if(warm&&!ribbon)strip('sky-lobby',(j-11.86)/12,(j-11.14)/12,glass-.244,glass-.086,.051);
      }
      strip('interlock',-1,1,glass,high,0);
      strip('steel',-1,1,low+.954,low+1.008,.041);
      strip(ribbon?'light':'silver',-1,1,glass-.044,glass+.079,.073);
      for(let j=0;j<3;j++)strip('steel',-1,1,glass+.237+j*.31,glass+.294+j*.31,.043);
    }
    strip('silver',-1,1,high-.143,high,.087);
    chamfer(service?'interlock':'quiet-suite',0,1,low,glass,0);
    chamfer('interlock',0,1,glass,high,0);
    chamfer('steel',0,1,low+.87,low+.95,.036);
    chamfer(service?'silver':'sky-lobby',0,1,high-.137,high,.052);
    for(let j=0;j<3;j++)chamfer('steel',0,1,glass+.19+j*.117,glass+.243+j*.117,.031);
  }
  // Slender vertical joints continue down to the doubled lobby glazing.
  chamfer('quiet-suite',0,1,0,10,0);
  for(const y of [1.07,3.47,6.41,9.79])chamfer('silver',0,1,y,y+.12,.044);
  for(let i=1;i<=4;i++){
    const t=i/5;
    for(let j=0;j<18;j++)chamfer('steel',t-.006,t+.006,parapet*j/18,parapet*(j+1)/18,.07);
  }
}

function profile(p:Plot,f:Facade){
  // A three-sided aluminium extrusion. The return on a corner wing
  // reaches behind the chamfer and the paired lights wrap its outer lip.
  for(let i=-12;i<=12;i++){
    const u=i/12;
    const wing=Math.abs(i)===12;
    const minor=i%2!==0;
    const w=wing?.469:minor?.034:.088;
    const back=wing?-1.482:-.029;
    const path=wing?[0,5,10]:[10];
    for(let j=3;j<55;j+=3)path.push(storey(j));
    path.push(storey(55),storey(56),storey(57),storey(59),parapet);
    if(!minor)path.push(wing?278.5:277.4);
    const depth=(h:number)=>minor?.079:wing?1.067+h*.0021:blade(h);
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j];
      const cross=(k:string,x0:number,x1:number,returnSide?:'left'|'right')=>{
        const pt=(x:number,h:number,inner:boolean)=>at(f,u,h,inner?back:depth(h),x);
        p.quad(k,pt(x0,a,returnSide==='left'),pt(x1,a,returnSide==='right'),
          pt(x1,b,returnSide==='right'),pt(x0,b,returnSide==='left'));
      };
      const head=a>=storey(54);
      cross(wing||head?'light':minor?'steel':'panel',-w,w);
      if(minor)continue;
      cross('panel',-w,-w,'left');
      cross('panel',w,w,'right');
      if(j===path.length-1){
        p.quad('silver',at(f,u,b,depth(b),-w),at(f,u,b,depth(b),w),at(f,u,b,back,w),at(f,u,b,back,-w));
      }
    }
  }
  // The topmost floors have a second set of broad vertical vanes.
  for(let i=-5;i<=5;i++){
    const u=i/6;
    for(const s of [-1,1]){
      const a=storey(54),b=storey(56),c=277.36;
      const pt=(h:number,w:number,d:number)=>at(f,u,h,d,s*w);
      for(const [h,k] of [[a,storey(55)],[storey(55),b],[b,storey(57)],[storey(57),storey(59)],[storey(59),c]]){
        const d=blade(h),e=blade(k);
        const A=pt(h,.088,d),B=pt(h,.387,d-.231),C=pt(k,.387,e-.231),D=pt(k,.088,e);
        if(s>0)p.quad('crown-light',A,B,C,D);
        else p.quad('crown-light',B,A,D,C);
      }
    }
  }
  for(let i=0;i<9;i++){
    const h=273.244+i*.312;
    p.quad('silver',at(f,-1,h,.118),at(f,1,h,.118),at(f,1,h+.109,.118),at(f,-1,h+.109,.118));
  }
}

export function luminaTower(p:Plot){
  p.surface('quiet-suite','glazing',0x224e6c,.417,.239,.431);
  p.surface('lit-suite','glazing',0x736f61,.381,.226,.789);
  p.surface('sky-lobby','glazing',0x979078,.369,.204,1.947);
  p.paint('crown-light',0xe9d9c3,.523,.384,1.763);
  p.paint('interlock',0x263b4a,.458,.307,.029);
  for(let side=0;side<4;side++){
    const f=facade(p,...officeCentre,officeYaw-side*right);
    curtainWall(p,f,side);
    profile(p,f);
    lobby(p,f,side,half(0),radius(0),half(10),radius(10));
  }
  crown(p,officeCentre,officeYaw,parapet,half(parapet),radius(parapet));
}
