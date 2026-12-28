import { DoubleSide, ShapeUtils, Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { anchor, local } from './space-shanghai-ocean-aquarium-layout';

export function aquariumKit(name:string,lots:Lot,material:MaterialFactory,font:Font) {
  const site=block(name,anchor,lots,material);
  const bindings:Members[]=[];
  function mat(id:string,color:number,metal:number,rough:number,glow:number) {
    const m=site.finish(id,color,metal,rough,glow);
    m.side=DoubleSide;
    const batch=new Members(site.g,m);
    bindings.push(batch);
    return batch;
  }
  // Enamel trim, non-slip carpet, rubber belt, braided wire handrails.
  // The deep water uses a sequence of solid backgrounds at different
  // depths, seen only through one layer of the existing clear glass.
  const m={
    navy:mat('indigo enamel',0x10233c,.08,.63,.24),
    belt:mat('rubber',0x19252e,.02,.51,.17),
    slate:mat('slate carpet',0x505f75,.01,.88,.21),
    tread:mat('nonslip tread',0x8aa4b4,.23,.53,.26),
    steel:mat('brushed steel',0xa4c2cf,.67,.33,.18),
    wood:mat('teak seating',0xb67946,.04,.51,.33),
    warm:mat('porcelain',0xe0d4b9,.03,.62,.29),
    stripe:mat('safety yellow',0xf1b845,.11,.51,.64),
    cyan:mat('opalescent light',0x85ebff,.09,.26,1.32),
    pearl:mat('milk glass',0xf6fbef,.05,.32,1.13),
    deep:mat('ocean depths',0x073264,.06,.75,.75),
    water:mat('lagoon blue',0x056699,.04,.59,.92),
    surf:mat('pool light',0x15a7bd,.07,.52,.99),
    blue:mat('tank blue',0x174698,.04,.43,.71),
    rock:mat('lava rock',0x3b4857,.02,.87,.23),
    stone:mat('reef rock',0x746d6a,.02,.91,.34),
    rust:mat('red coral',0xce623f,.03,.72,.56),
    gold:mat('yellow tang',0xecc557,.05,.61,.72),
    grass:mat('kelp',0x439273,.02,.84,.36),
    shark:mat('grey shark',0x537889,.13,.52,.43),
    silver:mat('silver scales',0xb4e0df,.31,.34,.66),
    fin:mat('indigo fin',0x285680,.19,.56,.53),
    glass:mat('clear acrylic',0x8fd6e7,.26,.16,.001),
  };
  regentGlass(m.glass.material);
  const label=(text:string,f:Face,at:Vec3,w:number,h:number,batch=m.pearl)=>
    wordmark(site.g,f,font,text,at,w,h,batch.material,{depth:.015,weight:0,curveSegments:2});
  const finish=()=>{
    for(const q of bindings)q.flush();
    return site.group();
  };
  return {m,label,finish};
}
export type Kit=ReturnType<typeof aquariumKit>;
export type Surface=Members;
export type Station=(along:number,y:number,side?:number)=>Vec3;
export const tau=2*Math.PI;
export const at:Station=(x,y,z=0)=>local(x,y,z);
export const pt=([x,z]:Point,y:number)=>local(x,y,z);
export function frame(x:number,z:number,yaw=0):Station {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return (u,y,v=0)=>local(x+c*u-s*v,y,z+s*u+c*v);
}
export function span(a:Point,b:Point) {
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return {len,f:frame(a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]))};
}

// Upward winding matters to BundWalk even on a two-sided finish.
export function deck(q:Surface,f:Station,a:number,b:number,l:number,r:number,h:number,end=h) {
  q.quad(f(a,h,l),f(a,h,r),f(b,end,r),f(b,end,l),a,l,b,r);
}
export function wall(q:Surface,f:Station,a:number,b:number,d:number,h:number,t:number) {
  q.quad(f(a,h,d),f(a,t,d),f(b,t,d),f(b,h,d),a,h,b,t);
}
export function box(q:Surface,f:Station,x:number,y:number,z:number,w:number,h:number,d:number) {
  const a=x-w*.5,b=x+w*.5,l=z-d*.5,r=z+d*.5,lo=y-h*.5,hi=y+h*.5;
  const p=f(a,lo,l),s=f(a,lo,r),t=f(b,lo,r),u=f(b,lo,l);
  const A=f(a,hi,l),B=f(a,hi,r),C=f(b,hi,r),D=f(b,hi,l);
  q.quad(A,B,C,D,0,0,w,d);q.quad(p,u,t,s,0,0,d,w);
  q.quad(p,A,D,u,0,0,w,h);q.quad(s,t,C,B,0,0,d,h);
  q.quad(p,s,B,A,0,0,d,h);q.quad(u,D,C,t,0,0,d,h);
}
export function sheet(q:Surface,ring:Plan,y:number,holes:Plan[]=[],up=true){
  const points=ring.concat(...holes);
  const contour=(a:Plan)=>a.map(p=>new Vector2(...p));
  for(const [i,j,k] of ShapeUtils.triangulateShape(contour(ring),holes.map(contour))){
    const a=points[i],b=points[j],c=points[k];
    const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(cross)<.000001)continue;
    const [d,e]=(cross>0)===up?[c,b]:[b,c];
    q.triangle(pt(a,y),pt(d,y),pt(e,y),a[0],a[1],d[0],d[1],e[0],e[1]);
  }
}
export function edge(q:Surface,points:Plan,y:number,top:number,closed=false){
  for(let i=0;i<points.length-(closed?0:1);i++){
    const a=points[i],b=points[(i+1)%points.length];
    q.quad(pt(a,y),pt(a,top),pt(b,top),pt(b,y),0,y,Math.hypot(b[0]-a[0],b[1]-a[1]),top);
  }
}
export function disk(q:Surface,f:Station,u:number,y:number,v:number,r:number,n=12,depth=r) {
  const c=f(u,y,v);
  const rim=(a:number)=>f(u+r*Math.cos(a),y,v+depth*Math.sin(a));
  for(let j=0;j<n;j++)q.triangle(c,rim((j+1)*tau/n),rim(j*tau/n));
}
export function column(q:Surface,f:Station,u:number,v:number,base:number,top:number,r:number,n=12,end=r) {
  const rim=(a:number,y:number,x:number)=>f(u+x*Math.cos(a),y,v+x*Math.sin(a));
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n;
    q.quad(rim(a,base,r),rim(a,top,end),rim(b,top,end),rim(b,base,r));
  }
}
export function line(q:Surface,points:Plan,height:number,t:number,round=4) {
  q.chain(points.map(p=>pt(p,height)),t,round);
}
export function arc(x:number,z:number,r:number,a:number,b:number,n:number):Plan {
  return Array.from({length:n+1},(_,i)=>{
    const t=a+(b-a)*i/n;
    return [x+r*Math.cos(t),z+r*Math.sin(t)];
  });
}
