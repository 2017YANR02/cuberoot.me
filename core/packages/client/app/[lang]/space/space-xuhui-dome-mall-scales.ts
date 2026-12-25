import type { Plot } from './space-xuhui-plot';
import type { Plan, Point } from './space-shanghai-block';
import type { Facade } from './space-xuhui-elements';
import { arcade, channel, loop, panel, segment } from './space-xuhui-dome-mall-common';
import { heading, mix, right } from './space-xuhui-survey';

// Match the south chamfer, the fold down the river face and the short
// return beside the north stair. The old survey gives the core footprint;
// the dimensions of the metal screens are estimated from HCCH's sections.
export const threeOutline:Plan=[
  [118.984,430.917],[155.879,434.126],[162.463,427.186],[165.997,391.547],
  [158.692,361.983],[115.635,364.828],[109.576,372.837],[108.413,384.852],
];
export const coping=22.261;
const shelf=16.804;
const depth=1.488;

// Parallel setback, with intersections at the actual polygon corners.
function inner(i:number,r:number):Point {
  const v=threeOutline,n=v.length;
  const a=v[(i+n-1)%n],b=v[i],c=v[(i+1)%n];
  const t=heading(a,b),k=Math.tan((heading(b,c)-t)*.5);
  return [b[0]+r*(Math.sin(t)+k*Math.cos(t)),b[1]+r*(-Math.cos(t)+k*Math.sin(t))];
}
export const inset=(r:number)=>threeOutline.map((_,i)=>inner(i,r));

// A pressed return occupies each side of the expanded metal sheet. Round
// the lower and upper corners at the actual window openings in the web.
function mullion(p:Plot,f:Facade,x:number,low:number,high:number,open:boolean) {
  const h=high-low;
  channel(p,f,'lattice',x,low+h/2,-.096,.112,h,.19);
  channel(p,f,'champagne',x,low+h/2,-depth+.093,.121,h,.182);
  if(!open){
    f.box('lattice',x,low+h/2,-depth*.5,.071,h,depth-.218);
    return;
  }
  const span=depth-.231;
  const step=low+(high===shelf?2.072:1.029);
  const sill=high-1.496;
  const band=(a:number,b:number,side:number)=>{
    f.box('lattice',x,(a+b)/2,-depth*.5,.084,b-a,depth-.236);
    // Swept fillet joining the inset window head to the bright, thin lip.
    const y=side>0?b:a;
    const uv=(u:number)=>{
      const t=u*right;
      return [span*(1-Math.cos(t)),(1-Math.sin(t))*.871];
    };
    p.patch('lattice',5,1,(u,v)=>{
      const [z,h]=uv(u);
      return f.at(x+mix(-.051,.051,v),y+side*h,-depth+.14+z);
    });
    for(const sign of [-1,1]){
      const pt=(u:number)=>{
        const [z,h]=uv(u);
        return f.at(x+sign*.047,y+side*h,-depth+.14+z);
      };
      const origin=f.at(x+sign*.047,y,-depth+.14);
      for(let j=0;j<5;j++){
        const a=pt(j/5),b=pt((j+1)/5);
        if(sign*side>0)p.tri('lattice',origin,a,b);
        else p.tri('lattice',origin,b,a);
      }
    }
  };
  band(low,step,1);
  band(sill,high,-1);
}

function expanded(p:Plot,f:Facade,x:number,w:number,low:number,high:number,convex:boolean,open:boolean) {
  // Rolls bend alternately towards and away from the viewer. The signed
  // first UV keeps the 20% and 50% mesh grades in one draw batch.
  const curve=(t:number):Point=>{
    const s=t*1.415,a=Math.sin(s)/Math.sin(1.415),b=(1-Math.cos(s))/(1-Math.cos(1.415));
    return convex?[a,-b]:[b,-a];
  };
  const point=(t:number,y:number)=>{
    const [u,v]=curve(t);
    return f.at(x+.052+u*(w-.126),y,v*(depth-.29)-.171);
  };
  const run=Math.hypot(w,depth)*1.085;
  p.patch('expanded',6,1,(t,k)=>point(t,mix(low+.018,high-.018,k)),
    (t,k)=>[(open?1:-1)*(t*run+.11),mix(low+.018,high-.018,k)]);
  for(const y of [low,high]){
    p.patch('lattice',6,1,(t,k)=>point(t,y+(k-.5)*.036));
  }
}

function shades(p:Plot,i:number){
  const a=threeOutline[i],b=threeOutline[(i+1)%threeOutline.length];
  const f=segment(p,a,b),r=f.width/2;
  const left=inner(i,depth),right=inner((i+1)%threeOutline.length,depth);
  const parallel=segment(p,left,right),m=parallel.width/2;
  const n=Math.max(2,Math.round(f.width/1.914)),w=f.width/n;
  // Return the last sheet into a matching end web at every chamfer.
  f.box('lattice',r-.057,(coping+arcade)*.5,-.725,.087,coping-arcade-.114,1.361);
  const setback=depth+.073;
  f.box('champagne',0,arcade+.098,-.749,f.width,.194,1.704);
  f.box('champagne',0,shelf,-.764,f.width,.154,1.719);
  f.box('sconce',0,shelf+.097,-1.324,f.width-.153,.058,.061);
  f.box('zinc',0,coping,-.738,f.width,.098,1.613);
  for(const [y,h] of [[arcade+3.782,3.718],[shelf+2.333,3.058]]){
    panel(p,parallel,'pane',-m,m,y-h/2,y+h/2,.048);
    for(const sign of [-1,1])channel(p,parallel,'smoked',0,y+sign*h/2,.121,2*m,.087,.081);
  }
  for(let j=0;j<n;j++){
    const u=mix(-r,r,j/n);
    const lower=i===2?j>=n*.41:i===1||i===3||i===5||i===6||
      (i===0&&j<n*.69)||(i===7&&j>n*.33)||(i===4&&j<n*.816);
    const upper=i===2?j>=n*.445:i===3||i===5||(i===4&&j<n*.833)||(i===7&&j>n*.343);
    const lit=lower||j%3===1;
    for(const [a,b] of [[arcade+.239,shelf-.037],[shelf+.087,coping-.048]]){
      const bottom=b<shelf;
      const open=bottom?lower:upper;
      mullion(p,f,u,a,bottom?shelf:b,open);
      const knee=a+(bottom?1.887:1.011),head=b-1.492;
      expanded(p,f,u,w,a,knee,bottom,true);
      if(!open)expanded(p,f,u,w,knee+.041,head-.042,!bottom,false);
      expanded(p,f,u,w,head,b,bottom,open);
      if(lit)f.box('light-box',u+.121,a-.068,-.39,.143,.114,.397);
    }
    const x=mix(-m,m,(j+.5)/n);
    channel(p,parallel,'champagne',x,(coping+arcade)*.5,.101,.061,coping-arcade,.131);
    if((lower||upper)&&j>0&&j<n-1){
      f.box('sconce',u+.186,arcade+.299,-setback+.364,.049,.12,.417);
    }
  }
}

export function threeVeil(p:Plot){
  p.surface('expanded','expanded',0xd9dad9,.461,.448,.052,true);
  p.slab('smoked',inset(depth+.027),arcade+.21,coping-.21);
  p.slab('pearl',threeOutline,arcade-.143,arcade+.031);
  const top=inset(.042);
  p.slab('pearl',top,coping-.271,coping-.038);
  p.line('zinc',loop(top),coping+.027,.131,.094);
  for(let i=0;i<threeOutline.length;i++)shades(p,i);
}
