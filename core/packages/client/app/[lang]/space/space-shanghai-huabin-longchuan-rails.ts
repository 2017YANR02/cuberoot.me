import { length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { longchuanRoadY, type LongchuanReach } from './space-shanghai-huabin-longchuan-plan';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Surface={
  at:(p:Point,y:number)=>Vec3;
  iron:Members; pale:Members; silver:Members; stone:Members; green:Members;
};

// The thin bars are two-sided strips between solid posts. Retain depth on
// the feet and top rails, which are conspicuous at driving height.
function bar(m:Members,f:Face,a:number,b:number,h:number,k:number,t:number){
  m.quad(f(a,h),f(b,k),f(b,k+t),f(a,h+t));
}
// A post is set into a foot or the paving. Only cap the exposed end.
function post(m:Members,f:Face,x:number,a:number,b:number,w:number,d:number,
  cap=true,headW=w,headD=d){
  const ring=(u:number,y:number,v:number)=>[f(x-u,y,-v),f(x-u,y,v),f(x+u,y,v),f(x+u,y,-v)];
  const bottom=ring(w/2,a,d/2),top=ring(headW/2,b,headD/2);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.quad(bottom[i],bottom[j],top[j],top[i]);
  }
  if(cap)m.quad(top[0],top[1],top[2],top[3]);
}
function footing(m:Members,f:Face,x:number,h:number){
  post(m,f,x,-.013,.131,.328,.258,true,.142,.116);
  post(m,f,x,.119,h,.079,.084);
}

function cycle(m:Members,f:Face,w:number,n:number,last:boolean){
  const p=w/n;
  bar(m,f,0,w,.144,.144,.033);
  for(let i=0;i<n;i++){
    const x=i*p;
    footing(m,f,x,.491);
    const h=(t:number)=>.417+.512*t*(1-t);
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4;
      bar(m,f,x+p*a,x+p*b,h(a),h(b),.038);
    }
    const count=Math.max(2,Math.round(p/.223));
    for(let j=1;j<count;j++){
      const u=x+p*j/count;
      bar(m,f,u-.014,u+.014,.171,.171,h(j/count)-.155);
    }
  }
  if(last)footing(m,f,w,.491);
}

function median(m:Members,f:Face,w:number,n:number,last:boolean){
  const p=w/n;
  m.strut(f(0,1.002),f(w,1.002),.055);
  for(const y of [.159,.827])bar(m,f,0,w,y,y,.036);
  for(let i=0;i<n;i++){
    const x=i*p,count=Math.max(2,Math.round(p/.206));
    footing(m,f,x,1.075);
    for(let j=0;j<count;j++){
      const u=x+p*j/count,v=x+p*(j+1)/count;
      if(j>0)bar(m,f,u-.013,u+.013,.192,.192,.638);
      bar(m,f,u,v,.844,.966,.028);
      bar(m,f,u,v,.966,.844,.028);
    }
  }
  if(last)footing(m,f,w,1.075);
}

// The low silver guard along the raised eastern footway has alternating
// tall and short posts, with crossing waves in between.
function verge(m:Members,f:Face,w:number,n:number,last:boolean){
  const p=w/n;
  for(let i=0;i<n;i++){
    const x=p*i;
    post(m,f,x,.117,1.001,.071,.071);
    post(m,f,x+p/2,.117,.8,.057,.062);
    for(let j=0;j<2;j++){
      const a=x+p*j/2,b=a+p/2;
      const wave=j===0?.129:-.129;
      for(const sign of [-1,1])for(const y of [.363,.611,.786])
        bar(m,f,a,b,y+sign*wave,y-sign*wave,.024);
    }
  }
  if(last)post(m,f,w,.117,1.001,.071,.071);
}

function park({pale,stone,green}:Surface,f:Face,w:number,n:number,last:boolean){
  const p=w/n;
  const pier=(x:number)=>{
    post(pale,f,x,.214,2.459,.462,.456,false);
    post(stone,f,x,.057,.301,.482,.474);
    box(f,pale,x,2.485,0,.512,.071,.49);
  };
  box(f,stone,w/2,-.055,0,w,.597,.316);
  box(f,pale,w/2,.347,0,w,.21,.307);
  for(const y of [.493,2.113])green.strut(f(0,y),f(w,y),.057);
  // The green pickets pass above a narrow stone-coloured head rail.
  box(f,pale,w/2,2.166,.057,w,.092,.094);
  for(let i=0;i<n;i++){
    const x=p*i,count=Math.max(2,Math.round((p-.453)/.205));
    pier(x);
    for(let j=0;j<count;j++){
      const u=x+.226+(p-.452)*(j+.5)/count;
      bar(green,f,u-.028,u+.028,.437,.437,1.968);
    }
  }
  if(last)pier(w);
}

function leaf(m:Members,f:Face,w:number){
  const n=20,h=(j:number)=>2.075-.284*Math.cos(j*Math.PI/n);
  m.strut(f(0,.242),f(w,.242),.056);
  m.strut(f(0,1.61),f(w,1.61),.048);
  for(let j=0;j<=n;j++){
    const x=w*j/n;
    if(j===0||j===n)box(f,m,x,(h(j)+.22)/2,0,.083,h(j)-.22,.074);
    else bar(m,f,x-.017,x+.017,.243,.243,h(j)-.243);
    if(j<n)bar(m,f,x,x+w/n,h(j)-.021,h(j+1)-.021,.046);
  }
}

const pitch={cycle:2.186,median:2.47,silver:3.12,park:4.48,leaf:3.55};
export function longchuanRails(m:Surface,rails:LongchuanReach['rails']){
  for(const {path,style,openEnd} of rails)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],w=length(a,b);
    const dx=(b[0]-a[0])/w,dz=(b[1]-a[1])/w;
    const f:Face=(u,y,d=0)=>m.at([a[0]+u*dx-d*dz,a[1]+u*dz+d*dx],longchuanRoadY+y);
    const n=Math.max(1,Math.round(w/pitch[style])),last=i===path.length-1&&!openEnd;
    if(style==='cycle')cycle(m.iron,f,w,n,last);
    else if(style==='median')median(m.iron,f,w,n,last);
    else if(style==='silver')verge(m.silver,f,w,n,last);
    else if(style==='leaf')leaf(m.iron,f,w);
    else park(m,f,w,n,last);
  }
}
