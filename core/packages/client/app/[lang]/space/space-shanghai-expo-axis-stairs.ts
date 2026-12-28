import type { Vec3 } from './space-state';
import { concourse, grade, lift, lower, promenade, rect } from './space-shanghai-expo-axis-kit';
import { flightLength, stairwell, wayThrough, type Gallery } from './space-shanghai-expo-axis-gallery';

// Opposite flights meet at a through landing. A staircase and a pair
// of static escalators each have their own stringer and handrail.
export function bank(k:Gallery,i:number,y:number) {
  const {m}=k;
  const n=wayThrough[i], [[l],[r]]=stairwell(i,y);
  const up=y===grade?-1:1;
  const z0=up===1?n:n+flightLength, base=y===promenade?grade:y===grade?concourse:lower;
  const x=(l+r)/2;
  const span=flightLength, rise=y-base, steps=36, landing=1.36;
  const depth=(span-landing)/steps, dy=rise/steps;
  const z=(a:number)=>z0+up*a;
  const start=x-1.68, end=x+1.68;
  const at=(u:number,v:number,q:number):Vec3=>[u,v,z(q)];
  const floor=(u:number,w:number,a:number,b:number,v:number)=>{
    if(up<0) [u,w]=[w,u];
    m.tile.quad(at(u,v,a),at(u,v,b),at(w,v,b),at(w,v,a),u,a,w,b);
    m.bronze.quad(at(u,v+.003,a),at(u,v+.003,a+.029),at(w,v+.003,a+.029),at(w,v+.003,a));
  };
  // Leave a continuous standing surface between the two straight runs.
  for (let j=0;j<steps;j++) {
    const gap=j<steps/2?0:landing;
    const v=base+(j+1)*dy, a=j*depth+gap;
    floor(start,end,a,a+depth,v);
    m.dark.quad(at(start,v-dy,a),at(start,v,a),at(end,v,a),at(end,v-dy,a));
    if (j===steps/2-1) floor(start,end,a+depth,a+depth+landing,v);
  }
  for (const d of [-1,1]) {
    const u=x+d*1.671, outer=x+d*3.188;
    const stringer:Vec3[]=[
      at(u,base,0),at(u,base+rise*.5,depth*steps/2),
      at(u,base+rise*.5,depth*steps/2+landing),at(u,y,span),
    ];
    for (let j=1;j<stringer.length;j++) {
      const a=stringer[j-1],b=stringer[j];
      m.trim.quad(lift(a,-.41),lift(a,.16),lift(b,.16),lift(b,-.41));
      m.metal.strut(lift(a,1.038),lift(b,1.038),.074);
      m.glass.quad(lift(a,.154),lift(a,1.034),lift(b,1.034),lift(b,.154));
      if (d<0) {
        const p:Vec3=[end,a[1]-.391,a[2]], q:Vec3=[end,b[1]-.391,b[2]];
        m.pearl.quad(lift(a,-.391),lift(b,-.391),q,p);
      }
    }
    const lo=x+d*1.82, hi=x+d*3.021;
    const u0=up*d>0?lo:hi,u1=up*d>0?hi:lo;
    const feet=at(lo,base,0), head=at(lo,y,span);
    const back=at(hi,base,0), front=at(hi,y,span);
    m.trim.quad(lift(feet,-.45),lift(head,-.45),lift(front,-.45),lift(back,-.45));
    for (let step=0;step<steps;step++) {
      const a=step*span/steps,b=(step+1)*span/steps, floorY=base+(step+1)*dy;
      m.dark.quad(at(u0,floorY,a),at(u0,floorY,b),at(u1,floorY,b),at(u1,floorY,a));
      m.metal.quad(at(lo,floorY-dy,a),at(lo,floorY,a),at(hi,floorY,a),at(hi,floorY-dy,a));
    }
    for (const t of [lo,hi]) {
      const a=at(t,base,0),b=at(t,y,span);
      m.trim.quad(lift(a,-.464),lift(a,.25),lift(b,.25),lift(b,-.464));
      m.glass.quad(lift(a,.226),lift(a,1.063),lift(b,1.063),lift(b,.226));
      m.warm.strut(lift(a,.25),lift(b,.25),.039);
      m.metal.chain([lift(a,.22),at(t,base+.627,-.253),lift(a,1.083),lift(b,1.083),
        at(t,y+.62,span+.253),lift(b,.24)],.104);
    }
    k.guard(at(outer,y,0),at(outer,y,span));
    rect(m.trim,outer,y+.57,z0,.09,1.14,.062);
    rect(m.trim,outer,y+.57,z(span),.09,1.14,.062);
  }
  // At the high floor, close just the end where the stairs disappear
  // below it. The opposite end stays clear at head and shoulder height.
  k.guard(at(l,y,0),at(r,y,0));
}
