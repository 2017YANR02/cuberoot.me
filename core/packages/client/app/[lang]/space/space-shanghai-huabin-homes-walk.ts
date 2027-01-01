import type { Plan } from './space-shanghai-block';
import {
  huabinCore, huabinFootprint, huabinFootprints, huabinGardenBalconies, huabinHouses, huabinOuterBalcony,
  huabinPlan, huabinReach, huabinRoomRun, type HuabinHouse, type HuabinSpan,
} from './space-shanghai-huabin-homes-plan';

// Walkers already have a 32 cm wide footprint. Keep the contact line
// just inside the posts, leaving the projecting sill clear of the eye.
const bay=huabinReach.bay+huabinReach.glass-.073;
const closed=huabinReach.closed+huabinReach.rail-.127;
const open=huabinReach.open+huabinReach.rail-.127;

function groundWall(h:HuabinHouse,span:HuabinSpan,i:number,north:boolean) {
  const {kind}=h, w=span[1]-span[0];
  const {n,span:pitch}=huabinRoomRun(w,north);
  const ledges:[number,number][]=[];
  let d=0;
  if (north) {
    if (kind==='lane') d=closed;
    else if (kind!=='garden' && kind!=='court' && !huabinCore(h,i)) {
      d=bay;
      if (kind!=='tower' && n>=4) ledges.push([(2.5-n/2)*pitch,pitch*.84]);
    }
  } else if (kind==='garden') {
    d=i===0 || i===8 ? bay : i===3 || i===5 ? closed : i===4 ? .112 : 0;
    ledges.push(...huabinGardenBalconies(i));
  } else if (kind==='point' || kind==='tower' || i%2) d=closed;
  else if (kind==='twin') d=n>=4 ? closed : bay;
  else if (kind==='court' && i!==2) {
    d=bay;
    ledges.push(huabinOuterBalcony(i,w));
  } else if (n>3) ledges.push([(n/2-1.5)*pitch,pitch*.94]);
  return {d,ledges};
}

function walkingOutline(h:HuabinHouse):Plan {
  if (h.shops) return huabinFootprints[h.way];
  const {front,rear}=huabinPlan(h);
  const a=h.width/2;
  // Carry the end-wall returns around the corner. The point towers
  // have another full-height, east-facing balcony on the long return.
  const end=(x:number)=>{
    if (h.kind==='point' && Math.abs(x-a+5.3)<.001) return x+closed;
    if (Math.abs(x)!==a || h.kind==='point') return x;
    if (h.kind==='garden') return x+Math.sign(x)*closed;
    if (x<0 && (h.kind==='tower' || h.kind==='twin')) return x;
    return x+Math.sign(x)*bay;
  };
  const run=(spans:HuabinSpan[],side:number):Plan=>{
    const edge:Plan=[];
    spans.forEach((span,i)=>{
      const [l,r,z]=span, {d,ledges}=groundWall(h,span,i,side<0);
      const y=z+side*d;
      edge.push([end(l),y]);
      for (const [x,w] of ledges) {
        const u=(l+r)/2+side*x, p=u-w/2,q=u+w/2;
        edge.push([p,y],[p,z+side*open],[q,z+side*open],[q,y]);
      }
      edge.push([end(r),y]);
    });
    return edge;
  };
  return huabinFootprint(h,[...run(rear,-1),...run(front,1).reverse()]);
}

export const huabinWalkingFootprints:Record<number,Plan>=Object.fromEntries(
  huabinHouses.map(h=>[h.way,walkingOutline(h)]),
);
