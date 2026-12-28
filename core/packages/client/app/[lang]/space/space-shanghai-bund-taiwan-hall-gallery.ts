import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, axis, both, counter, deck, end, gallery, pitch, tau, turn, type Hall } from './space-shanghai-bund-taiwan-hall-kit';
import { stairFront, stairRear, stairStart, stairWest } from './space-shanghai-bund-taiwan-hall-structure';

// Eight pierced wedges on either side of the central relief panel. The
// spokes have a front, a reverse and two real returns through the grille.
function medallion(k: Hall, f: Face, y: number, r: number, carved: boolean) {
  const { m, parts, panel, disc } = k;
  const v = (a: number, u: number, b: number, d: number) =>
    f(u * Math.cos(a) - b * Math.sin(a), y + u * Math.sin(a) + b * Math.cos(a), d);
  const batch = parts(m.marble);
  if (carved) panel(f, 0, y, 0, 2*r + .029, 2*r + .024, .118, m.relief);
  for (let i = 0; i < 8; ++i) {
    const a = i * tau / 8;
    if (carved) {
      const tip = v(a, r * .98, 0, .102), base = v(a, .062, 0, .113);
      const left = v(a, .177, -.062, .064), right = v(a, .177, .062, .064);
      const mid = v(a, .187, 0, .137);
      batch.triangle(base, left, mid);
      batch.triangle(left, tip, mid);
      batch.triangle(mid, tip, right);
      batch.triangle(right, base, mid);
      continue;
    }
    const outer = (i%2 ? Math.SQRT2 * r - .017 : r + .009);
    const edge = (sign: number, u: number): Vec3[] =>
      [.077, outer].map(x => v(a, x, sign * (x < .08 ? .032 : .042), u));
    const [p,q] = edge(-1, .059), [t,s] = edge(1, .059);
    const [a0,b0] = edge(-1, -.059), [d0,c0] = edge(1, -.059);
    batch.quad(p, q, s, t);
    batch.quad(d0, c0, b0, a0);
    batch.quad(a0, b0, q, p);
    batch.quad(t, s, c0, d0);
  }
  const h = carved ? .135 : .069;
  for (const s of both) {
    const face = s === 1 ? f : turn(f, 0, 0, Math.PI);
    disc(face, 0, y, h, .092, m.marble, 10);
    disc(face, 0, y, h+.009, .059, m.relief, 9);
    disc(face, 0, y, h+.014, .039, m.white, 8);
  }
  k.bar(f(0,y,-h), f(0,y,h), .181, m.relief, 10);
}

function balustrade(k: Hall, f: Face, length: number, count: number) {
  const { m, panel, sheet } = k;
  const space = length / count;
  panel(f, 0, deck + .061, 0, length, .118, .248, m.marble);
  panel(f, 0, deck + .738, 0, length, .104, .233, m.marble);
  panel(f, 0, deck + .814, 0, length + .014, .067, .272, m.nero);
  panel(f, 0, deck + .865, 0, length + .008, .046, .254, m.ebony);
  for (let j = 0; j <= count; j++) {
    const x = j * space - length / 2;
    panel(f, x, deck + .402, 0, space - .536, .573, .165, m.marble);
    if (j === count) break;
    medallion(k, turn(f, x + space / 2, 0), deck + .403, .277, j === (count - 1) / 2);
  }
  // A slim square key below the polished rail fascia.
  for (let i = 0; i < count * 4; i++) {
    const a = ((i + .5) / (count * 4) - .5) * length, y = deck - .143;
    sheet(f, a, y + .034, .218, .119, .013, m.relief);
    sheet(f, a - .052, y, .218, .014, .071, m.relief);
    sheet(f, a - .015, y - .031, .218, .086, .014, m.relief);
    sheet(f, a + .021, y - .011, .218, .014, .047, m.relief);
  }
}

function stairs(k: Hall) {
  const { box, m, parts, bar } = k;
  const run = 3.012, landing = stairStart + run, middle = (stairRear + stairFront) / 2;
  const steps = 13, rise = deck / (steps * 2), going = run / steps;
  const midY = rise * steps;
  // Each stone top is separate from the riser, so the route through
  // the landing has no inclined collision plane over the nosings.
  function flight(x: number, y: number, z0: number, z1: number, dir: number) {
    for (let i = 0; i < steps; i++) {
      const v = y + rise * (i+1);
      const a = x + dir * going * i, b = a + dir * going;
      const lo = Math.min(a,b), hi = Math.max(a,b);
      parts(m.marble).quad([lo,v,z0], [lo,v,z1], [hi,v,z1], [hi,v,z0]);
      const p = dir > 0 ? z0 : z1, q = dir > 0 ? z1 : z0;
      parts(m.relief).quad([a,v-rise,p], [a,v-rise,q], [a,v,q], [a,v,p]);
      box(a + .024*dir, v + .001, (z0+z1)/2, .019, .004, z1-z0-.057, m.nero);
    }
    const x0 = dir > 0 ? x : x - run, x1 = x0 + run;
    const y0 = y + (dir > 0 ? 0 : midY), y1 = y0 + midY * dir;
    parts(m.relief).quad([x0,y0-.142,z0], [x1,y1-.142,z0], [x1,y1-.142,z1], [x0,y0-.142,z1]);
    for (const z of [z0, z1]) {
      const face = z === z0 ? [x0,y0,x1,y1] : [x1,y1,x0,y0];
      const [a,u,b,v] = face;
      parts(m.marble).quad([a,u-.155,z],[a,u+.862,z],[b,v+.862,z],[b,v-.155,z]);
      // Keep a solid parapet from the stair as well as from the hall.
      const inner = z + (z === z0 ? .037 : -.037);
      parts(m.marble).quad([a,u-.143,inner],[b,v-.143,inner],[b,v+.861,inner],[a,u+.861,inner]);
      parts(m.relief).quad([a,u+.862,z],[a,u+.862,inner],[b,v+.862,inner],[b,v+.862,z]);
      bar([x0,y0+.933,z], [x1,y1+.933,z], .097, m.nero, 4, .108);
      bar([x0,y0+.854,z], [x1,y1+.854,z], .108, m.ebony, 4, .087);
      for (const [x,y] of [[x0,y0],[x1,y1]]) box(x,y+.487,z,.102,.972,.111,m.nero);
    }
  }
  flight(stairStart, 0, stairFront + .07, middle - .066, 1);
  flight(landing, midY, middle + .066, stairRear - .069, -1);
  box((stairWest + landing) / 2, midY - .122, middle, stairWest - landing, .244, stairRear - stairFront, m.marble);
  for (const z of [stairFront + .07, stairRear - .069]) {
    box((stairWest + landing)/2, midY+.405, z, stairWest - landing, .894, .095, m.marble);
    box((stairWest + landing)/2, midY+.9, z, stairWest - landing, .143, .121, m.nero);
  }
  box(stairWest - .034, midY+.433, middle, .101, .922, stairRear - stairFront, m.marble);
  box(stairWest - .034, midY+.925, middle, .138, .095, stairRear - stairFront, m.nero);

  // Continuous stone balustrade seen above the four lounge chairs.
  const f = at(stairStart, stairFront + .013, Math.PI);
  const skin = (a: number, b: number, h: number, l: number, z: number) =>
    parts(m.marble).quad(f(-a,0,z), f(-b,0,z), f(-b,l,z), f(-a,h,z));
  skin(run, 0, midY+.847, .847, 0);
  skin(stairWest - stairStart, run, midY+.847, midY+.847, 0);
  parts(m.nero).quad(f(-run+.115,midY-.013,.008),f(-.112,.067,.008),
    f(-.112,.327,.008),f(-run+.115,midY+.247,.008));
  const h = deck+.941;
  function guard(x0:number,z0:number,x1:number,z1:number) {
    bar([x0,h,z0],[x1,h,z1],.074,m.nero,6);
    bar([x0,deck+.092,z0],[x1,deck+.092,z1],.073,m.rim);
    const n = Math.ceil(Math.hypot(x1-x0,z1-z0)/.164);
    for (let i=0;i<n;i++) {
      const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;
      bar([x,deck-.042,z], [x,h,z], i%5 ? .022 : .048, m.rim);
    }
  }
  guard(stairStart,middle-.079,stairStart,stairFront);
  guard(stairStart,stairFront,stairWest,stairFront);
  guard(stairWest,stairFront,stairWest,stairRear);
  guard(stairWest,stairRear,stairStart,stairRear);
}

export function galleryStair(k: Hall) {
  stairs(k);
  const a = k.jamb(gallery), b = axis[0] - pitch / 2 - .283;
  balustrade(k, at((a + b) / 2, gallery, Math.PI), b - a, 5);
  for (const x of axis) balustrade(k, at(x, gallery, Math.PI), pitch - .566, 7);
  // The stepped west end is visible down the long axis, above the clock.
  const mid = (counter + gallery) / 2;
  balustrade(k, at(end - .305, mid, Math.PI/2), gallery - counter - .558, 5);
  k.box(end-.134, deck-.312, mid, .379, .581, gallery-counter, k.m.marble);
  k.box(end-.054, 5.759, mid, .086, 2.473, gallery-counter-.777, k.m.ebony);
  for (let i=0; i<4; i++) {
    k.box(end-.102, 5.769, mid+(i-1.5)*.819, .016, 2.291, .77, k.m.walnut);
  }
}
