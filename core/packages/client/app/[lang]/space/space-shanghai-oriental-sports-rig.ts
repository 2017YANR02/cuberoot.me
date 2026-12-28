import { localFace, roundedPlan } from './space-shanghai-block';
import { at, blend, rise, type Surface, type V } from './space-shanghai-oriental-sports-kit';
import { concourse } from './space-shanghai-oriental-sports-plan';
import type { Bowl } from './space-shanghai-oriental-sports-bowl';

function acousticLining(k: Bowl) {
  const {m,quad,stick,band}=k;
  const n=concourse.length;
  const hub=roundedPlan(localFace(0,0,0),12.87,8.54,3.36,n*2).filter((_,i)=>i%2!==0);
  const p=(i: number,t: number) => {
    const q=blend(at(concourse[i%n],29.31),at(hub[i%n],32.27),t);
    q[1]+=.72*Math.sin(t*Math.PI);
    return q;
  };
  for (let i=0;i<n;i++) {
    band(m.lining,rise(p(i,0),-.376),rise(p(i+1,0),-.376),[0,.376,0]);
    for (let j=0;j<6;j++) {
      const a=p(i,j/6),b=p(i+1,j/6),c=p(i+1,(j+1)/6),d=p(i,(j+1)/6);
      quad(m.lining,a,b,c,d);
      stick(m.steel,rise(a,-.095),rise(d,-.095),.122,.208,false);
      if (j%2===0) stick(m.graphite,rise(a,-.17),rise(b,-.17),.093,.116,false);
    }
  }
  k.plate(m.pan,hub,32.27);
}

function gantries(k: Bowl) {
  const {m,stick}=k;
  for (const x of [-37.5,-23.2,-12.3,0,12.3,23.2,37.5]) {
    const limit=Math.abs(x)>30?34.1:38.82;
    const p=(z: number,h: number): V => [x,h,z];
    for (const y of [27.12,28.81]) stick(m.graphite,p(-limit,y),p(limit,y),.211,.194);
    for (let j=0;j<18;j++) {
      const a=limit*(j/9-1), b=limit*((j+1)/9-1);
      stick(m.graphite,p(a,j%2?27.12:28.81),p(b,j%2?28.81:27.12),.123,.148,false);
      if (j%3===0) stick(m.steel,p(a,28.89),p(a,31.11),.109);
    }
  }
  for (const s of [-1,1]) for (const z of [15.25,28.71]) {
    stick(m.graphite,[-38,26.89,s*z],[38,26.89,s*z],.33,.308);
    for (let i=-14;i<=14;i++) {
      const x=i*2.61;
      stick(m.graphite,[x,26.81,s*z],[x,26.42,s*(z-.15)],.179);
      stick(m.ink,[x-.53,26.331,s*(z-.166)],[x+.53,26.331,s*(z-.166)],.617,.363);
      stick(m.light,[x-.446,26.118,s*(z-.18)],[x+.446,26.118,s*(z-.18)],.487,.071);
    }
  }
}

function scoreboard(k: Bowl) {
  const {m,stick,quad,box}=k;
  const bottom=15.17, top=21.02;
  box(m.graphite,[0,top+.18,0],10.32,.368,10.32);
  box(m.ink,[0,bottom-.16,0],8.27,.325,8.27);
  for (let i=0;i<4;i++) {
    const f=localFace(0,0,i*Math.PI/2);
    const point=(u: number, h: number, out=0) => {
      const w=4.13+.169*h;
      return f(u*w,h+bottom,w+out);
    };
    const patch=(mat: Surface,u: number,v: number,y: number,h: number,d: number) =>
      quad(mat,point(u,y,d),point(v,y,d),point(v,h,d),point(u,h,d));
    patch(m.ink,-1,1,0,5.85,0);
    patch(m.screen,-.93,.93,.472,5.51,.038);
    patch(m.ticker,-.931,.92,.531,.645,.068);
    patch(m.paint,-.832,.832,1.23,1.32,.074);
    patch(m.ticker,-.623,.623,4.69,4.79,.068);
    // The arena is set for warm-up. Display zero scores without an
    // invented team, date, advertising programme or active video feed.
    for (const u of [-.584,-.314,.314,.584]) {
      for (const a of [u-.107,u+.073]) patch(m.light,a,a+.034,2.001,4.014,.069);
      for (const h of [2.001,3.854]) patch(m.light,u-.073,u+.073,h,h+.16,.069);
    }
    for (const d of [-1,1]) {
      patch(m.ticker,d*.856,d*.679,1.66,1.756,.069);
      stick(m.graphite,f(3.8*d,21.33,4.22),f(5.15*d,30.87,5.62),.111);
    }
  }
  const ring=roundedPlan(localFace(0,0,0),10.49,9.19,2.6,32);
  for (let i=0;i<ring.length;i++) {
    const a=at(ring[i],24.34),b=at(ring[(i+1)%ring.length],24.34);
    stick(m.lining,a,b,.461,1.238,false);
    stick(m.light,rise(a,-.657),rise(b,-.657),.378,.076,false);
    if (i%4!==0) continue;
    stick(m.graphite,rise(a,.549),rise(a,8.11),.073);
    for (let j=0;j<5;j++) {
      const p=rise(a,-1.013-j*.435);
      box(m.ink,[p[0]*(1+.0017*j*j),p[1],p[2]*(1+.0017*j*j)],.52,.391,.5);
    }
  }
}

export function crownRig(k: Bowl) {
  acousticLining(k);
  gantries(k);
  scoreboard(k);
}
