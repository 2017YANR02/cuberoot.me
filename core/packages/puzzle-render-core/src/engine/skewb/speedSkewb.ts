import { Matrix4, Vector3 } from 'three';
import type SkewbCube from './SkewbCube';
import { CORNER_AXIS, CENTER_AXIS } from './skewbState';
import { H } from './skewbGeometry';
import { speedPaints, type SpeedAssembly, type SpeedPart } from '../speedAssembly';
import { Mold, turn, axes, Y, Z, POM, GRAPHITE, STEEL, TEAL, MAGNET, PAD } from '../nxn/speedMold';

// 56 mm GAN Skewb M. The two tetrahedral orbits use different mechanisms:
// four spindle corners and four free corners with magnetic retaining feet.
// Layout references: CN221889156U figs. 1–10 and CN111450518A figs. 2–7.
// Internal profiles and running clearances are visual estimates in mm.
const half = 28, gauge = 3.32, gap = .26;
const diagonal = new Vector3(1, 1, 1).normalize();
const tau = 2 * Math.PI;

interface Sample { p: Vector3; n: Vector3; seam?: number }

// A face of the +++ corner is bounded by x = z, y = z and x+y-z > 0.
// The curved ends leave the diagonal cut tangentially and meet the adjacent
// colour with a common normal. The three faces share the same mould.
function lip(h: number, cut: number, inset: number, top: number): Sample[] {
  const edge = h - top, radius = 7.58;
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

function triangle(h: number, inset: number, top: number) {
  const edge = h - top;
  const apex = new Vector3(edge, edge, h);
  const arc = lip(h, gap, inset, top);
  const rim = (s: Sample) => [.04, .08, .14, .26, .5, .76, .9, .96].map(t =>
    ({ p: apex.clone().lerp(s.p, t), n: Z, seam: s.seam }));
  return [{ p: apex, n: Z, seam: 3 }, ...rim(arc[0]), ...arc, ...rim(arc[arc.length - 1]).reverse()];
}

// The centre narrows down the back of the cap to follow all four cut planes.
function diamond(h: number, cut: number, inset: number) {
  const radius = 4.98, pts: Sample[] = [];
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

function cap(m: Mold, k: number, corner: boolean) {
  const rim = .68, shoulder = 1.82, slot = corner ? k : 0;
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
    const edge = corner ? triangle(h, inset + top, top) : diamond(h, gap, inset + top);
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
      const contact = .43 + .57 * Math.min(1, distance / .92);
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
}

// The side wall follows a ray down each diagonal plane into a spherical
// bearing. Its two ends roll over into the recessed top and the bearing lip.
function carriage(m: Mold, corner: boolean) {
  const h = half - gauge - .04;
  const axis = corner ? diagonal : Z;
  const arc = lip(h, .58, 0, 0).slice(0, -1);
  const edge = corner ? [2, 1, 0].flatMap(k =>
    arc.map(({ p, n }) => ({ p: cycle(p, k), n: cycle(n, k) }))) : diamond(h, .58, 0);
  const radius = corner ? 19.6 : 19.15;
  const path = edge.map(({ p, n }) => {
    const ray = p.clone().addScaledVector(axis, -axis.dot(p)).normalize();
    const dir = p.clone().normalize();
    return { p, n, ray, dir, low: dir.clone().multiplyScalar(radius) };
  });
  let last: number[] = [];
  function wall(t: number, inset: number, tilt: number, id: number) {
    const row = path.map(({ p, n, ray, dir, low }) => {
      const point = p.clone().lerp(low, t).addScaledVector(ray, -inset);
      const normal = n.clone().lerp(tilt > 0 ? axis : dir.clone().negate(), Math.abs(tilt));
      return m.vertex(point, normal.normalize(), id, .53);
    });
    if (last.length) m.link(last, row);
    last = row;
  }
  function circle(z: number, r: number, slope: number, front: number) {
    const row = path.map(({ ray }) => m.vertex(axis.clone().multiplyScalar(z).addScaledVector(ray, r),
      axis.clone().multiplyScalar(front).addScaledVector(ray, slope).normalize(), POM, .52));
    if (last.length) m.link(last, row);
    last = row;
  }
  circle(corner ? 27.2 : h - .3, corner ? 1.79 : 0, 0, 1);
  circle(corner ? 27.2 : h - .3, 5.9, 0, 1);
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

function centre(m: Mold) {
  cap(m, 2, false);
  carriage(m, false);
  for (const s of [-1, 1]) {
    magnet(m, new Vector3(s, s, -1).normalize(), new Vector3(s * 10, s * 10, 20));
  }
  turn(m, Z, POM, [[12.34, 0], [12.34, 5.5], [12.74, 7.7], [13.11, 8.16]], 40);
  flange(m, Z, 8.16, 20, 14.05);
  turn(m, Z, POM, [[14.99, 8.16], [15.31, 7.93], [15.31, 5.9], [15.53, 5.67],
    [16.97, 5.67], [17.14, 7.83], [17.47, 8.82], [17.98, 8.82], [18.27, 8.31],
    [18.27, 4.96], [18.54, 4.7], [19.45, 4.7]], 40);
  turn(m, Z, POM, [[12.37, 2.55], [12.09, 2.55], [11.88, 2.34], [11.88, 2.06]], 24);
  turn(m, Z, GRAPHITE, [[11.94, 2.07], [11.94, 0]], 24);
}

function floatingCorner(m: Mold) {
  carriage(m, true);
  // Opposite the spindle, the stem terminates in the diagonal core magnet.
  turn(m, diagonal, MAGNET, [[8.89, 0], [8.89, 1.74], [9.15, 1.94]], 24);
  turn(m, diagonal, POM, [[9.08, 1.92], [9.08, 2.26], [9.37, 2.42], [12, 2.42],
    [12.82, 3.83], [13.52, 4.32]], 24);
  flange(m, diagonal, 4.32, 12, 14.46);
  turn(m, diagonal, POM, [[15.4, 4.32], [15.75, 4.12], [15.75, 2.76], [16, 2.56],
    [17.58, 2.56], [17.95, 5.37], [18.24, 5.6], [18.75, 5.6], [19.06, 5.13], [19.7, 3.61]], 24);
}

function spindleCorner(m: Mold) {
  carriage(m, true);
  for (let k = 0; k < 3; k++) {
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
  const u = diagonal.clone().cross(Y).normalize(), v = diagonal.clone().cross(u);
  let last: number[] = [];
  for (let j = 0; j <= 60; j++) {
    const a = j * Math.PI / 10;
    const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    const p = d.clone().multiplyScalar(3.54).addScaledVector(diagonal, 28.11 + .061 * j);
    const ring = Array.from({ length: 8 }, (_, i) => {
      const theta = i * tau / 8;
      const n = d.clone().multiplyScalar(Math.cos(theta)).addScaledVector(diagonal, Math.sin(theta));
      return m.vertex(p.clone().addScaledVector(n, .41), n, STEEL, .68);
    });
    if (last.length) m.link(last, ring);
    last = ring;
  }
  turn(m, diagonal, POM, [[31.82, 0], [31.82, 4.62], [32.1, 4.86], [32.77, 4.86], [32.77, 0]], 30);
  turn(m, diagonal, TEAL, [[32.7, 5.18], [34.13, 5.18], [34.47, 4.94],
    [34.47, 2.42], [34.02, 2.31], [33.64, 2.31], [33.64, 0]], 6);
  turn(m, diagonal, STEEL, [[33.57, 1.87], [33.93, 1.87], [34.08, 1.7], [34.08, 0]], 20);
  turn(m, diagonal, GRAPHITE, [[34.04, .91], [34.12, .91], [34.12, 0]], 6);
  for (let i = 0; i < 6; i++) {
    const p = u.clone().applyAxisAngle(diagonal, tau * i / 6).multiplyScalar(3.62);
    turn(m, diagonal, i === 0 ? MAGNET : GRAPHITE, [[34.38, .43], [34.53, .36], [34.53, 0]], 10, p);
  }
}

const spindles = [0, 3, 5, 6];
function core(m: Mold) {
  const profile: [number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * i / 20;
    profile.push([-7.5 * Math.cos(a), 7.5 * Math.sin(a)]);
  }
  turn(m, Y, POM, profile, 36);
  for (const i of spindles) {
    const d = new Vector3(...CORNER_AXIS[i]).normalize();
    turn(m, d, POM, [[6.3, 3.98], [7.13, 3.9], [8.15, 3.1], [9.14, 3.1], [9.5, 2.8], [9.5, 1.55]], 24);
    turn(m, d, TEAL, [[9.21, 2.44], [9.68, 2.44], [9.84, 2.3], [9.84, 1.44]], 20);
    turn(m, d, STEEL, [[9.25, 1.39], [23.23, 1.39], [23.53, 1.27],
      [23.53, 1.51], [25.3, 1.51], [25.56, 1.34], [25.56, 0]], 18);
    const opposite = d.clone().negate();
    turn(m, opposite, POM, [[6.75, 3.07], [8.07, 2.89], [8.41, 2.62], [8.41, 1.98]], 24);
    turn(m, opposite, MAGNET, [[8.11, 2], [8.54, 1.92], [8.54, 0]], 24);
  }
}

// Sum pairs of tetrahedral spokes to reconstruct the three local basis
// vectors. Spinning a spindle in place leaves its axis unchanged. A turn of
// the opposite half, including a partially completed turn, carries the hub.
function hubMotion(cube: SkewbCube) {
  const spokes = spindles.map(i => new Vector3(...CORNER_AXIS[i]));
  return (out: Matrix4) => {
    spindles.forEach((id, i) => spokes[i].set(...CORNER_AXIS[id]).applyQuaternion(cube.corners[id].pivot.quaternion));
    for (let j = 1; j < 4; j++) spokes[j].add(spokes[0]).normalize();
    out.makeBasis(spokes[3], spokes[1], spokes[2]);
  };
}

export function buildSpeedSkewb(cube: SkewbCube): SpeedAssembly {
  // Reuse five moulds. Basis changes are proper rotations even for the four
  // free corners, which have the opposite sign product.
  const shell = new Mold(), fixed = new Mold(), free = new Mold(), block = new Mold(), hub = new Mold();
  for (let k = 0; k < 3; k++) cap(shell, k, true);
  spindleCorner(fixed);
  floatingCorner(free);
  centre(block);
  core(hub);
  const cover = shell.build(), stem = fixed.build(), runner = free.build(), centreBlock = block.build();
  const parts: SpeedPart[] = [{ geometry: hub.build(), rotation: hubMotion(cube) }];
  for (const { pieceId, pivot, group } of cube.corners) {
    const axis = new Vector3(...CORNER_AXIS[pieceId]);
    const shaft = spindles.includes(pieceId);
    const basisAxes = axes.map((e, i) => e.clone().multiplyScalar(axis.getComponent(i)));
    if (!shaft) [basisAxes[0], basisAxes[1]] = [basisAxes[1], basisAxes[0]];
    const basis = new Matrix4().makeBasis(basisAxes[0], basisAxes[1], basisAxes[2]);
    const stickers = speedPaints(group);
    const paints = basisAxes.map(n => stickers.find(s => s.userData.simStickerNormal.dot(n) > .99)!);
    const offset = axis.normalize().multiplyScalar(29.4);
    parts.push({ geometry: cover, pivot, paints, basis, offset });
    parts.push({ geometry: shaft ? stem : runner, pivot, basis,
      offset: shaft ? axis.clone().setLength(15.4) : offset });
  }
  for (const { pieceId, pivot, group } of cube.centers) {
    const k = Math.floor(pieceId / 2), axis = new Vector3(...CENTER_AXIS[pieceId]);
    const u = axes[(k + 2) % 3];
    const basis = new Matrix4().makeBasis(u, axis.clone().cross(u), axis);
    parts.push({ geometry: centreBlock, pivot, paints: speedPaints(group), basis,
      offset: axis.clone().multiplyScalar(22.3) });
  }
  return { parts, units: H / half, reframe: .67 };
}
