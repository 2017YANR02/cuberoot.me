import { Matrix4, Vector3 } from 'three';
import { magnetCam, regulators, resin, sampledPaint, suspension } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';
import type SkewbCube from './SkewbCube';
import { CORNER_AXIS, CENTER_AXIS } from './skewbState';
import { H, SKEWB_FACE_COLOR } from './skewbGeometry';
import { skewbDial } from './speedSkewbDial';
import { facePigments } from '../nxn/speedCubeMaterial';
import { speedPaints, type SpeedAssembly, type SpeedPart } from '../speedAssembly';
import { boss } from '../nxn/gan16';
import { Mold, turn, axes, Y, Z, POM, GRAPHITE, STEEL, TEAL, MAGNET, PAD } from '../nxn/speedMold';

// 56 mm GAN Skewb M. The two tetrahedral orbits use different mechanisms:
// four spindle corners and four free corners with magnetic retaining feet.
// Layout references: CN221889156U figs. 1–10 and CN111450518A figs. 2–7.
// Internal profiles and running clearances are visual estimates in mm.
const half = 28;
const diagonal = new Vector3(1, 1, 1).normalize();
const tau = 2 * Math.PI;

type Hardware = ReturnType<typeof hardware>;
// Rectified white faces of ZiiCube's WeiLong 03, RS 12/16, GAN 63,
// DaYan 03 and Wingy 03. Sizes are fitted to the 56 mm model space.
// Each pair of corner ends leaves an opening around the centre point.
// On the two MoYu moulds this exposes a much wider strip of the carrier.
function faceProfile(id?: string) {
  switch (id) {
    case 'skewb-weilong': return { corner: 14.3, centre: 11.2, cut: .54, rim: .46, shoulder: 1.48, gauge: 1.32, stamp: 14.4 };
    case 'skewb-rs': return { corner: 14.6, centre: 10.8, cut: .34, rim: .42, shoulder: 1.51, gauge: 1.23, stamp: 14.1 };
    case 'skewb-gan': return { corner: 13.4, centre: 7.1, cut: .11, rim: .33, shoulder: 1.37, gauge: 1.48, stamp: 14.3 };
    case 'skewb-dayan-v2': return { corner: 11.8, centre: 7.2, cut: .12, rim: .38, shoulder: 1.46, gauge: 1.25, stamp: 13.5 };
    case 'skewb-wingy-v2': return { corner: 11.6, centre: 8.1, cut: .09, rim: .29, shoulder: 1.42, gauge: 1.63, stamp: 12.9 };
    default: return { corner: 7.58, centre: 4.98, cut: .26, rim: .68, shoulder: 1.82, gauge: 3.32, stamp: 15.7 };
  }
}

function hardware(factory?: FactoryHardware) {
  const gan = !factory || factory.id === 'skewb-gan', wingy = factory?.id === 'skewb-wingy-v2';
  const weilong = factory?.id === 'skewb-weilong', dayan = factory?.id === 'skewb-dayan-v2';
  const s = factory?.surface;
  const primary = s?.frame !== undefined ? resin.frame : weilong ? resin.purple : gan ? POM : resin.ivory;
  return {
    factory, gan, wingy, dayan, weilong, primary, face: faceProfile(factory?.id),
    socket: { rim: gan ? 2.31 : wingy ? 1.78 : 2.03, seat: gan ? 10.72 : wingy ? 11.08 : 11.56 },
    // The photographed GAN and DaYan use the complementary tetrahedron
    // for their spindle corners. Reversing all four axes keeps the same
    // logical turns, with a different set of hoods exposing the screws.
    spindles: factory && (gan || dayan) ? [7, 4, 2, 1] : [0, 3, 5, 6],
    inner: gan ? resin.ice : weilong ? resin.purple : dayan ? resin.purple : resin.ivory,
    hasCore: !factory || factory.mechanism.includes('core'),
    side: !gan || !factory || factory.edition !== 'standard',
    maglev: !!factory?.mechanism.startsWith('maglev'),
  };
}

interface Sample { p: Vector3; n: Vector3; seam?: number }

// A face of the +++ corner is bounded by x = z, y = z and x+y-z > 0.
// The curved ends leave the diagonal cut tangentially and meet the adjacent
// colour with a common normal. The three faces share the same mould.
function lip(h: number, cut: number, inset: number, top: number, radius: number): Sample[] {
  const edge = h - top;
  const pts: Sample[] = [];
  for (let i = 0; i <= 9; i++) {
    const a = i * Math.PI / 36, x = Math.sin(a), y = Math.cos(a);
    const p = new Vector3(edge - (radius - inset) * x,
      cut + radius * Math.SQRT2 + top - (radius - inset) * y, h);
    pts.push({ p, n: new Vector3(-x, -y, x).normalize(), seam: i === 0 ? 1 : 0 });
  }
  const end = pts[pts.length - 1], mid = (end.p.x + end.p.y) / 2;
  const mirror = pts.map(({ p, n, seam }) => ({
    p: new Vector3(p.y, p.x, h), n: new Vector3(n.y, n.x, n.z), seam: seam ? 2 : 0,
  })).reverse();
  return [...pts, { p: new Vector3(mid, mid, h), n: end.n }, ...mirror];
}

function triangle(h: number, inset: number, top: number, face: Hardware['face']) {
  const edge = h - top;
  const apex = new Vector3(edge, edge, h);
  const arc = lip(h, face.cut, inset, top, face.corner);
  const rim = (s: Sample) => [.04, .08, .14, .26, .5, .76, .9, .96].map(t =>
    ({ p: apex.clone().lerp(s.p, t), n: Z, seam: s.seam }));
  return [{ p: apex, n: Z, seam: 3 }, ...rim(arc[0]), ...arc, ...rim(arc[arc.length - 1]).reverse()];
}

// The centre narrows down the back of the cap to follow all four cut planes.
function diamond(h: number, cut: number, inset: number, radius: number) {
  const pts: Sample[] = [];
  for (let k = 0; k < 4; k++) {
    const u = axes[k % 2].clone().multiplyScalar(k < 2 ? 1 : -1);
    const v = Z.clone().cross(u);
    for (let j = -6; j <= 6; j++) {
      const t = j * Math.PI / 24, c = Math.cos(t);
      const ray = u.clone().multiplyScalar(c).addScaledVector(v, Math.sin(t));
      const p = u.clone().multiplyScalar(h - cut - Math.SQRT2 * radius).addScaledVector(ray, radius - inset);
      pts.push({ p: p.setZ(h), n: ray.setZ(-c).normalize() });
    }
    const p = u.add(v).multiplyScalar((h - cut - Math.SQRT2 * inset) / 2);
    pts.push({ p: p.setZ(h), n: pts[pts.length - 1].n });
  }
  return pts;
}

// Cyclic right-handed basis, local +Z becomes paint channel k.
function cycle(v: Vector3, k: number) {
  return k === 0 ? new Vector3(v.z, v.x, v.y) : k === 1 ? new Vector3(v.y, v.z, v.x) : v;
}

function cap(m: Mold, k: number, corner: boolean, hw: Hardware) {
  const { rim, shoulder, cut: gap, gauge } = hw.face, slot = corner ? k : 0;
  const stop = new Vector3().setScalar(half - shoulder);
  const mid = corner ? half * 2 / 3 : 0;
  let last: number[] = [];
  function fan(row: number[], h: number, front: boolean) {
    const v = m.vertex(cycle(new Vector3(mid, mid, h), k),
      axes[k].clone().multiplyScalar(front ? 1 : -1), slot, front ? 1 : .46, 6);
    row.forEach((a, i) => m.triangle(v, a, row[(i + 1) % row.length]));
  }
  function ring(depth: number, inset: number, side: number, light: number, top = 0) {
    const h = half - depth;
    const edge = corner ? triangle(h, inset + top, top, hw.face) : diamond(h, gap, inset + top, hw.face.centre);
    if (hw.wingy && !last.length) {
      // The Wingy has a genuine concave face on both the diamond and the
      // corner panels. Slope and height fall back to the same rolled rim.
      const dish = corner ? .68 : 1.28;
      for (let j = 1; j <= 8; j++) {
        const t = j / 9;
        const inner = edge.map(({ p }) => {
          const dir = new Vector3(p.x - mid, p.y - mid, 0);
          const h = half + .076 - dish * (1 - t * t) ** 2;
          const normal = Z.clone().addScaledVector(dir, -4 * dish * t * (1 - t * t) / dir.lengthSq());
          const point = new Vector3(mid, mid, h).addScaledVector(dir, t);
          return m.vertex(cycle(point, k), cycle(normal.normalize(), k), slot, .99, 4);
        });
        if (j === 1) fan(inner, half + .076 - dish, true);
        else m.link(last, inner);
        last = inner;
      }
    }
    const row = edge.map(({ p, n }) => {
      const q = p.clone().min(stop);
      const normal = Z.clone();
      if (corner && depth < shoulder) {
        normal.copy(p).sub(q).normalize();
        p.copy(q).addScaledVector(normal, shoulder - depth);
      }
      if (top > 0) {
        const fade = Math.min(1, top / shoulder);
        const slope = new Vector3(p.x - mid, p.y - mid, 0).multiplyScalar(1 / half);
        p.z += .076 * (1 - slope.lengthSq()) * fade;
        normal.addScaledVector(slope, .055 * fade);
      }
      normal.lerp(n, side).normalize();
      // Recess only the diagonal that faces the adjoining piece. The two
      // colour joints around the outside of a corner share the same cap.
      const cut = corner ? p.x + p.y - p.z : p.z - Math.abs(p.x) - Math.abs(p.y);
      const distance = Math.max(0, cut - gap) / Math.SQRT2;
      const contact = hw.factory
        ? .66 + .34 * Math.min(1, distance / .47)
        : .43 + .57 * Math.min(1, distance / .92);
      return m.vertex(cycle(p, k), cycle(normal, k), slot, light * contact, distance);
    });
    if (!last.length) fan(row, half + .076, true);
    // No competing walls on the two mitres where adjacent ABS colours meet.
    else m.link(last, row, depth && corner ? edge.map((a, i) =>
      !!((a.seam ?? 0) & (edge[(i + 1) % edge.length].seam ?? 0))) : undefined);
    last = row;
  }
  for (const t of [3.45, 2.44, 1.82, 1.39, 1, .64, .31, 0]) ring(0, rim, 0, 1, t);
  for (let i = 1; i <= 7; i++) {
    const a = i * Math.PI / 14, c = Math.cos(a), s = Math.sin(a);
    ring(rim * (1 - c), rim * (1 - s), s / (c + s), 1 - .37 * s ** 4);
  }
  ring(gauge - .32, .045, 1, .49);
  ring(gauge - .11, .11, 1, .4);
  ring(gauge, .27, 1, .4);
  fan(last, half - gauge, false);
  if (corner && hw.factory) {
    // The return lip is moulded into each coloured panel. A shallow
    // finger relief interrupts the bead halfway along the straight edge.
    last = [];
    for (const [inset, depth, side] of [[.77, -.03, 1], [.81, .62, 1],
      [.89, .75, .26], [1.23, .75, -.26], [1.32, .62, -1], [1.34, -.03, -1]]) {
      const edge = lip(half - gauge - depth, gap, inset, 0, hw.face.corner);
      const row = edge.map(({ p, n }) => {
        const normal = n.setZ(0).normalize().multiplyScalar(side).addScaledVector(Z, Math.abs(side) - 1);
        if (p.x === p.y) p.z += .5 * depth;
        return m.vertex(cycle(p, k), cycle(normal.normalize(), k), slot, .87, 4);
      });
      if (last.length) m.link(last, row, edge.map((_, i) => i === edge.length - 1));
      last = row;
    }
  }
}

// The side wall follows a ray down each diagonal plane into a spherical
// bearing. Its two ends roll over into the recessed top and the bearing lip.
function carriage(m: Mold, corner: boolean, hw: Hardware) {
  const h = half - hw.face.gauge - .04;
  const axis = corner ? diagonal : Z;
  const arc = lip(h, .58, 0, 0, hw.factory ? hw.face.corner - 2.7 : 7.58).slice(0, -1);
  const edge = corner ? [2, 1, 0].flatMap(k =>
    arc.map(({ p, n }) => ({ p: cycle(p, k), n: cycle(n, k) }))) : diamond(h, .58, 0, hw.factory ? hw.face.centre - 1.6 : 4.98);
  const radius = corner ? 19.6 : 19.15;
  const path = edge.map(({ p, n }) => {
    const ray = p.clone().addScaledVector(axis, -axis.dot(p)).normalize();
    const dir = p.clone().normalize();
    return { p, n, ray, dir, low: dir.clone().multiplyScalar(radius) };
  });
  let last: number[] = [];
  function wall(t: number, inset: number, tilt: number, id: number) {
    // A narrow strip of the backing remains visible at each corner.
    // Shade the pocket under the lip, retaining its own material when
    // the spread control lifts the hood away from the carrier.
    const light = hw.factory ? .26 + .58 * Math.exp(-20 * t) : .53;
    const paint = hw.factory && (!hw.gan || id !== PAD) ? hw.primary : id;
    const row = path.map(({ p, n, ray, dir, low }) => {
      const point = p.clone().lerp(low, t).addScaledVector(ray, -inset);
      const normal = n.clone().lerp(tilt > 0 ? axis : dir.clone().negate(), Math.abs(tilt));
      return m.vertex(point, normal.normalize(), paint, light);
    });
    if (last.length) m.link(last, row);
    last = row;
  }
  function circle(z: number, r: number, slope: number, front: number) {
    const shade = !hw.factory ? .52 : corner && front > 0 ? .64 : .25;
    const row = path.map(({ ray }) => m.vertex(axis.clone().multiplyScalar(z).addScaledVector(ray, r),
      axis.clone().multiplyScalar(front).addScaledVector(ray, slope).normalize(),
      hw.factory ? hw.primary : POM, shade));
    if (last.length) m.link(last, row);
    last = row;
  }
  circle(corner ? 27.2 : h - .3, corner ? 1.79 : 0, 0, 1);
  circle(corner ? 27.2 : h - .3, 5.9, 0, 1);
  if (corner && hw.factory) {
    // Round the triangular opening at each socket. The side wall still
    // follows the outer mitre, closing the gap below each panel joint.
    const mouth = path.map(v => v.p);
    for (let i = 0; i < edge.length; i += arc.length) {
      const a = mouth[(i + mouth.length - 4) % mouth.length], b = mouth[i + 4], control = mouth[i];
      for (let j = -3; j <= 3; j++) {
        const t = (4 + j) / 8;
        mouth[(i + j + mouth.length) % mouth.length] = a.clone().lerp(control, t).lerp(control.clone().lerp(b, t), t);
      }
    }
    for (const [inset, depth, slope, shade] of [
      [1.65, 2.74, -.23, .56], [1.48, 2.44, -.68, .65],
      [1.42, .32, -.94, .72], [1.35, .12, -.55, .91], [1.19, .02, -.11, 1],
    ]) {
      const row = path.map(({ ray }, i) => m.vertex(
        mouth[i].clone().addScaledVector(ray, -inset).addScaledVector(axis, -depth),
        axis.clone().addScaledVector(ray, slope * 2).normalize(), hw.primary, shade));
      m.link(last, row);
      last = row;
    }
  }
  wall(0, .66, 1, POM);
  wall(.014, .29, .48, POM);
  wall(.038, .08, .21, POM);
  last = [];
  wall(.038, .08, .21, PAD);
  wall(.07, 0, 0, PAD);
  wall(.5, 0, 0, PAD);
  wall(.91, 0, 0, PAD);
  wall(.964, .08, -.24, PAD);
  last = [];
  wall(.964, .08, -.24, POM);
  wall(.992, .28, -.51, POM);
  wall(1, .58, -1, POM);
  circle(radius - .37, 3.5, .19, -1);
  circle(radius - .18, corner ? 1.79 : 0, 0, -1);
}

// 12 opposing seats: three per spindle corner and two per centre.
// Seat and contact face lie strictly on their own side of each cut.
function magnet(m: Mold, axis: Vector3, at: Vector3) {
  turn(m, axis, POM, [[-.64, 2.53], [-.18, 2.53], [-.12, 2.4],
    [-.12, 2], [-.19, 1.88]], 22, at);
  turn(m, axis, MAGNET, [[-.46, 1.9], [-.18, 1.88], [-.16, 1.71], [-.16, 0]], 22, at);
}

// Circumferential row of recessed oil pockets on the retaining flange.
// Each sector joins its neighbours at the straight sides of the outer loop.
function flange(m: Mold, axis: Vector3, r: number, count: number, z: number) {
  const u = axis.clone().cross(Y).normalize(), v = axis.clone().cross(u);
  for (let j = 0; j < count; j++) {
    const spin = tau * j / count;
    let last: number[] = [];
    function loop(size: number, depth: number, tilt: number, material = POM) {
      const row = Array.from({ length: 12 }, (_, i) => {
        const theta = i * tau / 12 + Math.PI / 4, x = Math.cos(theta), y = Math.sin(theta);
        const bound = Math.max(Math.abs(x), Math.abs(y));
        const a = spin + (size < 0 ? Math.PI / count * x / bound : x * size / r);
        const height = z + (size < 0 ? .94 * y / bound : y * size);
        const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
        const p = d.clone().multiplyScalar(r - depth).addScaledVector(axis, height);
        const inward = d.clone().cross(axis).multiplyScalar(x).addScaledVector(axis, -y);
        return m.vertex(p, d.lerp(inward, tilt).normalize(), material, depth > 0 ? .36 : .6);
      });
      if (last.length) m.link(last, row);
      last = row;
    }
    loop(-1, 0, 0);
    loop(.63, 0, .1);
    loop(.49, .1, .84);
    loop(.46, .54, 1);
    last = [];
    loop(.46, .54, 0, GRAPHITE);
    loop(0, .54, 0, GRAPHITE);
  }
}

function centre(m: Mold, hw: Hardware) {
  cap(m, 2, false, hw);
  carriage(m, false, hw);
  if (hw.side) for (const s of [-1, 1]) {
    magnet(m, new Vector3(s, s, -1).normalize(), new Vector3(s * 10, s * 10, 20));
    if (!hw.gan) magnet(m, new Vector3(-s, s, -1).normalize(), new Vector3(-s * 10, s * 10, 20));
  }
  turn(m, Z, POM, [[12.34, 0], [12.34, 5.5], [12.74, 7.7], [13.11, 8.16]], 40);
  if (hw.gan) flange(m, Z, 8.16, 20, 14.05);
  else {
    turn(m, Z, POM, [[13.11, 8.16], [13.56, 8.16], [13.73, 7.89], [14.34, 7.89],
      [14.5, 8.16], [14.99, 8.16]], 40);
    if (hw.weilong) {
      // This screw recess has a square socket in a raised circular track.
      turn(m, Z, POM, [[11.52, 3.25], [11.52, 4.09], [11.86, 4.41], [12.42, 4.41]], 4);
      turn(m, Z, GRAPHITE, [[11.55, 3.25], [11.55, 0]], 4);
    }
  }
  turn(m, Z, POM, [[14.99, 8.16], [15.31, 7.93], [15.31, 5.9], [15.53, 5.67],
    [16.97, 5.67], [17.14, 7.83], [17.47, 8.82], [17.98, 8.82], [18.27, 8.31],
    [18.27, 4.96], [18.54, 4.7], [19.45, 4.7]], 40);
  turn(m, Z, POM, [[12.37, 2.55], [12.09, 2.55], [11.88, 2.34], [11.88, 2.06]], 24);
  turn(m, Z, GRAPHITE, [[11.94, 2.07], [11.94, 0]], 24);
}

// The front face is normally hidden under the removable three-colour
// hood. Three hollow locating sockets register with its three catches.
function sockets(m: Mold, hw: Hardware) {
  const { rim, seat } = hw.socket;
  for (const axis of axes) {
    const p = axis.clone().negate().projectOnPlane(diagonal).setLength(seat);
    turn(m, diagonal, POM, [[29.38, rim - .82], [30.56, rim - .17], [30.91, rim],
      [33.42, rim], [33.61, rim - .15], [33.61, rim - .62], [33.4, rim - .71], [30.7, rim - .71]],
      28, p, 1);
    turn(m, diagonal, POM, [[30.71, rim - .7], [30.71, 0]], 24, p, .42);
    if (hw.weilong || hw.factory?.id === 'skewb-rs') {
      const lug = p.clone().setLength(7.32);
      turn(m, diagonal, POM, [[27.2, .89], [30.55, .89], [30.69, .76], [30.69, .43], [29.48, .43]], 16, lug);
      turn(m, diagonal, POM, [[29.48, .43], [29.48, 0]], 16, lug, .31);
    }
  }
}

// The locating tubes on the GAN and Wingy are made of the two adjacent
// coloured shells. Split each tube on the mitre and keep both channels,
// including when the owner repaints a face.
function splitPins(m: Mold, hw: Hardware) {
  const { rim, seat } = hw.socket, radius = rim - .81;
  const open = Array.from({ length: 13 }, (_, i) => i === 12);
  for (const axis of axes) {
    const u = axis.clone().negate().projectOnPlane(diagonal).normalize();
    const v = diagonal.clone().cross(u);
    const base = u.clone().multiplyScalar(seat);
    for (const sign of [-1, 1]) {
      const ink = axes.findIndex(face => face.dot(v) * sign > .5);
      const samples = open.map((_, i) => {
        const a = i * Math.PI / 12;
        return u.clone().multiplyScalar(sign * Math.cos(a)).addScaledVector(v, sign * Math.sin(a));
      });
      let last: number[] = [];
      for (const [z, r, normal, slope] of [
        [0, radius - .38, -1, 0], [31.54, radius - .38, -1, 0], [31.41, radius - .28, -.5, -1],
        [31.41, radius - .1, .49, -1], [31.54, radius, 1, 0], [0, radius, 1, 0],
      ]) {
        const row = samples.map(ray => {
          const p = base.clone().addScaledVector(ray, r);
          const root = (half - hw.face.gauge - p.getComponent(ink) + .06) * Math.sqrt(3);
          return m.vertex(p.addScaledVector(diagonal, z || root),
            ray.clone().multiplyScalar(normal).addScaledVector(diagonal, slope).normalize(), ink, .87, 4);
        });
        if (last.length) m.link(last, row, open);
        last = row;
      }
    }
  }
}

// The brace comes out with the three-colour hood. ZiiCube disassembly
// photos: GAN 70 and Wingy 06 have windowed ribs, WeiLong 05 and RS 18
// have a narrower slotted Y, DaYan 05 shows the separate violet insert.
// Its three pins face the sockets along the corner axis, not the face axes.
function hoodBrace(hw: Hardware) {
  const m = new Mold(), { rim, seat } = hw.socket;
  const ink = hw.dayan ? resin.amethyst : hw.primary;
  const wide = hw.gan || hw.wingy;
  const pin = rim - .81;
  const spoke = (i: number) => new Vector3(Math.cos(i * tau / 3), Math.sin(i * tau / 3), 0);
  const strip = (axis: Vector3, a: number, b: number, offset: number, width: number, z = 35.76) => {
    const normal = Z.clone().cross(axis);
    const outline = [[a, 1], [b, 1], [b, -1], [a, -1]].map(([r, s]) =>
      axis.clone().multiplyScalar(r).addScaledVector(normal, offset + s * width / 2));
    boss(m, ink, outline, [[z, -.062, -1.38], [z + .09, 0, 0], [z + .71, 0, 0], [z + .8, -.064, 1.43]]);
  };
  const bossRadius = wide ? 3.47 : 2.26, bore = wide ? 1.37 : 1.02;
  turn(m, Z, ink, [[35.53, bore], [35.53, bossRadius - .08], [35.65, bossRadius], [36.67, bossRadius],
    [36.67, bore], [35.53, bore]], 24, undefined, .89);
  for (let i = 0; i < 3; i++) {
    const ray = spoke(i), p = ray.clone().multiplyScalar(seat);
    if (wide) {
      turn(m, Z, ink, [[33.84, pin + .03], [33.84, rim - .23], [34.03, rim + .09],
        [36.62, rim + .09], [36.62, pin + .03], [33.84, pin + .03]], 24, p, .98);
    } else {
      turn(m, Z, ink, [[31.41, pin - .41], [31.41, pin - .09], [31.54, pin],
        [33.72, pin], [33.93, rim - .03], [36.53, rim - .03], [36.65, rim - .18],
        [36.65, pin - .41], [31.41, pin - .41]], 20, p, .88);
    }
    if (wide || hw.dayan) {
      strip(ray, wide ? 2.38 : 1.84, seat - 1.39, 0, wide ? 3.73 : .77);
      // Bridge adjacent pegs, leaving the plate colours visible through
      // three windows. The narrow lugs grip the back of each face.
      const span = seat * Math.sqrt(3) / 2 - 1.2;
      const tangent = Z.clone().cross(ray);
      strip(tangent, -span, span, seat / 2, wide ? 2.26 : .85, 35.81);
      if (hw.dayan) strip(tangent, -2.81, 2.81, -seat * .63, .74, 35.78);
      const reach = (half - hw.face.gauge - 36.52 / Math.sqrt(3)) / Math.sqrt(2 / 3);
      strip(ray.negate(), seat / 2, reach, 0, wide ? 2.63 : .78, 35.72);
    } else {
      for (const s of [-1, 1]) strip(ray, 5.12, seat - 1.16, s * .93, .59);
      strip(ray, 1.87, 5.49, 0, 2.45, 35.79);
    }
  }
  const u = Y.clone().negate().projectOnPlane(diagonal).normalize();
  return m.build().applyMatrix4(new Matrix4().makeBasis(u, diagonal.clone().cross(u), diagonal));
}

function floatingCorner(m: Mold, hw: Hardware) {
  carriage(m, true, hw);
  if (hw.factory) {
    sockets(m, hw);
    turn(m, diagonal, POM, [[27.03, 5.44], [31.22, 5.44], [31.46, 5.24], [31.46, 0]], 30);
    turn(m, diagonal, hw.inner, [[31.4, 1.96], [32.3, 1.96], [32.43, 1.77], [32.43, 0]], 12);
    if (!hw.gan) for (let k = 0; k < 3; k++) {
      magnet(m, cycle(new Vector3(-1, -1, 1), k).normalize(), cycle(new Vector3(10, 10, 20), k));
    }
  }
  // Opposite the spindle, the stem terminates in the diagonal core magnet.
  turn(m, diagonal, hw.hasCore ? MAGNET : POM, [[8.89, 0], [8.89, 1.74], [9.15, 1.94]], 24);
  turn(m, diagonal, POM, [[9.08, 1.92], [9.08, 2.26], [9.37, 2.42], [12, 2.42],
    [12.82, 3.83], [13.52, 4.32]], 24);
  if (hw.gan) flange(m, diagonal, 4.32, 12, 14.46);
  else turn(m, diagonal, POM, [[13.52, 4.32], [14.1, 4.32], [14.32, 4.08],
    [14.7, 4.08], [14.93, 4.32], [15.4, 4.32]], 24);
  turn(m, diagonal, POM, [[15.4, 4.32], [15.75, 4.12], [15.75, 2.76], [16, 2.56],
    [17.58, 2.56], [17.95, 5.37], [18.24, 5.6], [18.75, 5.6], [19.06, 5.13], [19.7, 3.61]], 24);
}

function spindleCorner(m: Mold, hw: Hardware) {
  carriage(m, true, hw);
  if (hw.factory) sockets(m, hw);
  if (hw.side) for (let k = 0; k < 3; k++) {
    magnet(m, cycle(new Vector3(-1, -1, 1), k).normalize(), cycle(new Vector3(10, 10, 20), k));
  }
  turn(m, diagonal, GRAPHITE, [[27.21, 1.8], [11.6, 1.8]], 24);
  turn(m, diagonal, POM, [[11.6, 1.71], [11.6, 2.52], [12.06, 3.28], [14, 3.71],
    [15.18, 4.77], [15.53, 4.77], [15.85, 3.12], [17.45, 3.12], [17.86, 5.54],
    [18.57, 5.55], [19.02, 5.12], [19.76, 4.8]], 28);
  // Removing a spindle corner's three-colour cover exposes the tension nut,
  // slotted for six positions, and the helical spring around its guide.
  turn(m, diagonal, GRAPHITE, [[27, 5.38], [27.62, 5.38], [27.87, 5.13], [27.87, 0]], 32);
  turn(m, diagonal, STEEL, [[27.56, 1.93], [32.18, 1.93]], 20);
  suspension(m, diagonal, 27.88, 31.81, hw.maglev ? 4.86 : 3.87, hw.maglev);
  turn(m, diagonal, POM, [[31.82, 0], [31.82, 4.62], [32.1, 4.86], [32.77, 4.86], [32.77, 0]], 30);
  if (hw.factory) {
    turn(m, diagonal, hw.gan ? resin.white : hw.inner,
      [[32.76, 0], [32.76, 4.85], [33.23, 4.85], [33.46, 4.69], [33.46, 0]], 30);
    return;
  }
  const u = diagonal.clone().cross(Y).normalize();
  turn(m, diagonal, TEAL, [[32.7, 5.18], [34.13, 5.18], [34.47, 4.94],
    [34.47, 2.42], [34.02, 2.31], [33.64, 2.31], [33.64, 0]], 6);
  turn(m, diagonal, STEEL, [[33.57, 1.87], [33.93, 1.87], [34.08, 1.7], [34.08, 0]], 20);
  turn(m, diagonal, GRAPHITE, [[34.04, .91], [34.12, .91], [34.12, 0]], 6);
  for (let i = 0; i < 6; i++) {
    const p = u.clone().applyAxisAngle(diagonal, tau * i / 6).multiplyScalar(3.62);
    turn(m, diagonal, i === 0 ? MAGNET : GRAPHITE, [[34.38, .43], [34.53, .36], [34.53, 0]], 10, p);
  }
}

function core(m: Mold, hw: Hardware) {
  const profile: [number, number][] = [];
  // Both original GAN hubs in teardown photo 66 have four shaft tubes
  // and four narrow magnet sockets around a small, scalloped centre.
  const ganHub = hw.gan && hw.factory;
  const r = ganHub ? 4.76 : hw.hasCore ? 7.5 : 4.22;
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * i / 20;
    profile.push([-r * Math.cos(a), r * Math.sin(a)]);
  }
  const s = hw.factory?.surface;
  const hub = s?.core !== undefined || s?.coreClear ? resin.core : hw.dayan ? resin.violet : POM;
  turn(m, Y, hub, profile, 36);
  for (const i of hw.spindles) {
    const d = new Vector3(...CORNER_AXIS[i]).normalize();
    if (ganHub) {
      turn(m, d, hub, [[2.91, 3.66], [4.61, 3.55], [5.1, 3.21], [5.24, 3.08],
        [8.94, 3.01], [9.26, 2.93], [9.44, 2.63], [9.44, 1.66], [9.33, 1.42]], 28);
    } else {
      turn(m, d, hub, [[3.34, 3.39], [6.3, 3.98], [7.13, 3.9], [8.15, 3.1], [9.14, 3.1], [9.5, 2.8], [9.5, 1.55]], 24);
      turn(m, d, hw.gan ? TEAL : hw.inner, [[9.21, 2.44], [9.68, 2.44], [9.84, 2.3], [9.84, 1.44]], 20);
    }
    turn(m, d, hw.dayan ? hub : STEEL, [[9.25, 1.39], [23.23, 1.39], [23.53, 1.27],
      [23.53, 1.51], [25.3, 1.51], [25.56, 1.34], [25.56, 0]], 18);
    if (!hw.hasCore) continue;
    const opposite = d.clone().negate();
    if (ganHub) {
      turn(m, opposite, hub, [[2.93, 3.72], [4.26, 3.61], [4.78, 3.37], [5.27, 3.21],
        [8.19, 3.2], [8.41, 3.02], [8.48, 2.81], [8.48, 1.89], [8.33, 1.74], [7.93, 1.74]], 28);
      turn(m, opposite, resin.nickel, [[7.86, 1.77], [8.07, 1.73], [8.07, 0]], 24, undefined, .71);
      continue;
    }
    turn(m, opposite, hub, [[6.75, 3.07], [8.07, 2.89], [8.41, 2.62], [8.41, 1.98]], 24);
    turn(m, opposite, MAGNET, [[8.11, 2], [8.54, 1.92], [8.54, 0]], 24);
  }
}

// Sum pairs of tetrahedral spokes to reconstruct the three local basis
// vectors. Spinning a spindle in place leaves its axis unchanged. A turn of
// the opposite half, including a partially completed turn, carries the hub.
function hubMotion(cube: SkewbCube, spindles: number[]) {
  const sign = spindles[0] === 0 ? 1 : -1;
  const spokes = spindles.map(i => new Vector3(...CORNER_AXIS[i]));
  return (out: Matrix4) => {
    spindles.forEach((id, i) => spokes[i].set(...CORNER_AXIS[id]).multiplyScalar(sign)
      .applyQuaternion(cube.corners[id].pivot.quaternion));
    for (let j = 1; j < 4; j++) spokes[j].add(spokes[0]).normalize();
    out.makeBasis(spokes[3], spokes[1], spokes[2]);
  };
}

const tones: Record<string, Record<string, number>> = {
  'skewb-gan': { B: 0x3d6fc6, F: 0x56d975, R: 0xda4447, L: 0xff8a45 },
  'skewb-wingy-v2': { B: 0x2b5ca5, D: 0xd3dc29, R: 0xc93633, F: 0x31b947, L: 0xf37030 },
  'skewb-weilong': { B: 0x3b6ab4, R: 0xd74443, L: 0xf27432 },
  'skewb-dayan-v2': { B: 0x2d59b3, F: 0x3bd067, R: 0xc63a48, L: 0xfc8a4c, D: 0xc2c94a },
  'skewb-rs': { R: 0xc02c2a, B: 0x3d65ac, F: 0x44c95e, L: 0xf17033 },
};

export function buildSpeedSkewb(cube: SkewbCube, factory?: FactoryHardware): SpeedAssembly {
  const hw = hardware(factory);
  function material(m: Mold, body = true) {
    const geometry = m.build();
    if (!factory) return geometry;
    const surface = geometry.getAttribute('surface');
    for (let i = 0; i < surface.count; i++) {
      const id = surface.getX(i);
      if (id === POM) {
        const lit = surface.getY(i);
        const frame = body ? hw.primary : resin.ivory;
        surface.setXY(i, frame, lit < .46 ? .46 : Math.max(.94, lit));
      }
    }
    return geometry;
  }
  // Reuse five moulds. Basis changes are proper rotations even for the four
  // free corners, which have the opposite sign product.
  const shell = new Mold(), fixed = new Mold(), free = new Mold(), block = new Mold(), hub = new Mold();
  for (let k = 0; k < 3; k++) cap(shell, k, true, hw);
  if (factory && (hw.gan || hw.wingy)) splitPins(shell, hw);
  spindleCorner(fixed, hw);
  floatingCorner(free, hw);
  centre(block, hw);
  core(hub, hw);
  const cover = shell.build(), stem = material(fixed), runner = material(free), centreBlock = material(block);
  const brace = factory && hoodBrace(hw);
  const parts: SpeedPart[] = [{
    name: 'axles', geometry: material(hub, false), rotation: hubMotion(cube, hw.spindles), clear: factory?.surface?.coreClear,
  }];
  const rings = !factory ? [] : hw.dayan ?
    regulators(factory, diagonal, diagonal.clone().multiplyScalar(34.16), 6.78, resin.amethyst, resin.amethyst, false)
    : skewbDial(factory, diagonal);
  if (hw.dayan) for (const part of rings) part.clear = part.name !== 'fixed-index';
  const cams = factory ? magnetCam(factory, diagonal, diagonal.clone().multiplyScalar(32.27),
    5.28, hw.wingy ? resin.white : hw.inner) : [];
  for (const { pieceId, pivot, group } of cube.corners) {
    const axis = new Vector3(...CORNER_AXIS[pieceId]);
    const shaft = hw.spindles.includes(pieceId);
    const basisAxes = axes.map((e, i) => e.clone().multiplyScalar(axis.getComponent(i)));
    if (axis.x * axis.y * axis.z < 0) [basisAxes[0], basisAxes[1]] = [basisAxes[1], basisAxes[0]];
    const basis = new Matrix4().makeBasis(basisAxes[0], basisAxes[1], basisAxes[2]);
    const stickers = speedPaints(group);
    const paints = basisAxes.map(n => stickers.find(s => s.userData.simStickerNormal.dot(n) > .99)!);
    const offset = axis.normalize().multiplyScalar(29.4);
    const uncover = axis.clone().cross(Y).setLength(22.1);
    parts.push({ name: 'hood', geometry: cover, pivot, paints, basis, offset, uncover });
    if (brace) parts.push({ name: 'hood-brace', geometry: brace, pivot, basis, offset, uncover, clear: hw.dayan });
    const inner = axis.clone().setLength(15.4);
    parts.push({ name: shaft ? 'carrier' : 'runner', geometry: shaft ? stem : runner, pivot, basis, offset: inner });
    for (const part of shaft ? rings : cams) parts.push({ ...part, pivot, basis, offset: inner });
  }
  for (const { pieceId, pivot, group } of cube.centers) {
    const k = Math.floor(pieceId / 2), axis = new Vector3(...CENTER_AXIS[pieceId]);
    const u = axes[(k + 2) % 3];
    const basis = new Matrix4().makeBasis(u, axis.clone().cross(u), axis);
    const mark = pieceId === 0 && factory ? {
      normal: axis, up: hw.gan ? Z.clone().negate() : Z, center: axis.clone().multiplyScalar(half),
      // The pictured V2 MagLev sample has the printed diamond one turn
      // from the spring sample (DY-Skewb-V2M-11 and -03).
      width: hw.face.stamp, roll: hw.dayan && hw.maglev ? 90 : 0,
    } : undefined;
    parts.push({ name: 'centre', geometry: centreBlock, pivot, paints: speedPaints(group), basis, mark,
      offset: axis.clone().multiplyScalar(22.3) });
  }
  const colors = factory?.surface?.colors;
  const pigments = colors ? facePigments(colors) : factory && sampledPaint(SKEWB_FACE_COLOR,
    { L: 0xff7818, R: 0xf62439, U: 0xf8fafc, D: 0xfeed16, B: 0x0756e9, F: 0x04d76f }, tones[factory.id]);
  return {
    parts, units: H / half, pigments,
    originalInk: s => SKEWB_FACE_COLOR[s.userData.skewbFace],
  };
}
