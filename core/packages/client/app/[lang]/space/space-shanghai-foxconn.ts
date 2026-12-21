import { front, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { NorthPalette } from './space-shanghai-north-surfaces';
import type { Lift } from './space-shanghai-loft';

// The outer folds are at +/-150 mm around the nominal square. The inner
// window wall is straight, 450 mm behind that square, leaving a ventilated
// cavity of 300 to 600 mm. The four recessed strips stay single glazed.
export function foxconnInner(m:NorthPalette,lifts:Lift[]) {
  const floor=lifts.find(q=>q.id==='fox-floor-05')!;
  const corners=floor.base.filter((_,i)=>i%33===0) as Plan;
  const lining=m.skin('fxInner').surface;
  const frame=m.hardware(0x778993);
  const slab=m.hardware(0x39474e);
  for (const [i,a] of corners.entries()) {
    const b=corners[(i+1)%4];
    const f=front(b,a);
    const lo=i===3?21.35:8.6;
    for(const sign of [-1,1]){
      const left=sign<0?-22.4:2.8;
      const right=left+19.6;
      const seed=i*32+left/1.4+16;
      // The two banks meet a dark central reveal instead of crossing it.
      for(let j=0;j<14;j++){
        const u=left+j*1.4;
        frame.strut(f(u,lo,-.432),f(u,93.6,-.432),.061);
      }
      for(let h=lo;h<93.59;h+=4.25){
        const v=Math.round((h-8.6)/4.25)+2;
        sheet(lining,f,h,h+4.25,left,right,-.45,seed,v,seed+14,v+1);
        slab.strut(f(left,h+.043,-.366),f(right,h+.043,-.366),.342,4,.254);
        frame.strut(f(left,h+.177,-.378),f(right,h+.177,-.378),.312,4,.056);
        // Anchor each mullion to its own floor. These short brackets are
        // visible from below through the triangular air gap.
        for(let j=1;j<14;j+=2){
          const u=left+j*1.4;
          frame.strut(f(u,h+.233,-.417),f(u,h+.233,-.118),.061,4,.071);
        }
      }
      const edge=sign*22.4;
      slab.strut(f(edge,lo,-.261),f(edge,93.6,-.261),.381);
    }
  }
}
