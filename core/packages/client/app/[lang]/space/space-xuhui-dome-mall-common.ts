import type { Vec3 } from './space-state';
import type { Plan, Point } from './space-shanghai-block';
import { facade, type Facade } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { between, heading, mix } from './space-xuhui-survey';

export const walk=5.23;
export const arcade=9.731;
export const loop=(path:Plan)=>[...path,path[0]];

export function mallFinishes(p:Plot) {
  p.paint('champagne',0xceba97,.58,.366,.047);
  p.paint('smoked',0x354045,.28,.494,.061);
  p.paint('light-box',0xfbeacf,.08,.371,2.274);
  p.paint('sconce',0xffc880,.147,.33,5.647);
  p.surface('display','gate',0x354753,.351,.231,.173);
  p.paint('lattice',0xded4bd,.481,.444,.234);
  p.surface('pearl','aluminium',0xdad7cf,.443,.488,.012);
}

export function segment(p:Plot,a:Point,b:Point){
  const yaw=heading(a,b);
  const [x,z]=between(a,b,.5);
  const f=facade(p,x,z,yaw);
  const width=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const pt=(u:number,v=0)=>offset(x,z,yaw,u,v);
  return {...f,width,yaw,pt};
}

// Plane parallel to the street. A frame's positive depth faces the viewer.
export function panel(p:Plot,f:Facade,k:string,x0:number,x1:number,y0:number,y1:number,d=0){
  p.quad(k,f.at(x0,y0,d),f.at(x1,y0,d),f.at(x1,y1,d),f.at(x0,y1,d));
}

// Narrow folded channels cover the glass joints. Keep only the three
// sides exposed to pedestrians, omitting the back and the capped ends.
export function channel(p:Plot,f:Facade,k:string,x:number,y:number,d:number,w:number,h:number,t:number){
  const u=x-w/2,v=x+w/2,a=y-h/2,b=y+h/2,far=d+t/2,near=d-t/2;
  panel(p,f,k,u,v,a,b,far);
  if(h>w){
    p.quad(k,f.at(u,a,near),f.at(u,a,far),f.at(u,b,far),f.at(u,b,near));
    p.quad(k,f.at(v,a,far),f.at(v,a,near),f.at(v,b,near),f.at(v,b,far));
  }else{
    p.quad(k,f.at(u,a,near),f.at(v,a,near),f.at(v,a,far),f.at(u,a,far));
    p.quad(k,f.at(u,b,far),f.at(v,b,far),f.at(v,b,near),f.at(u,b,near));
  }
}

export function handrail(p:Plot,path:Plan,y:number,h=1.173) {
  for(let i=1;i<path.length;i++){
    const f=segment(p,path[i-1],path[i]),r=f.width*.5;
    panel(p,f,'rail',-r,r,y,y+h-.07);
    f.box('steel',0,y+.063,0,2*r,.118,.119);
    f.box('zinc',0,y+h,0,2*r+.046,.074,.102);
    f.box('honey',0,y+h-.046,0,2*r,.024,.041);
    const n=Math.ceil(f.width/1.783);
    for(let j=i>1?1:0;j<=n;j++)f.box('steel',mix(-r,r,j/n),y+h/2,0,.039,h,.083);
  }
}

function shopDoor(p:Plot,f:Facade,u:number,y:number,w:number) {
  channel(p,f,'champagne',u,y+3.039,.107,w,.077,.122);
  channel(p,f,'smoked',u,y+1.511,.097,.067,3.044,.091);
  for(const s of [-1,1]){
    const x=u+s*.097;
    f.pole('champagne',x,.229,y+.811,y+1.66,.046,6);
    for(const h of [.9,1.571])f.box('champagne',x,y+h,.177,.042,.041,.124);
    channel(p,f,'zinc',u+s*w*.25,y+.084,.084,w*.5-.111,.117,.071);
    channel(p,f,'zinc',u+s*w*.25,y+1.061,.074,w*.5-.252,.037,.028);
  }
}

function showcase(p:Plot,f:Facade,u:number,y:number,w:number){
  // A shallow display fixed between two panes of the street wall. Three
  // staggered shelf heights keep the doors and transoms unobstructed.
  const finishes=['pearl','brass','zinc','smoked','honey'];
  for(let i=0;i<3;i++){
    const h=y+.729+.476*i;
    channel(p,f,'brass',u,h,-.284,w*.927,.042,.432);
    panel(p,f,'sconce',u-w*.438,u+w*.438,h-.049,h-.018,-.099);
    for(let j=0;j<5;j++){
      const x=u+w*(j-2)*.161;
      const height=.116+.207*p.random();
      const k=finishes[Math.floor(p.random()*finishes.length)];
      panel(p,f,k,x-w*.051,x+w*.051,h+.024,h+height,-.214);
      panel(p,f,'champagne',x-w*.037,x+w*.037,h+.092,h+.119,-.197);
    }
  }
}

// Vary the depth and spacing of display recesses without adding interiors.
// Reflected glass and transparent shopfronts use the district materials.
export function shops(p:Plot,path:Plan,low:number,high:number,pitch=1.689){
  for(let i=1;i<path.length;i++){
    const f=segment(p,path[i-1],path[i]),r=f.width*.5;
    const n=Math.max(1,Math.round(f.width/pitch)),w=f.width/n;
    const h=high-low;
    const sill=Math.min(3.116,h*.775)+low;
    panel(p,f,'rail',-r,r,low,sill,.027);
    panel(p,f,'curtain',-r,r,sill,high,.027);
    channel(p,f,'smoked',0,high-.061,-.316,f.width,.128,.69);
    channel(p,f,'smoked',0,low+.061,-.321,f.width,.134,.684);
    for(const s of [-1,1])channel(p,f,'smoked',s*(r-.05),low+h/2,-.311,.093,h,.749);
    for(const y of [low+.05,high-.05,sill])channel(p,f,'smoked',0,y,.067,f.width,.091,.099);
    for(let j=0;j<n;j++){
      const u=-r+(j+.5)*w,x=u-w*.5;
      channel(p,f,j%5===0?'champagne':'smoked',x,low+h*.5,.059,.078,h,.166);
      const door=h>3.546&&w>1.374&&(j===2||j%7===6);
      const bay=Math.floor((j+i*3)/4);
      const light=(j+i*3)%13<10;
      const backing=bay%5===1&&!door?'honey':'display';
      panel(p,f,light?backing:'smoked',x,x+w,low,sill,-.645);
      panel(p,f,'smoked',x,x+w,sill,high,-.636);
      if(door)shopDoor(p,f,u,low,w);
      else if((i+j*2)%11===1&&light)showcase(p,f,u,low,w);
      else if(j%3===1){
        channel(p,f,bay%3===0?'smoked':'brass',u,low+.531,-.434,w*.814,.998,.385);
        channel(p,f,'champagne',u,low+1.071,-.438,w*.887,.071,.433);
        for(let k=-1;k<=1;k++){
          const rise=.164+.613*p.random();
          const c=u+k*w*.246;
          channel(p,f,k===0?'zinc':'pearl',c,low+1.107+rise/2,-.431,w*.19,rise,.203);
          channel(p,f,'smoked',c,low+1.144+rise,-.431,w*.163,.074,.181);
        }
      }else if(j%4===0&&light){
        for(const s of [-1,1]){
          const x=u+s*.371;
          channel(p,f,'smoked',x,low+2.813,-.483,.021,.557,.021);
          channel(p,f,'champagne',x,low+2.511,-.483,.213,.136,.133);
          channel(p,f,'sconce',x,low+2.422,-.483,.167,.054,.119);
        }
      }
      if(light)panel(p,f,'sconce',u-w*.469,u+w*.469,sill-.224,sill-.182,-.223);
      if(j%4===1)channel(p,f,'brass',x,low+h*.5,-.30,.138,h,.606);
    }
    channel(p,f,'smoked',r-.028,low+h*.5,.064,.063,h,.141);
    channel(p,f,'champagne',0,high-.312,.124,f.width,.189,.215);
  }
}

export function plantRoom(p:Plot,x:number,y:number,z:number,yaw:number,count:number){
  const f=facade(p,x,z,yaw);
  const width=count*2.691;
  f.box('steel',0,y+.728,0,width,1.493,1.951);
  f.box('pearl',0,y+1.503,0,width+.065,.105,2.007);
  for(const s of [-1,1]){
    f.box('smoked',0,y+.793,s*.993,width-.128,1.163,.104);
    const face=facade(p,x,z,s===1?yaw:yaw+Math.PI);
    for(let j=0;j<6;j++)channel(p,face,'zinc',0,y+.264+j*.201,1.068,width-.118,.056,.082);
  }
  for(let j=0;j<count;j++){
    const u=2.691*(j+.5)-width/2;
    f.pole('smoked',u,0,y+1.531,y+1.638,1.529,16);
    f.pole('steel',u,0,y+1.63,y+1.715,.287);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      f.box('zinc',u+.405*Math.cos(a),y+1.666,.405*Math.sin(a),.531,.026,.133,a+.262);
    }
    for(const s of [-1,1])f.box('zinc',u-1.271,y+.74,s*1.073,.046,1.324,.081);
  }
}

export function litColumn(p:Plot,a:Point,y0:number,y1:number,r=.467) {
  p.pole('precast',...a,y0-.038,y1,2*r,16);
  p.pole('zinc',...a,y0-.05,y0+.25,2*r+.042,16);
  p.pole('smoked',...a,y1-.19,y1+.048,2*r+.172,16);
  p.pole('honey',...a,y1-.149,y1-.081,2*r+.177,16);
}

export function slopedGlazing(p:Plot,a:Vec3,b:Vec3,h:number) {
  p.quad('rail',a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]]);
  p.beam('steel',a,b,.073);
  p.beam('zinc',[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.084,6);
}
