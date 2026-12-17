import { Vector2, Vector3 } from 'three';
import { AOF, aolongCornerFoot, aolongEdgeFoot } from './aolongFeet';
import { F, InsertMold } from './factoryThreeCore';
import { printDial } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { block, circle, cornerAxis as C, padPlane, sheet } from './smartCore';
import { Mold, speedDimensions, turn, X, Y } from './speedMold';
import { superParts as S } from './superAolong';

// Super WeiLong V2 manual pp. 6–8. Each side of a corner has a small
// rectangular opening onto one common cam. The three side magnets
// sit farther out, behind the unbroken plastic next to the face plates.
const position = 21.65;
const wall = speedDimensions[3].cut + .31;
const height = (2 * position + wall) / Math.sqrt(3);
// Clear the inner bevel even when a raised tick crosses a window edge.
const radius = (position - wall) * Math.sqrt(2 / 3) - .39;
const U = X.clone().projectOnPlane(C).normalize().negate();
const V = C.clone().cross(U);
const step = Math.PI / 12;
const radial = (a: number) => U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V, Math.sin(a));

/** Wrap the same engraved numerals used on the centre on a shallow
 * cone. Its tangent plane is parallel to each of the three apertures. */
class DialStamp extends Mold {
  private angle = 0;
  constructor(private readonly out: Mold) { super(); }
  print(index: number) {
    this.angle = step * index;
    printDial(this, S.script, String(index % 8 + 1), 0, 0, 0, 1.13);
  }
  override vertex(p: Vector3, _n: Vector3, id: number, light: number) {
    const r = radial(this.angle + p.x / radius);
    const at = r.clone().multiplyScalar(radius + p.y / Math.sqrt(3) + .024)
      .addScaledVector(C, height + p.y * Math.sqrt(2 / 3));
    const normal = r.multiplyScalar(Math.sqrt(2 / 3)).addScaledVector(C, -1 / Math.sqrt(3));
    return this.out.vertex(at, normal, id, light);
  }
  override triangle(a: number, b: number, c: number) { this.out.triangle(a, b, c); }
}

// CN117065315B, figs. 4, 6–8. The ring turns around a fixed guide
// plate. The opposite teeth and three magnet sockets move axially.
// Approximate the paired ramps at eighths of a detent, using the same
// travel as superAolong.pose. At every stop the follower has to clear
// every tooth, including the short return ramp from 8 back to 1.
const divisions = 8;
const rise = Array.from({length: 8 * divisions}, (_, i) => (7 - camLevel(1 + i / divisions, 8)) * .115);
// At angular offset j, subtract the axial lift already supplied by
// tooth i. The greatest remaining rise is the matching underside.
const relief = rise.map((_, offset) =>
  Math.max(...rise.map((z, i) => rise[(i + offset) % rise.length] - z)));

function teeth(m: Mold, follower: boolean) {
  const id = follower ? S.stem : S.dial;
  const inner = follower ? 5.9 : 5.83, outer = follower ? 6.6 : 6.71;
  const base = follower ? 31.56 : 30.24;
  const sign = follower ? -1 : 1;
  const level = follower ? relief : rise;
  const pitch = step / divisions;
  const rim = Array.from({length: 24 * divisions}, (_, i) => radial(i * pitch));
  function ring(r: number, seat: boolean, wall = 0) {
    return rim.map((d, i) => {
      const j = i % level.length;
      const z = 30.47 + (follower ? .02 : 0) + level[j];
      const slope = (level[(j+1) % level.length] - level[(j+level.length-1) % level.length]) / (2 * pitch * r);
      const n = wall ? d.clone().multiplyScalar(wall)
        : C.clone().addScaledVector(C.clone().cross(d), -slope).normalize().multiplyScalar(sign);
      return m.vertex(d.clone().multiplyScalar(r).addScaledVector(C, seat ? base : z), n, id, wall ? .57 : .77);
    });
  }
  m.link(ring(inner, false), ring(outer, false));
  m.link(ring(inner, true, -1), ring(inner, false, -1));
  m.link(ring(outer, true, 1), ring(outer, false, 1));
}

function guides(m: Mold) {
  // The three sockets visible from the foot in the clear anniversary
  // shells (33755 and 34017) stay aligned with the side magnet seats.
  const zero = new Vector2();
  const posts = [0, 8, 16].map(i => new Vector2(4.14 * Math.cos(i * step), 4.14 * Math.sin(i * step)));
  const at = (z: number) => (p: Vector2) => C.clone().multiplyScalar(z).addScaledVector(U, p.x).addScaledVector(V, p.y);
  const inside = C.clone().negate();
  sheet(m, S.window, circle(zero, 5.18, 60), [circle(zero, 1.43, 36),
    ...posts.map(o => circle(o, .78))], at(26.12), inside, .82);
  turn(m, C, S.window, [[26.12,5.18],[26.27,5.34],[26.58,5.34],[27.35,6.17],
    [27.48,6.53],[27.79,6.53],[27.87,6.46],[27.87,6.32],[28.04,6.32],
    [28.04,5.81],[27.73,5.81],[27.04,4.73],[27.04,1.43],[26.12,1.43]], 60);

  // Disc 211 slides on the stationary pins 1121. Its three sleeves
  // extend into the reinforcing webs behind the magnet seats.
  const holes = () => [circle(zero, 1.29, 36), ...posts.map(o => circle(o, .68))];
  sheet(m, S.stem, circle(zero, 5.9, 96), holes(), at(31.56), inside);
  sheet(m, S.stem, circle(zero, 6.42, 96), holes(), at(32.64), C);
  turn(m, C, S.stem, [[31.56,6.6],[32.46,6.6],[32.64,6.42]], 96);
  for (const p of posts) {
    const o = at(0)(p);
    turn(m, C, S.bearing, [[26.12,.78],[26.23,.69],[26.38,.58]], 24, o, .4);
    turn(m, C, S.window, [[26.38,.58],[26.38,0]], 24, o);
    turn(m, C, S.window, [[27.04,.58],[35.28,.58],[35.4,.47],[35.4,0]], 24, o);
    turn(m, C, S.stem, [[32.64,1.11],[34.31,1.11],[34.4,1.02],[34.4,.77],
      [34.31,.68],[31.56,.68]], 24, o);
  }
  teeth(m, true);
}

function cam(m: Mold) {
  guides(m);
  // A full revolution reads 1–8 three times. The same part ID carries
  // the digits and the knurling along the rim during a fractional turn.
  turn(m, C, S.dial, [[30.24,5.83],[28.14,5.83],[28.14,6.32],[height - 1.5,6.32],
    [height - 1.5,radius - 1.17],[height - 1.4,radius - 1.4 / Math.SQRT2],
    [height + .78,radius + .78 / Math.SQRT2],[height + .94,radius + .5],
    [height + 1,radius + .38],[height + 1,6.93],[height + .85,6.84],
    [30.24,6.84],[30.24,6.71]], 96);
  teeth(m, false);
  const text = new DialStamp(m);
  for (let i = 0; i < 24; i++) {
    const a = step * i;
    text.print(i);
    const d = radial(a + step / 2);
    const ridge = d.clone().multiplyScalar(radius + .09).addScaledVector(C, height);
    const along = C.clone().multiplyScalar(Math.sqrt(2 / 3)).addScaledVector(d, 1 / Math.sqrt(3));
    block(m, S.dial, ridge, d.multiplyScalar(Math.sqrt(2 / 3)).addScaledVector(C, -1 / Math.sqrt(3)),
      along, 1.79, .25, .13, .77);
  }
}

export const linkedPad: NonNullable<HardwareMold['pad']> = (m, w, plane, lo, hi, edge) => {
  const { outline, normal, point } = padPlane(w, plane, lo, hi, edge);
  const slot: Vector2[] = [];
  if (!edge) {
    // Rounded lip, short wall and open back. The number is on the cam,
    // so it stays visible while changing the magnetic strength.
    for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) {
      const a = q * Math.PI / 2 + i * Math.PI / 8;
      const x = (q === 0 || q === 3 ? 1.51 : -1.51) + .24 * Math.cos(a);
      const y = (q < 2 ? .56 : -.56) + .24 * Math.sin(a);
      slot.push(new Vector2(position + (x + y) / Math.SQRT2, position + (y - x) / Math.SQRT2));
    }
    const ring = (offset: number, shade: number) =>
      slot.map(p => m.vertex(point(p).addScaledVector(normal, offset), normal, S.skin, shade));
    m.link(ring(0, .88), ring(-.16, .32));
  }
  sheet(m, S.skin, outline, edge ? [] : [slot], point, normal);
  const o = point(new Vector2(24.12, 24.12));
  turn(m, normal, edge ? F.pin : S.carriage, [[-1.99,0],[-1.99,1.35],
    [-.48,1.35],[-.36,1.23],[-.36,0]], 32, o, .87);
  if (edge) return;
  // CN117065315B, figs. 2–4. The three arms and the centre post
  // translate together when the ring changes stop.
  const arm = normal.clone().projectOnPlane(C).normalize();
  const start = o.clone().addScaledVector(normal, -2.49);
  const end = C.clone().multiplyScalar(33.55).addScaledVector(arm, 5.05);
  const d = end.clone().sub(start).normalize();
  block(m, S.stem, start.clone().lerp(end,.5), d, d.clone().cross(C).normalize(), 1.9, 1.12, start.distanceTo(end));
  block(m, S.stem, C.clone().multiplyScalar(33.02).addScaledVector(arm,5.71), C, arm, 1.32,.87,.92);
  turn(m, normal, S.stem, [[-2.53,0],[-2.53,1.45],[-2.38,1.67],[-.48,1.67],
    [-.39,1.57],[-.39,1.4],[-1.91,1.4],[-1.99,1.35],[-1.99,0]], 32, o);
};

// The head of rod 22 is hexagonal. The inset magnetic disc 4 has a
// round seat (fig. 5, socket 221) with a short flare into the shaft.
function tip(m: Mold) {
  const u = C.clone().cross(Y).normalize(), v = C.clone().cross(u);
  const at = (h: number) => (p: Vector2) => C.clone().multiplyScalar(h).addScaledVector(u,p.x).addScaledVector(v,p.y);
  const zero = new Vector2();
  sheet(m, S.stem, circle(zero,1.94,6), [circle(zero,1.125,36)], at(10.56), C.clone().negate());
  sheet(m, S.stem, circle(zero,1.98,6), [circle(zero,1.29,36)], at(10.92), C);
  turn(m, C, S.stem, [[10.56,1.94],[10.65,2.08],[10.83,2.08],[10.92,1.98]], 6);
  turn(m, C, S.stem, [[10.92,1.29],[10.86,1.125],[10.56,1.125]], 36);
  turn(m, C, S.carriage, [[10.51,0],[10.51,1.01],[10.57,1.09],[10.86,1.09],
    [10.92,1.29],[12.46,1.29]], 36);
  turn(m, C, S.stem, [[12.46,1.29],[32.64,1.29],[32.64,2.48],[34.62,2.48],
    [34.88,2.23],[34.88,1.47],[34.76,1.35],[33.58,1.35],[33.48,1.25],[33.48,0]], 36);
}

export function linkedCorner(m: Mold) {
  // A sliding 2.58 mm post passes through the lip, the back of the
  // running shell and the three-spoke cam (CN117065315B, figs. 2–4).
  turn(m, C, S.rail, [[23.84,1.46],[24.08,1.46],[25.96,1.46],[26.12,1.43],
    [26.12,1.64],[24.08,1.64]], 36);
  // The through holes in the shallow cup and the hexagon on the end
  // of the moving magnet are visible in 33228, 33749 and 34017.
  aolongCornerFoot(new InsertMold(m, id => id === AOF.magnet ? undefined : S.rail), true);
  tip(m);
  cam(m);
}

export function linkedEdge(m: Mold) {
  // One pole per shoe. The two recesses either side of it are empty.
  aolongEdgeFoot(new InsertMold(m, id => id === AOF.magnet ? F.pin : S.rail), true);
}
