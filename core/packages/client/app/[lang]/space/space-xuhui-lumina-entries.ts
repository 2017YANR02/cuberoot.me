import signs from './space-shanghai-inscriptions.json';
import type { Point, Plan } from './space-shanghai-block';
import { panel, channel } from './space-xuhui-dome-mall-common';
import { facade, type Facade } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { plaza, right } from './space-xuhui-survey';

function revolving(p:Plot,f:Facade,u:number,d:number){
  const [x,,z]=f.at(u,plaza,d);
  p.pole('interlock',x,z,plaza-.027,plaza+.041,3.32,24);
  p.pole('steel',x,z,plaza+3.14,plaza+3.61,3.48,28);
  p.pole('silver',x,z,plaza+3.078,plaza+3.149,3.53,28);
  p.pole('steel',x,z,plaza,plaza+3.25,.228,10);
  const pt=(a:number,y:number,r=1.642)=>f.at(u+Math.sin(a)*r,plaza+y,d+Math.cos(a)*r);
  for(const s of [-1,1]){
    const start=s*right-1.032,step=.258;
    for(let i=0;i<8;i++){
      const a=start+i*step,b=a+step;
      for(const [low,high,k] of [[.034,.18,'steel'],[.18,3.078,'rail'],[1.08,1.129,'silver']] as const)
        p.quad(k,pt(a,low),pt(b,low),pt(b,high),pt(a,high));
    }
    for(const t of [start,start+8*step]){
      p.beam('steel',pt(t,.034),pt(t,3.11),.088,6);
      p.beam('silver',pt(t,1.07),pt(t,1.11),.096,6);
    }
  }
  for(let j=0;j<3;j++){
    const t=.62+j*tau/3;
    p.quad('rail',pt(t,.064,0),pt(t,.064,1.617),pt(t,3.093,1.617),pt(t,3.093,0));
    for(const h of [.17,1.107,2.943])p.beam('steel',pt(t,h,.071),pt(t,h,1.616),.065);
    p.beam('steel',pt(t,.071,1.621),pt(t,3.126,1.621),.07);
  }
}

function portico(p:Plot,f:Facade,d:number){
  const y=plaza;
  for(const u of [-3.12,3.12]){
    panel(p,f,'interlock',u-1.834,u+1.834,y+.016,y+3.663,d-.831);
    panel(p,f,'lit-suite',u-1.503,u+1.503,y+.071,y+3.28,d-.811);
    for(const s of [-1,1]){
      channel(p,f,'steel',u+s*1.561,y+1.821,d-.591,.143,3.641,.456);
      panel(p,f,'light',u+s*1.571-.019,u+s*1.571+.019,y+.103,y+3.271,d-.342);
    }
    revolving(p,f,u,d+.46);
    f.box('light',u,y+3.094,d+1.981,1.114,.044,.049);
  }
  // A suspended glass visor over the revolving doors. Keep the open
  // underside visible when looking up from the drop-off.
  const h=y+4.834;
  for(const s of [-1,1]){
    f.box('panel',s*7.409,y+4.9,d+.259,.865,9.849,1.362);
    channel(p,f,'steel',s*7.408,y+.229,d+.269,.941,.45,1.44);
    f.box('light',s*7.411,y+.486,d+.956,.778,.049,.028);
    for(let i=0;i<5;i++){
      f.box('steel',s*7.409,y+1+i*1.714,d+.946,.872,.034,.023);
      f.box('steel',s*7.847,y+1+i*1.714,d+.259,.023,.034,1.373);
    }
    for(const u of [2.31,6.933]){
      f.beam('silver',[s*u,h+.203,d+4.483],[s*u,y+8.451,d+.227],.057,6);
      f.box('steel',s*u,h+.157,d+4.467,.151,.472,.137);
    }
    for(const u of [5.302,5.957]){
      f.pole('steel',s*u,d+.18,y,y+3.219,.077,6);
      f.pole('silver',s*u,d+.298,y+.798,y+1.716,.043,6);
    }
  }
  for(let i=-6;i<=6;i++){
    const u=i*1.156;
    f.box('steel',u,h,d+2.486,.112,.167,5.303);
    if(i===6)continue;
    f.box('rail',u+.578,h+.089,d+2.486,1.124,.034,5.226);
    for(const v of [1.093,3.916]){
      f.box('silver',u+.577,h-.037,d+v,.79,.098,.142);
      f.box('light',u+.577,h-.095,d+v,.723,.029,.127);
    }
  }
  for(const v of [.115,1.097,2.576,3.912,5.161])f.box('panel',0,h,d+v,14.15,.146,.093);
  f.box('interlock',0,h+.216,d+5.234,14.216,.905,.132);
  f.box('light',0,h-.174,d+5.309,14.19,.044,.047);
  f.box('silver',0,h+.684,d+5.237,14.267,.077,.182);
  f.label('light','LUMINA',-2.136,h+.215,d+5.319,3.814,.617,.028);
  f.label('light',signs.lumina,2.094,h+.223,d+5.32,3.947,.592,.032);
  f.box('light',0,h+.218,d+5.328,.026,.633,.027);
  for(const s of [-1,1]){
    f.box('interlock',s*3.119,y+.031,d+2.923,3.814,.043,1.32);
    for(let j=0;j<8;j++)f.box('steel',s*3.119,y+.058,d+2.37+j*.156,3.717,.015,.041);
  }
}

export function lobby(p:Plot,f:Facade,side:number,r:number,d:number,R:number,D:number){
  const y=plaza;
  // Alternate clear and backed glass around the west doors. The thin
  // returns close the gap between a recessed entrance and the upper frame.
  panel(p,f,'quiet-suite',-r,r,y-.038,y+10.06,d-.927);
  for(const s of [-1,1]){
    const a=f.at(s*r,y,d-.972),b=f.at(s*r,y,d);
    const c=f.at(s*R,y+10,D),e=f.at(s*R,y+10,d-.972);
    if(s>0)p.quad('interlock',a,b,c,e);else p.quad('interlock',b,a,e,c);
  }
  p.quad('panel',f.at(-R,y+9.98,d-1),f.at(R,y+9.98,d-1),f.at(R,y+9.98,D),f.at(-R,y+9.98,D));
  for(let j=-12;j<12;j++){
    const a=r*j/12,b=r*(j+1)/12;
    const portal=side===3&&Math.abs(j+.5)<4;
    if(j%6===0&&j!==-12&&!portal){
      channel(p,f,'panel',a,y+4.914,d-.35,.82,9.867,.97);
      for(let k=0;k<4;k++)panel(p,f,'steel',a-.398,a+.398,y+1.67+k*1.74,y+1.704+k*1.74,d+.152);
    }else if(!portal||j===-4)channel(p,f,'steel',a,y+4.96,d+.022,.118,9.953,.197);
    if(portal){
      channel(p,f,'steel',a,y+6.755,d+.026,.112,6.35,.18);
      panel(p,f,'rail',a,b,y+(Math.abs(j+.5)<2.9?3.628:.055),y+9.931,d-.015);
    }else{
      panel(p,f,'rail',a,b,y+.087,y+9.934,d-.027);
      panel(p,f,'lit-suite',a+.027,b-.027,y+.14,y+9.539,d-.838);
      channel(p,f,'steel',(a+b)/2,y+.126,d+.013,b-a,.24,.13);
      panel(p,f,'silver',a+.016,b-.016,y+1.176,y+1.204,d+.046);
      if(j%2===0)panel(p,f,'light',a+.377,b-.377,y+3.931,y+4.012,d-.641);
    }
  }
  for(const h of [3.673,6.531,9.691])channel(p,f,'silver',0,y+h,d+.063,2*r,.119,.128);
  if(side===3)portico(p,f,d);
}

export function crown(p:Plot,center:Point,yaw:number,h:number,r:number,d:number){
  const y=plaza+h;
  const ring:Plan=[];
  for(let i=0;i<4;i++){
    const angle=yaw-i*right;
    for(const [u,v] of [[-r,d],[r,d],[r,d-1.042],[d-1.042,r]])ring.push(offset(...center,angle,u,v));
    const f=facade(p,...center,angle);
    for(const v of [15.9,19.717])f.box('steel',0,y+.215,v,39.5,.127,.167);
    f.box('panel',0,y+.564,17.024,33.772,1.148,.258);
    for(let j=-10;j<=10;j++)channel(p,f,'silver',j*1.626,y+.74,17.192,.093,1.23,.136);
    f.box('silver',0,y+1.38,17.035,33.912,.117,.561);
    for(let j=-6;j<=6;j++)f.box('steel',j*3.13,y+.633,d-.463,.073,1.158,.071);
    for(const dh of [.598,1.212])f.box('silver',0,y+dh,d-.459,39.955,.065,.093);
    for(const s of [-1,1])f.pole('light',s*18.771,d-.851,y+1.213,y+1.441,.15);
  }
  p.slab('steel',ring,y-.351,y+.008);
  const f=facade(p,...center,yaw);
  for(const s of [-1,1]){
    f.box('panel',s*9.635,y+1.916,-6.88,9.611,3.89,10.271);
    f.box('silver',s*9.635,y+3.989,-6.88,9.778,.302,10.437);
    for(let j=-9;j<=9;j++)channel(p,f,'steel',s*9.635+j*.496,y+1.956,-1.717,.168,3.621,.1);
    for(let j=-2;j<=2;j++){
      f.box('interlock',s*8.64,y+.898,6.59+j*3.49,6.782,1.92,3.333);
      for(const k of [-1,1]){
        const u=s*8.64+k*1.632,v=6.59+j*3.49;
        f.pole('silver',u,v,y+1.801,y+2.036,2.617,12);
        f.pole('interlock',u,v,y+2.018,y+2.059,2.314,12);
        for(let l=0;l<3;l++)f.box('steel',u,y+2.106,v,2.17,.069,.19,l*Math.PI/3);
      }
    }
    for(let i=0;i<4;i++)
      f.box('silver',s*(1.32+i*.914),y+.76,-.69,.748,1.538,28.739);
  }
  // Folded maintenance davit and the twin parapet tracks.
  f.pole('steel',0,-9,y,y+3.68,1.042,10);
  f.box('panel',-5.016,y+3.761,-9,16.102,.581,.596);
  f.box('steel',1.221,y+3.11,-9,3.41,.803,1.832);
  for(const s of [-1,1])f.beam('steel',[-13.15,y+3.624,-9+s*.211],[0,y+2.188,-9+s*.455],.072);
}
