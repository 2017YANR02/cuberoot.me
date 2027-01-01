import { between, length, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ExpoStair } from './space-shanghai-banks31-jiangnan-deck-plan';
import { deckTop, gate, halfDeck, position, rim, type DeckKit } from './space-shanghai-banks31-jiangnan-deck-kit';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// The steps have closed risers, a sloping soffit and level platforms.
// End the last flight square to its direction, before turning on the
// upper landing. A miter across that flight would skew the final steps.
export function stairEdges(stair:ExpoStair) {
  const { points,side }=stair;
  const straight = points.slice(0, 6);
  const last = points.length - 1;
  return function edge(i: number, d: number): Point {
    if (i < straight.length) return offsetPoint(straight, i, d);
    if (i < last) return offsetPoint(points, i, d);
    if (!side) return rim(0, d);
    return rim(gate(stair, d), halfDeck * side);
  };
}
export function staircase(k: DeckKit, stair: ExpoStair) {
  const { width, points, elevations } = stair;
  const w = width / 2, last=points.length-1;
  const edge=stairEdges(stair);
  const y = (i: number) => elevations[i] + .65;
  for (let i = 1; i < points.length; i++) {
    const lo = y(i - 1), hi = y(i), rise = hi - lo;
    const run = length(points[i-1],points[i]);
    const count = rise > .1 ? 12 : 1;
    const p = (t: number, d: number, h: number) => position(between(edge(i - 1, d), edge(i, d), t), h);
    const low = (t: number) => lo - .48 + t * rise;
    k.soffit.quad(p(0, -w, low(0)), p(1, -w, low(1)), p(1, w, low(1)), p(0, w, low(0)));
    for (let j = 0; j < count; j++) {
      const a = j / count, b = (j + 1) / count;
      const base = lo + rise * a, top = lo + rise * b;
      if (count > 1) {
        // At eye level the upper two flights present only their risers.
        // Wrap the nosing around each leading edge so that its bevel,
        // shadow and pale fascia remain readable from the lower plaza.
        function band(m:Members,from:number,low:number,to:number,high:number) {
          const l=a+from/run,r=a+to/run;
          m.quad(p(l,-w,low),p(l,w,low),p(r,w,high),p(r,-w,high));
        }
        band(k.joint,0,base,0,base+.021);
        band(k.paving,0,base+.021,0,top-.069);
        band(k.joint,0,top-.069,-.023,top-.057);
        band(k.pier,-.023,top-.057,-.023,top-.017);
        band(k.tube,-.023,top-.017,0,top);
        band(k.joint,0,top,.047,top);
        const end=j===0||j===count-1;
        if(end)band(k.beam,.047,top,.112,top);
        band(k.stone,end ? .112 : .047,top,(b-a)*run,top);
        if(j%3===0)for(const s of signs) {
          const left=s*(w-.427),right=s*(w-.229);
          const u=Math.min(left,right),v=Math.max(left,right),t=a-.028/run;
          k.light.quad(p(t,u,top-.054),p(t,v,top-.054),p(t,v,top-.019),p(t,u,top-.019));
        }
      } else {
        k.stone.quad(p(a,-w,top),p(a,w,top),p(b,w,top),p(b,-w,top));
      }
      k.pier.quad(p(a, -w, low(a)), p(a, -w, top), p(b, -w, top), p(b, -w, low(b)));
      k.pier.quad(p(b, w, low(b)), p(b, w, top), p(a, w, top), p(a, w, low(a)));
    }
    if (i === 1) {
      k.pier.quad(p(0, -w, low(0)), p(0, w, low(0)), p(0, w, lo), p(0, -w, lo));
    }
    for (const s of signs) {
      const d = s * (w - .084);
      k.guard(edge(i - 1, d), edge(i, d), lo, hi, i === last);
      k.steel.strut(p(0, d, lo + .091), p(1, d, hi + .091), .175, 4, .236);
      const skin=s*(w+.017);
      k.beam.strut(p(0,skin,lo-.279),p(1,skin,hi-.279),.096,4,.313);
      k.steel.strut(p(0,skin,lo-.445),p(1,skin,hi-.445),.138,4,.079);
      const inside=d-s*.179;
      k.tube.strut(p(0,inside,lo+.962),p(1,inside,hi+.962),.073,6);
      k.steel.strut(p(0,d,lo+.882),p(0,inside,lo+.953),.049);
      if (count === 1) k.light.strut(p(.18, d - s * .092, lo + .128), p(.82, d - s * .092, hi + .128), .041);
    }
  }
  // Tread markings do not cross the level space at the head of each stair.
  const a = position(edge(last, -w + .085), deckTop + .01);
  const b = position(edge(last, w - .085), deckTop + .01);
  k.joint.strut(a, b, .123, 4, .023);
}
