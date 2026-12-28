import { DoubleSide, Mesh } from 'three';
import { block, front, length, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { eastWall, frontWall, hallY, pair, podiumTop, rectPlan, retail } from './space-shanghai-qiantan-sk-kit';
import { Members } from './space-shanghai-tower-members';

// Read the upper transoms and projecting returns from the Youcheng Road
// elevation. The thickness and finish of the aluminium folds are estimates.
// https://www.sk.com.cn/images/shanghai/sk-07.jpg
// https://www.lezubangong.com/uploads/20240919/e309dffd88ee4ef4c11cf8979e63112e.png
type Paint = { pearl: Members; steel: Members; opal: Members };

function curtainCaps(f: Face, w: number, post: number, {pearl,steel}: Paint) {
  const count = Math.round(w/3.82), pitch = w/count;
  const foot = 5.565, knee = 7.461, head = podiumTop-.364;
  for (let i=0; i<count; i++) {
    const x = -w/2+i*pitch;
    const a = i===0 ? .414 : .063, b = i===count-1 ? .414 : .063;
    // Recess both rails behind the continuous white uprights. The two
    // outer ends stop at the corner wrap instead of crossing the return.
    for (const h of [11.94,15.61]) {
      const rail = (m: Members,y: number,d: number,z: number,t: number) =>
        m.quad(f(x+a,y,d),f(x+pitch-b,y,d),f(x+pitch-b,z,t),f(x+a,z,t));
      rail(steel,h-.058,-.201,h-.043,-.145);
      rail(pearl,h-.043,-.145,h+.046,-.145);
    }
    if (!i) continue;
    // The lower rib leans out to the existing sloping sheet and narrows
    // into the stainless sill. Leave the actual triangular plates exposed.
    const crown = (s: number,h: number) => f(x+s*.137,h,-.033);
    const toe = (s: number) => f(x+s*.105,foot,.181);
    for (const s of pair) {
      pearl.quad(f(x+s*.063,knee,-.139),crown(s,knee),crown(s,head),f(x+s*.063,head,-.139));
      steel.quad(f(x+s*.065,foot,.104),toe(s),crown(s,knee),f(x+s*.063,knee,-.139));
    }
    pearl.quad(crown(-1,knee),crown(1,knee),crown(1,head),crown(-1,head));
    pearl.quad(toe(-1),toe(1),crown(1,knee),crown(-1,knee));
    steel.quad(toe(-1),f(x-.083,foot,.1385),f(x+.083,foot,.1385),toe(1));
    const edge = (t: number,outer: boolean) =>
      f(x+pitch*.455*(1-t),5.543+1.918*t,outer ? .038-.322*t : -.345*t);
    const lo = (foot-5.543)/1.918, hi = 1-.066/(pitch*.455);
    steel.quad(edge(lo,true),edge(lo,false),edge(hi,false),edge(hi,true));
  }
  for (const s of pair) {
    const corner = (u: number,d: number,h: number) => f(s*(w/2-u),h,d);
    const wrap = (m: Members,u: number,d: number,v: number,t: number) =>
      m.quad(corner(u,d,knee),corner(v,t,knee),corner(v,t,head),corner(u,d,head));
    wrap(pearl,post,.099,.375,.072);
    wrap(pearl,.375,.072,.414,-.022);
    wrap(steel,.414,-.022,.414,-.201);
  }
}

function eaves(f: Face, w: number, frames: Paint, south: boolean) {
  const {pearl,steel,opal} = frames;
  // A mitred lower fold on the retail canopy. Interrupt the strip at
  // the two sides of the deeper existing drop-off canopy.
  const middle = (retail.west+retail.east)/2;
  const halves = south ? [[-w/2,-6.425-middle],[16.425-middle,w/2]] : [[-w/2,w/2]];
  for (const [left,right] of halves) {
    const fold = (m: Members,h: number,d: number,y: number,t: number) => {
      const l = (h: number,d: number) => f(left===-w/2 ? left-d : left,h,d);
      const r = (h: number,d: number) => f(right===w/2 ? right+d : right,h,d);
      m.quad(l(h,d),l(y,t),r(y,t),r(h,d));
    };
    const l = left===-w/2 ? left+.322 : left;
    const r = right===w/2 ? right-.322 : right;
    steel.quad(f(l,4.658,-.114),f(l,4.672,.004),f(r,4.672,.004),f(r,4.658,-.114));
    fold(steel,4.672,.004,4.688,.129);
    fold(pearl,4.688,.129,4.527,.157);
    fold(pearl,4.527,.157,4.483,.118);
    fold(opal,4.483,.118,4.483,.037);
    fold(steel,4.483,.037,4.493,-.077);
  }
}

// The wide fascia breaks into eighteen sheets in the photograph taken
// across the cascade. Extend only the missing lower lip. Keep the strip
// light under the existing blades open to the pavement.
function arrival({steel}: Paint) {
  const half = 22.861/2, l = 5-half, r = 5+half, top = 4.5945;
  const profile: Point[] = [[top,31.573],[4.333,31.573],[4.294,31.541],[4.294,31.49],[top,31.483]];
  for (let i=1; i<profile.length; i++) {
    const [y,d] = profile[i-1], [h,t] = profile[i];
    steel.quad([l,y,d],[l,h,t],[r,h,t],[r,y,d]);
  }
  for (const u of [l,r]) {
    for (let i=1; i<profile.length-1; i++) {
      steel.triangle([u,...profile[0]],[u,...profile[i]],[u,...profile[i+1]]);
    }
  }
  for (let i=1; i<18; i++) {
    const u = l+i*2*half/18;
    for (const sign of pair) {
      const x = u+sign*.016;
      steel.quad([x,4.333,31.573],[x,5.1335,31.573],[u,5.1335,31.599],[u,4.333,31.599]);
    }
  }
}

function shopDoors(a: Point, b: Point, {pearl,steel}: Paint) {
  const f=front(a,b), w=length(a,b), count=Math.round(w/2.248);
  for (let i=2; i<count; i+=7) {
    const mid=w*((i+.5)/count-.5);
    for (const s of pair) {
      // Join the existing vertical grips back to the glass.
      for (const y of [.72,2.06]) {
        steel.strut(f(mid+s*.083,y),f(mid+s*.083,y,.1815),.032);
      }
      const frame = (u: number,y: number,d: number) => f(mid+s*u,y,d);
      pearl.quad(frame(.848,.149,.197),frame(.906,.149,.251),
        frame(.906,3.161,.251),frame(.848,3.161,.197));
      steel.quad(frame(.906,.149,.251),frame(.9145,.149,.196),
        frame(.9145,3.161,.196),frame(.906,3.161,.251));
    }
    steel.quad(f(mid-.892,3.161,.197),f(mid+.892,3.161,.197),f(mid+.892,3.161,.251),f(mid-.892,3.161,.251));
    pearl.quad(f(mid-.906,3.161,.251),f(mid+.906,3.161,.251),f(mid+.906,3.209,.164),f(mid-.906,3.209,.164));
  }
}

export const qiantanSkDetails: ShanghaiSite = {
  key: 'qiantanSkDetails', ways: [], requires: [730921135],
  build(lots,material) {
    const [,sw,se] = lots.get('way/730921135')!.points;
    const angle = Math.atan2(se[1]-sw[1],se[0]-sw[0]);
    const centre: Point = [Math.fround((sw[0]+se[0]+se[1]-sw[1])/2),Math.fround((sw[1]+se[1]-se[0]+sw[0])/2)];
    const {g,finish,group} = block('SK retail canopy',centre,lots,material);
    const paint = {
      pearl: new Members(g,finish('Pearl pressure caps',0xe9e8e3,.246,.369,.165)),
      steel: new Members(g,finish('Satin steel returns',0xaab0b2,.606,.241,.122)),
      opal: new Members(g,finish('Recessed canopy wash',0xfff6e6,.069,.38,.83)),
    };
    const {west:w,east:e,north:n,south:s} = retail;
    const ring = rectPlan(w,e,n,s), shops = rectPlan(w+1.14,eastWall,n+1.19,frontWall);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4, f = front(ring[i],ring[j]), span = length(ring[i],ring[j]);
      curtainCaps(f,span,i%2 ? .1595 : .159,paint);
      eaves(f,span,paint,i===2);
      shopDoors(i===2 ? [-21.845,frontWall] : shops[i],i===1 ? [eastWall,-8.34] : shops[j],paint);
    }
    arrival(paint);
    for (const part of Object.values(paint)) {
      part.material.side = DoubleSide;
      part.flush(geo=>geo.rotateY(-angle).translate(0,hallY,0));
    }
    const result = group();
    for (const mesh of result.children) {
      if (mesh instanceof Mesh && mesh.material===paint.opal.material) mesh.castShadow = false;
    }
    return result;
  },
};
