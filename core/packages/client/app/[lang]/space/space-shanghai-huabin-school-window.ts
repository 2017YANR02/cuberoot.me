import { counterclockwise, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// When the distant mesh removes narrow jambs it must see masonry
// behind the window, even on the rounded end of the west wing.
export function schoolCore(plan:Plan) {
  const ring=counterclockwise(plan);
  const chain=[ring[ring.length-1],...ring,ring[0]];
  return ring.map((_,i)=>offsetPoint(chain,i+1,.953));
}

// A whole wall or a white panel behind the panes punches through the
// glass in oblique views from 200 m away. Join four splayed reveals
// directly to each pane. The caller supplies only the solid wall strips.
export function schoolWindow(f:Face,frame:Members,glass:Members,
  l:number,r:number,b:number,t:number,columns:number,rows:number,seed=0) {
  const x=.093,y=.102,z=-.116;
  const a=l+x,u=r-x,v=b+y,h=t-y;
  frame.quad(f(l,b),f(a,v,z),f(a,h,z),f(l,t));
  frame.quad(f(r,b),f(r,t),f(u,h,z),f(u,v,z));
  frame.quad(f(l,b),f(r,b),f(u,v,z),f(a,v,z));
  frame.quad(f(a,h,z),f(u,h,z),f(r,t),f(l,t));
  sheet(glass,f,v,h,a,u,z,seed,0,seed+columns,rows);
}

// Clip long window strips at perpendicular classroom wings. Sample the
// plane just outside this wall so an edge shared by two wings counts.
export function schoolJunctions(f:Face,width:number,others:Plan[]) {
  const [x,,z]=f(0,0,.01),[u,,v]=f(1,0,.01);
  const c=u-x,s=v-z;
  const crossings:[number,number][]=[];
  for(const plan of others){
    const projected=plan.map(([a,b])=>[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s]);
    const cuts:number[]=[];
    projected.forEach(([l,t],i)=>{
      const [r,h]=projected[(i+1)%plan.length];
      if((t>0)!==(h>0))cuts.push(l+t*(r-l)/(t-h));
    });
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i+=2) {
      const a=Math.max(-width/2,cuts[i-1]),b=Math.min(width/2,cuts[i]);
      if(b-a>.001)crossings.push([a,b]);
    }
  }
  return crossings.sort((a,b)=>a[0]-b[0]);
}

