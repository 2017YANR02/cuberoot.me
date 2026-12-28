import type { Material } from 'three';
import { length, ribbon, type Point } from './space-shanghai-block';
import { signs, stretch, type Site } from './space-shanghai-qiantan-taikoo-kit';

// The flight and both handrails follow the same profile. Comb plates meet
// the upper floor flush. Each tread is a standing surface in BundWalk.
export function flight(k:Site,a:Point,b:Point,base:number,top:number,w:number) {
  const {m,beam,g}=k;
  const f=stretch(a,b),l=length(a,b),n=Math.ceil((top-base)/.172);
  const rise=(top-base)/n,run=l/n;
  for(let i=0;i<n;i++){
    const x=run*(i+.5)-l/2,y=base+(i+1)*rise;
    const left=x-run/2,right=x+run/2;
    const across=(u:number,h:number)=>[f(u,h,-w/2),f(u,h,w/2)];
    ribbon(g,across(left,y),across(left,y-rise),m.ink);
    ribbon(g,across(left+.039,y),across(left,y),m.grey);
    ribbon(g,across(right,y),across(left+.039,y),m.ink);
  }
  const slope=(x:number,o:number,h:number)=>f(l*(x-.5),base+(top-base)*x+h*(base===0&&x===0&&h<0?.28:1),o);
  const edge=(o:number,h:number)=>[slope(0,o,h),slope(1,o,h)];
  for(const s of signs){
    const d=w*s/2,inner=d+.02*s,outer=d+.16*s;
    const side=(a:number,h:number,b:number,y:number,mat:Material)=>{
      ribbon(g,edge(a,h),edge(b,y),mat);
    };
    side(inner,.22,inner,1.05,m.glass);
    side(s>0?inner:outer,1.08,s>0?outer:inner,1.08,m.dark);
    side(outer,s>0?1.08:1.0,outer,s>0?1.0:1.08,m.dark);
    side(inner,s>0?1.0:1.08,inner,s>0?1.08:1.0,m.dark);
    side(s>0?d:outer,.23,s>0?outer:d,.23,m.grey);
    side(d,s>0?-.21:.23,d,s>0?.23:-.21,m.grey);
    side(inner+.015*s,s>0?.252:.22,inner+.015*s,s>0?.22:.252,m.night);
    side(outer,s>0?.23:-.65,outer,s>0?-.65:.23,k.wood?m.teak:m.stone);
    side(outer+.014*s,s>0?-.5:-.57,outer+.014*s,s>0?-.57:-.5,m.night);
    for(const t of [0,1]){
      const x=l*(t-.5), y=t?top:base;
      beam(f,x,y+.596,d+.085*s,.136,.968,.15,m.dark);
      beam(f,x+(t-.5)*.37,y+.062,d+.085*s,.48,.13,.15,m.grey);
    }
  }
  ribbon(g,edge(w/2+.16,-.65),edge(-w/2-.16,-.65),m.ink);
}
