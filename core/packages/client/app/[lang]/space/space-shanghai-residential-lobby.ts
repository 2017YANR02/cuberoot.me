import { between, counterclockwise, front, length, panel, type Plan } from './space-shanghai-block';
import { up } from './space-shanghai-tower-layout';
import { edgeStrip, type Apartments, type Plate } from './space-shanghai-residential';

type Hall={body:Plate;glass:number[];gates:{i:number;slot:number[][];canopy:Plate;axes:number[][];approach:number[][]}[]};

export function entrance(k:Apartments,q:Hall) {
  const {g,trim,white,post,slab}=k;
  const [lo,head,high]=q.glass;
  const p=q.body.xz as Plan;
  const reverse=counterclockwise(p)!==p;
  const openings=new Map<number,typeof q.gates[number]>();
  for(const slot of q.gates){
    const [a,b]=slot.slot as Plan;
    const mid=between(a,b,.5);
    // The west tower has a tessellated front. A control-edge index there
    // is not a vertex index in the curved slab.
    const score=p.map((u,i)=>{
      const v=p[(i+1)%p.length];
      return Math.abs(length(u,mid)+length(v,mid)-length(u,v));
    });
    openings.set(score.indexOf(Math.min(...score)),slot);
  }
  const ring:Plan=[];
  for(let i=0;i<p.length;i++){
    const a=p[i];
    const slot=openings.get(i);
    ring.push(a);
    if(slot){
      const [v,w,r,s]=slot.slot as Plan;
      ring.push(v,s,r,w);
      slab(slot.canopy,k.alloy);
      k.lamp.chain(slot.canopy.xz.map(p=>up(p,slot.canopy.y[0]-.045)),.091,4,true);
      for (const a of slot.axes)post.strut(up(a,lo),up(a,head),.111);
      const f=reverse?front(r,s):front(s,r);
      for(const u of [-.591,.591]){
        panel(g,f,[1.161,2.984,.065],[u,lo+1.49,.057],k.rail);
        panel(g,f,[.044,2.981,.057],[u*1.916,lo+1.49,.118],k.dark);
        trim.strut(f(u*.164,lo+.85,.21),f(u*.164,lo+1.744,.21),.043,6);
      }
      const path=slot.approach as Plan;
      panel(g,front(path[0],path[1]),[length(path[0],path[1]),.079,4.539],[0,lo-.166,0],k.stone);
    }
  }
  for (const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length];
    const f=reverse?front(b,a):front(a,b);
    const w=length(a,b),n=Math.max(1,Math.round(w/1.576));
    panel(g,f,[w,.327,.282],[0,lo-.091,0],k.stone);
    panel(g,f,[w,head-lo,.087],[0,(head+lo)/2,-.052],k.foyer);
    panel(g,f,[w,high-head+.274,.241],[0,(head+high)/2+.135,0],k.stone);
    for (let j=0;j<n;j++){
      const v=(j/n-.5)*w;
      if(j%4===0&&w>2.1)white.strut(f(v,lo,0),f(v,high,0),.43);
      else post.strut(f(v,lo,0),f(v,head,0),.116);
    }
    edgeStrip(trim,f,w,head,.051,.134,.088);
  }
}
