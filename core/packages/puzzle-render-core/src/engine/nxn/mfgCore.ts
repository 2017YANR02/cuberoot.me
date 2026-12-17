import { Vector3 } from 'three';
import { axes, type Mold, turn, X, Y } from './speedMold';

export const ball = { clear: 65, lip: 66, pole: 67, key: 68, rim: 69 } as const;
const arms = axes.flatMap(axis => [axis, axis.clone().negate()]);

// Clip one patch of the spherical shell against the bisecting planes of
// the other seats. Shared edges follow great circles. This leaves real
// round openings for the poles instead of burying plugs in a solid sphere.
function socketSkin(m: Mold, pole: Vector3, all: Vector3[], radius: number, bore: number) {
  const borders = all.filter(p => p !== pole).map(p => pole.clone().sub(p));
  const u = pole.clone().cross(Math.abs(pole.y) > .9 ? X : Y).normalize();
  const v = pole.clone().cross(u);
  const corners: Vector3[] = [];
  for (let i = 0; i < borders.length; i++) for (let j = 0; j < i; j++) {
    const p = borders[i].clone().cross(borders[j]).normalize();
    if (p.dot(pole) < 0) p.negate();
    if (p.dot(pole) < .5 || borders.some(b => b.dot(p) < -1e-5)) continue;
    if (!corners.some(other => p.distanceToSquared(other) < 1e-8)) corners.push(p);
  }
  const angle = (p: Vector3) => Math.atan2(p.dot(v), p.dot(u));
  corners.sort((a, b) => angle(a) - angle(b));
  const outline = corners.flatMap((a, j) => {
    const b = corners[(j + 1) % corners.length];
    return Array.from({ length: 8 }, (_, i) => a.clone().lerp(b, i / 8).normalize());
  });
  const radial = outline.map(p => p.clone().projectOnPlane(pole).normalize());
  const h = Math.sqrt(radius * radius - bore * bore);
  let prev: number[] = [];
  for (let level = 0; level <= 4; level++) {
    const row = outline.map((p, j) => {
      const n = pole.clone().multiplyScalar(h).addScaledVector(radial[j], bore)
        .normalize().lerp(p, level / 4).normalize();
      return m.vertex(n.clone().multiplyScalar(radius), n, ball.clear, .84);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  const sleeve = (z: number, r: number, tilt: number) => radial.map(n => m.vertex(
    pole.clone().multiplyScalar(z).addScaledVector(n, r),
    n.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(pole, Math.cos(tilt)), ball.lip, .8));
  prev = sleeve(h, bore, .06);
  for (const [z, r, tilt] of [[h + .09, bore - .09, -.4], [h + .11, bore - .22, -.94],
    [h + .03, bore - .33, -1.37], [h - 1.24, bore - .35, -1.57]]) {
    const row = sleeve(z, r, tilt);
    m.link(prev, row);
    prev = row;
  }
}

// The opposed tongues are split all the way down to the retaining
// shoulder. A continuous cap here would fill the keyways in the dial.
function spindleHead(m: Mold, axis: Vector3) {
  const u = axis.clone().cross(Math.abs(axis.y) > .9 ? X : Y).normalize();
  const v = axis.clone().cross(u);
  for (const sign of [-1, 1]) {
    let previous: number[] = [];
    for (const [z, radius, tilt] of [[22.5, 1.17, 0], [22.67, 1.17, 0], [22.76, 1.36, -.88],
      [23.36, 1.36, 0], [23.51, 1.23, .54], [24.69, 1.23, 0], [24.83, 1.08, 1.57]]) {
      const row = Array.from({ length: 16 }, (_, j) => {
        const a = .19 + (Math.PI - .38) * j / 15;
        const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, sign * Math.sin(a));
        const p = axis.clone().multiplyScalar(z).addScaledVector(n, radius);
        return m.vertex(p, n.multiplyScalar(Math.cos(tilt)).addScaledVector(axis, Math.sin(tilt)), ball.key, .8);
      });
      if (previous.length) m.link(previous, row);
      previous = row;
    }
    for (let i = 2; i < previous.length; i++) m.triangle(previous[0], previous[i - 1], previous[i]);
  }
}

// QiYi G3: 2080/2084 with 20 magnetic stations and 2081/2085 with
// eight. Radii use the projected 55.5 mm diagonal in manufacturer photos
// 06 and 07, rescaled to the renderer's 56-unit reference width.
export function mfgCore(m: Mold, compact: boolean) {
  const radius = compact ? 6.96 : 11.72;
  const poles: Vector3[] = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const count = x * x + y * y + z * z;
    if (count === 3 || (!compact && count === 2)) poles.push(new Vector3(x, y, z).normalize());
  }
  for (const axis of poles) {
    const r = compact ? 1.39 : axis.x * axis.y * axis.z ? 1.31 : 1.18;
    const z = radius + .11;
    turn(m, axis, ball.pole, [[z - 1.79, 0], [z - 1.79, r - .09], [z - 1.71, r],
      [z - .06, r], [z, r - .065], [z, 0]], 26);
    turn(m, axis, ball.rim, [[z - .38, r + .13], [z - .12, r + .13],
      [z - .05, r + .07], [z - .05, r]], 26);
  }

  // One continuous moulding with a waisted spindle, annular index ribs
  // and an undercut for the push-on retainer. The short core exposes the
  // flared base and a second pair of ridges below each centre.
  for (const a of arms) {
    const s = radius - .61;
    turn(m, a, ball.clear, [[.1, 1.34], [s - .82, 1.43], [s - .2, 1.99], [s, 2.02],
      [s + .31, 2.02], [s + .48, 1.89], [s + .69, 1.7], [13.1, 1.68],
      [13.49, 1.58], [14.4, 1.58], [14.53, 1.41], [18.14, 1.41],
      [18.29, 1.31], [21.85, 1.31], [21.97, 1.18], [22.64, 1.18],
      [22.64, 0]], 28);
    spindleHead(m, a);
    if (compact) {
      turn(m, a, ball.lip, [[6.66, 1.76], [7, 2.22], [7.18, 2.34],
        [8.98, 2.34], [9.14, 2.21], [9.23, 1.67]], 28);
    }
    for (const z of compact ? [9.45, 9.88, 13.64, 17.74, 21.37] : [12.27, 13.64, 17.74, 21.37]) {
      const r = z < 13 ? 1.68 : z < 14 ? 1.58 : z < 20 ? 1.41 : 1.31;
      turn(m, a, ball.lip, [[z, r - .03], [z + .04, r + .135], [z + .21, r + .135],
        [z + .27, r - .03]], 28);
    }
  }
  const stations = [...arms, ...poles];
  for (const axis of stations) {
    const arm = arms.includes(axis);
    const bore = arm ? 2.4 : compact ? 1.9 : axis.x * axis.y * axis.z ? 1.82 : 1.69;
    if (!arm) {
      turn(m, axis, ball.clear, [[radius - 2.13, 0], [radius - 2.13, bore - .11],
        [radius - 1.99, bore], [radius - .2, bore], [radius + .12, bore - .06],
        [radius + .21, bore - .16], [radius + .21, bore - .38], [radius + .1, bore - .51],
        [radius - 1.73, bore - .51]], 26);
    }
    socketSkin(m, axis, stations, radius, bore);
  }
}
