import { planPoint, ribbon, type Plan } from './space-shanghai-block';
import { spanDeck } from './space-shanghai-walkway';
import { frame, grade, lounge, run, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';
import { stair, sweep } from './space-shanghai-qiantan-waldorf-podium';
import { fittings } from './space-shanghai-qiantan-waldorf-fitout';

export const first = grade+.052;
export const second = lounge+.043;

export function staircase(k:Waldorf) {
  const {g,m,north,plate}=k;
  const {x,z,r,count}=stair;
  const f=frame(north,x,0,z);
  const at=(rad:number,t:number,y:number)=>f(rad*Math.cos(sweep(t)),y,rad*Math.sin(sweep(t)));
  const c=(t:number) => first+(second-first)*t;
  // Each tread has a real horizontal top. The slab on the upper level has
  // the same 270 degree cut-out, including the radial edge at the landing.
  for(let i=0;i<count;i++) {
    const a=i/count,b=(i+1)/count,y=c(b);
    const edge=(d:number)=>[at(d,a,y),at(d,b,y)];
    spanDeck(g,m.marble,edge(.835),edge(r-.042),.297);
    g.beam(at(.95,a,y+.003),at(r-.186,a,y+.003),.016,m.sill);
  }
  // Sweep both parapets along the rise. Four continuous strips avoid the
  // serrated silhouette of individual balusters against the stairwell.
  const low=(t:number,inner:boolean)=>Math.max(grade-.041,c(t)-.31-(inner?.017:0));
  const high=(t:number,inner:boolean)=>c(t)+1.04-(inner?.32:.65)*Math.max(0,1-5.8*t);
  const edge=(radius:number,fn: (t:number,inner:boolean)=>number,inside:boolean)=>
    Array.from({length:count+1},(_,i)=>at(radius,i/count,fn(i/count,inside)));
  ribbon(g,edge(r-.094,low,false),edge(.894,low,true),m.plaster);
  for(const inner of [true,false]){
    const d=inner?.815:r-.147;
    const a=edge(d,low,inner),b=edge(d+.13,low,inner);
    const c=edge(d,high,inner),e=edge(d+.13,high,inner);
    ribbon(g,a,c,m.marble); ribbon(g,e,b,m.marble);
    ribbon(g,c,e,m.ivory); ribbon(g,b,a,m.plaster);
    ribbon(g,[a[0],b[0]],[c[0],e[0]],m.ivory);
    ribbon(g,[b[count],a[count]],[e[count],c[count]],m.ivory);
    for(let i=0;i<count;i++) {
      const upper=(j:number)=>at(d+.066,j/count,high(j/count,inner)+.022);
      g.beam(upper(i),upper(i+1),.058,m.bronze);
    }
  }
  const {lamp,box}=fittings(k,f);
  for(const i of [0,3,7,11]) {
    const t=(i+.5)/count;
    lamp(3.1*Math.cos(sweep(t)),c((i+1)/count)+.252,3.1*Math.sin(sweep(t)),.52,.126);
  }
  // Return guard at the floor opening. The top tangent on the east
  // is deliberately clear, so the visitor can leave the staircase.
  const arc=run(count,t=>planPoint(f,r*Math.cos(sweep(t)),r*Math.sin(sweep(t))));
  const ring:Plan=[planPoint(f,.875,0),planPoint(f,0,0),...arc];
  k.guard(ring,second,1.084,0);
  for(let i=0;i<ring.length;i+=4) {
    const [a,b]=ring[i];
    g.beam([a,second,b],[a,second+1.076,b],.045,m.sill);
  }
  box(m.marble,[.395,second-.39,-.465],[.756,.763,.89]);
  const soffit=lounge+4.731;
  const circle=(s:number)=>run(34,t=>planPoint(f,s*Math.cos(2*Math.PI*t),s*Math.sin(2*Math.PI*t))).slice(0,-1);
  plate(m.opal,circle(3.6),soffit,.046);
  plate(m.plaster,circle(4.339),second+4.8,.484,[circle(4.217)]);
  for(const [j,rad] of [3.59,3.84,4.09].entries()){
    plate(m.plaster,circle(rad+.232),soffit-.042-j*.096,.127,[circle(rad-.024)]);
  }
}

