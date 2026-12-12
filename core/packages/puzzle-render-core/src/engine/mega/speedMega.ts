import { Matrix4, Vector3 } from 'three';
import { type SpeedAssembly, speedPaints } from '../speedAssembly';
import { Mold, turn, GRAPHITE, MAGNET, PAD, POM, RESIN, STEEL, TEAL } from '../nxn/speedMold';
import { R_IN } from './megaGeometry';
import { CORNER_DIR, CORNER_FACES, EDGE_FACES, FACE_NORMAL } from './megaState';
import type MegaminxCube from './MegaminxCube';

// GAN Megaminx Maglev. CN220558523U figs. 2, 6, 10, 15–16 and the
// corner/edge capsule layout in CN109568928A. Approximate mm profiles.
// 70 mm between opposite faces, with the same cut planes as megaGeometry.
const H = 35, cut = .7 * H, gap = .15, shoulder = 1.18;
const cos = 1 / Math.sqrt(5), sin = 2 * cos;
const normals = FACE_NORMAL.map(n => new Vector3(...n));
const radial = (ns: Vector3[]) => ns.reduce((p, n) => p.add(n), new Vector3()).normalize();
const around = (n: Vector3) => normals.filter(q => q.dot(n) > .4 && q !== n);
const tau = Math.PI * 2;

// Intersect one coloured face with its neighbours. A corner is a rhombus
// bounded by two cuts and two colour joints. An edge widens towards the hub.
function cap(m: Mold, ns: Vector3[], id: number) {
  const corner = ns.length === 3, n = ns[id];
  const neighbours = ns.filter(v => v !== n);
  const a = neighbours[0].clone().addScaledVector(n, -cos).normalize();
  const b = n.clone().cross(a);
  function wall(q: Vector3, joint: boolean, sign: number) {
    const u = q.clone().addScaledVector(n, -cos).multiplyScalar(sign / sin);
    return { q, u, normal: q.clone().multiplyScalar(sign), joint, sign, angle: Math.atan2(u.dot(b), u.dot(a)) };
  }
  const walls = neighbours.flatMap(q => [wall(q, true, 1), wall(q, false, -1)]);
  if (!corner) for (const q of around(n)) {
    if (!ns.includes(q) && q.dot(neighbours[0]) > .4) walls.push(wall(q, false, 1));
  }
  walls.sort((x, y) => x.angle - y.angle);
  const cuts = walls.filter(w => !w.joint);
  const apex = radial(ns);
  const rim = .48, dish = .39;
  let last: number[] = [];
  function row(d: number, inset: number, roll: number, shade: number, material: number, shrink = 0) {
    const h = H - d;
    const limits = walls.map(w => w.joint ? h * (1 - cos) / sin
      : (w.sign * (cut - cos * h) - gap) / sin - inset);
    const base = n.clone().multiplyScalar(h);
    const join = walls.map((v, i) => {
      const j = (i + 1) % 4, w = walls[j];
      const c = v.u.dot(w.u);
      const meet = (r: number) => {
        const x = limits[i] - r, y = limits[j] - r;
        return base.clone().addScaledVector(v.u, (x - c * y) / (1 - c * c))
          .addScaledVector(w.u, (y - c * x) / (1 - c * c));
      };
      const r = Math.max(.05, Math.min(corner ? 2.53 : 4.05, (h - cut) * .44) - inset);
      const arc = [];
      if (v.joint || w.joint) {
        arc.push({ p: meet(0), normal: v.joint ? w.normal : v.normal });
      } else {
        const o = meet(r);
        for (let k = 0; k <= 7; k++) {
          const u = v.u.clone().lerp(w.u, k / 7).normalize();
          const normal = v.normal.clone().lerp(w.normal, k / 7).normalize();
          arc.push({ p: o.clone().addScaledVector(u, r), normal });
        }
      }
      return { arc, point: meet(0) };
    });
    const center = join.reduce((p, j) => p.add(j.point), new Vector3()).multiplyScalar(.25);
    const skip: boolean[] = [];
    const ring: number[] = [];
    function add(p: Vector3, side: Vector3, seam: boolean) {
      p.lerp(center, shrink);
      // Project to the spherical / cylindrical shoulder shared across
      // the mitre, so both paints meet with exactly the same normals.
      const normal = n.clone();
      if (d < shoulder) {
        const r = shoulder - d;
        const closest = p.clone().addScaledVector(n, -r);
        for (const adj of neighbours) {
          const excess = closest.dot(adj) - H + shoulder;
          if (excess <= 0) continue;
          const tangent = adj.clone().addScaledVector(n, -cos);
          closest.addScaledVector(tangent, -excess / (sin * sin));
          const third = neighbours.find(k => k !== adj);
          if (third && closest.dot(third) > H - shoulder) {
            closest.copy(apex).multiplyScalar((H - shoulder) / apex.dot(n));
          }
          break;
        }
        normal.subVectors(p, closest).normalize();
        p.copy(closest).addScaledVector(normal, r);
      }
      // Shallow dished grip, fading to zero height and slope at the rim.
      if (d === 0 && corner && shrink > 0) {
        const u = walls[0].u, v = walls[1].u, dp = p.clone().sub(center);
        const half = (H - cut - gap) / (2 * sin) - rim;
        const x = dp.dot(u) / half, y = dp.dot(v) / half;
        const sx = Math.max(0, 1 - x*x), sy = Math.max(0, 1 - y*y);
        p.addScaledVector(n, -dish * sx ** 2 * sy ** 2);
        normal.addScaledVector(u, -4 * dish * x * sx * sy ** 2 / half)
          .addScaledVector(v, -4 * dish * y * sy * sx ** 2 / half);
      }
      const dist = Math.min(...cuts.map(w => w.sign * (cut - p.dot(w.q)) - gap));
      const light = shade * (.52 + .48 * Math.min(1, Math.max(0, dist / .82)));
      normal.lerp(side, roll).normalize();
      ring.push(m.vertex(p, normal, material, light, Math.max(0, dist)));
      skip.push(seam);
    }
    for (const [i, item] of join.entries()) {
      const k = (i + 1) % 4, w = walls[k];
      const end = item.arc[item.arc.length - 1], next = join[k].arc[0];
      for (const point of item.arc) add(point.p.clone(), point.normal, point === end && w.joint);
      const steps = w.joint ? [.08, .21, .5, .79, .92] : [.06, .14, .33, .5, .67, .86, .94];
      for (const t of steps) add(end.p.clone().lerp(next.p, t), w.normal, w.joint);
    }
    if (!last.length && d === 0) {
      const c = m.vertex(center.addScaledVector(n, corner ? -dish : .02), n, id, 1, 4);
      ring.forEach((v, i) => m.triangle(c, v, ring[(i + 1) % ring.length]));
    } else if (last.length) m.link(last, ring, d > 0 ? skip : undefined);
    last = ring;
    return center;
  }
  const stops = corner ? [.8, .59, .4, .25, .15, .08, .035, 0] : [.51, .25, .13, .064, .033, 0];
  for (const t of stops) row(0, rim, 0, 1, id, t);
  for (let i = 1; i <= 5; i++) {
    const t = Math.PI * i / 10, s = Math.sin(t), c = Math.cos(t);
    row(rim * (1 - c), rim * (1 - s), s / (s + c), 1 - .31 * s ** 4, id);
  }
  row(1.61, .02, 1, .39, id);
  row(1.88, .14, 1, .24, id);
  last = [];
  // Keep the underside of the edge above the swept arc of a corner stem.
  const thickness = corner ? 8.48 : 6.21;
  for (const d of [1.88, 2.19, 3.76, 5.12, thickness - .41, thickness]) {
    const center = row(d, d === 1.88 ? .14 : .088, 1, .39 / d, PAD);
    if (d === thickness) {
      const c = m.vertex(center, n.clone().negate(), PAD, .085);
      last.forEach((v, i) => m.triangle(c, v, last[(i + 1) % last.length]));
    }
  }
}

// Capped cylindrical magnet on a shared corner/edge plane. Each opposing
// pair uses the same centre, including the two ends of a flipped edge.
function capsule(m: Mold, a: Vector3, b: Vector3, q: Vector3, side: number) {
  const h = 29.8;
  const axial = (h - cos * cut) / (1 + cos - 2 * cos * cos);
  const at = a.clone().add(b).multiplyScalar(axial).addScaledVector(q, cut - 2 * cos * axial);
  const axis = q.clone().multiplyScalar(side);
  turn(m, axis, POM, [[-.6, 2.14], [-.21, 2.14], [-.17, 2], [-.17, 1.85]], 18, at);
  turn(m, axis, RESIN, [[-.29, 1.93], [-.14, 1.9], [-.1, 1.7], [-.1, 1.18]], 18, at);
  turn(m, axis, STEEL, [[-.23, 1.26], [-.17, 1.2], [-.17, 0]], 16, at);
}

// Flared bearing shoes follow a spherical track. The edge shoe is wider
// across the two faces and has a pair of small guide ribs under the shell.
function foot(m: Mold, ns: Vector3[]) {
  const axis = radial(ns);
  const corner = ns.length === 3;
  const u = ns[0].clone().cross(ns[1]).normalize();
  const v = axis.clone().cross(u);
  if (corner) {
    turn(m, axis, MAGNET, [[15.48, 0], [15.48, 1.41], [15.67, 1.55]], 18);
    turn(m, axis, POM, [[15.55, 1.43], [15.55, 1.81], [15.85, 2.01], [17.55, 2.01],
      [18, 2.3], [18.63, 3.62], [19.04, 3.8]], 22);
  }
  const segments = 24;
  let last: number[] = [];
  function ring(r: number, x: number, y: number, tilt: number) {
    const row = Array.from({ length: segments }, (_, i) => {
      const t = tau * i / segments;
      const p = u.clone().multiplyScalar(x * Math.cos(t)).addScaledVector(v, y * Math.sin(t));
      p.addScaledVector(axis, Math.sqrt(r * r - p.lengthSq()));
      const n = u.clone().multiplyScalar(y * Math.cos(t)).addScaledVector(v, x * Math.sin(t)).normalize();
      n.lerp(p.clone().normalize().multiplyScalar(Math.sign(tilt)), Math.abs(tilt));
      return m.vertex(p, n.normalize(), POM, .17);
    });
    if (last.length) m.link(last, row);
    last = row;
  }
  const x = corner ? 3.95 : 3.19, y = corner ? 3.95 : 5.29;
  const r = corner ? 19.18 : 21.18;
  ring(r, 0, 0, -1);
  ring(r, x - .34, y - .34, -.87);
  ring(r + .32, x, y, -.21);
  ring(r + 1.92, x, y, .08);
  ring(r + 2.22, x - .27, y - .27, .78);
  ring(r + 2.51, 2.29, 2.29, .92);
  const end = corner ? 31.76 : 31.53;
  turn(m, axis, POM, [[r + 2.25, 2.29], [r + 2.83, 1.94], [end - 4.68, 1.94],
    [end - 4.16, 2.86], [end - 2.46, 3.6], [end - 1.62, 3.63], [end - 1.27, 2.16],
    [end + 2.77, 2.16], [end + 2.77, 0]], 22, undefined, .12);
  for (let i = 0; i < 2; i++) {
    const height = end - 4.39 + i * 1.01, lip = (corner ? 3.82 : 4.21) + i * .24;
    turn(m, axis, POM, [[height, 3.05], [height, lip - .24], [height + .24, lip],
      [height + .51, lip], [height + .74, 3.33]], 22, undefined, .12);
  }
}

function block(ns: Vector3[]) {
  const m = new Mold();
  for (let i = 0; i < ns.length; i++) cap(m, ns, i);
  if (ns.length === 3) {
    ns.forEach((q, i) => capsule(m, ns[(i + 1) % 3], ns[(i + 2) % 3], q, -1));
  } else {
    for (const q of around(ns[0])) if (Math.abs(q.dot(ns[1]) - cos) < .01) {
      capsule(m, ns[0], ns[1], q, 1);
    }
  }
  foot(m, ns);
  return m.build();
}

// Five rounded flanks taper into the nearly circular face of the removable
// centre lid. The underside is hollow to clear the two concentric dials.
function lid(n: Vector3) {
  const m = new Mold(), steps = 50;
  const u = around(n)[0].clone().addScaledVector(n, -cos).normalize();
  const v = n.clone().cross(u);
  let prev: number[] = [];
  function ring(h: number, size: number, pentagon: number, tilt: number, ao: number, rim = 0) {
    const row = Array.from({ length: steps }, (_, i) => {
      const theta = tau * i / steps, angle = tau * (Math.floor(i / 10) + .5) / 5;
      const radial = u.clone().multiplyScalar(Math.cos(theta)).addScaledVector(v, Math.sin(theta));
      const tip = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
      const p = n.clone().multiplyScalar(h).addScaledVector(tip, pentagon / Math.cos(Math.PI / 5))
        .addScaledVector(radial, size - pentagon);
      const normal = n.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(radial, Math.sin(tilt)).normalize();
      return m.vertex(p, normal, 0, ao, rim);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  ring(H + .091, 0, 0, 0, 1, 9);
  ring(H + .068, 4.84, 0, .009, 1, 4.78);
  ring(H, 9.21, 0, .029, 1, .45);
  ring(H - .046, 9.42, 0, .41, .99, .25);
  ring(H - .15, 9.57, 0, .82, .91, .1);
  ring(H - .35, 9.7, 0, 1.23, .82);
  ring(H - .64, 9.76, 0, 1.47, .7);
  ring(32.37, 10.78, 6.85, 1.27, .38);
  ring(30.85, 11.36, 8.41, 1.37, .14);
  ring(29.47, 10.78, 7.64, 1.67, .12);
  ring(29.19, 10.61, 7.37, 2.31, .5);
  ring(29.12, 10.27, 7.21, Math.PI, .45);
  ring(29.12, 8.13, 0, Math.PI, .41);
  ring(29.25, 7.86, 0, 4.47, .37);
  ring(34.02, 7.86, 0, 4.71, .32);
  ring(34.02, 0, 0, Math.PI, .32);
  return m.build();
}

function carriage(n: Vector3) {
  const m = new Mold();
  turn(m, n, POM, [[16.3, 1.73], [16.3, 3.9], [16.68, 4.26], [17.9, 4.26],
    [18.7, 3.4], [21.55, 3.42], [22.1, 4.81], [22.91, 5.94], [23.21, 5.94],
    [23.48, 5.43], [24.36, 5.43], [25.12, 7.12]], 30, undefined, .16);
  turn(m, n, PAD, [[25.12, 7.12], [26.18, 7.57], [27.98, 8.76], [28.58, 9.06],
    [28.91, 8.92], [28.91, 1.73], [16.3, 1.73]], 30, undefined, .14);
  // Pair of repelling rings with an adjustment collar and a click dial.
  turn(m, n, TEAL, [[28.78, 0], [28.78, 6.53], [29.05, 6.74], [29.52, 6.74],
    [29.71, 6.43], [29.71, 2.67], [31.93, 2.67]], 32);
  for (const h of [29.64, 31.27]) turn(m, n, STEEL, [[h, 2.57], [h, 5.1],
    [h + .17, 5.25], [h + .54, 5.25], [h + .7, 5.1], [h + .7, 2.57]], 28);
  turn(m, n, TEAL, [[31.94, 2.6], [31.94, 5.8], [32.17, 6.24], [33.29, 6.24],
    [33.64, 5.92], [33.64, 4.92], [33.51, 4.8], [33.51, 2.28], [32.91, 2.28], [32.91, 0]], 36);
  turn(m, n, STEEL, [[32.9, 2.01], [33.42, 2.01], [33.52, 1.88], [33.52, 0]], 18);
  turn(m, n, GRAPHITE, [[33.53, .97], [33.53, 0]], 6);
  const u = around(n)[0].clone().addScaledVector(n, -cos).normalize();
  for (let j = 0; j < 12; j++) {
    const d = u.clone().applyAxisAngle(n, tau * j / 12);
    turn(m, n, TEAL, [[29, .91], [29.49, .91], [29.65, .77], [29.65, 0]], 8, d.clone().multiplyScalar(6.63));
    const x = j % 2 ? .21 : .44;
    turn(m, n, j === 0 ? MAGNET : GRAPHITE, [[33.54, x], [33.54, 0]], 8, d.clone().multiplyScalar(3.57));
  }
  return m.build();
}

function ball() {
  const m = new Mold();
  const profile: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const t = Math.PI * i / 24;
    profile.push([-14 * Math.cos(t), 14 * Math.sin(t)]);
  }
  turn(m, normals[0], POM, profile, 48);
  turn(m, normals[0], STEEL, [[-.09, 14.02], [.09, 14.02]], 48);
  for (const n of normals) {
    turn(m, n, POM, [[13.3, 3.75], [14.16, 3.44], [15.21, 2.41],
      [15.34, 2.02], [15.34, 1.53]], 20);
    turn(m, n, STEEL, [[15.08, 1.53], [26.46, 1.53], [26.88, 1.26], [26.88, 0]], 16);
    turn(m, n, GRAPHITE, [[25.31, 1.57], [25.79, 1.57]], 16);
  }
  for (const dir of CORNER_DIR) {
    const n = new Vector3(...dir);
    turn(m, n, POM, [[13.57, 2.61], [14.19, 2.42], [14.53, 2.13], [14.53, 1.61]], 16);
    turn(m, n, MAGNET, [[14.32, 1.65], [14.96, 1.65], [15.11, 1.5], [15.11, 0]], 16);
  }
  return m.build();
}

function frame(a: Vector3, b: Vector3) {
  const x = b.clone().addScaledVector(a, -a.dot(b)).normalize();
  return new Matrix4().makeBasis(x, a.clone().cross(x), a);
}

// A shallow turn spins one centre in place. For R++ / D++ all the
// moving centres carry the hub; any two nonparallel spokes give its pose.
function axleMotion(cube: MegaminxCube) {
  const x = new Vector3(), y = new Vector3(), z = new Vector3();
  const home = frame(normals[0], normals[1]).transpose();
  return (out: Matrix4) => {
    z.copy(normals[0]).applyQuaternion(cube.centers[0].pivot.quaternion);
    x.copy(normals[1]).applyQuaternion(cube.centers[1].pivot.quaternion);
    y.crossVectors(z, x).normalize();
    x.crossVectors(y, z);
    out.makeBasis(x, y, z).multiply(home);
  };
}

export function buildSpeedMega(cube: MegaminxCube): SpeedAssembly {
  const parts: SpeedAssembly['parts'] = [{ geometry: ball(), rotation: axleMotion(cube) }];
  const cover = lid(normals[0]), dial = carriage(normals[0]);
  const centerFrame = frame(normals[0], around(normals[0])[0]).transpose();
  for (const { pieceId, group, pivot } of cube.centers) {
    const n = normals[pieceId];
    const basis = frame(n, around(n)[0]).multiply(centerFrame);
    parts.push({ geometry: cover, pivot, basis, paints: speedPaints(group), offset: n.clone().multiplyScalar(31) });
    parts.push({ geometry: dial, pivot, basis, offset: n.clone().multiplyScalar(16.4) });
  }
  for (const [entries, faces] of [[cube.edges, EDGE_FACES], [cube.corners, CORNER_FACES]] as const) {
    const home = faces[0].map(i => normals[i]);
    const source = frame(home[0], home[1]).transpose();
    const geometry = block(home);
    for (const { pieceId, group, pivot } of entries) {
      const ns = faces[pieceId].map(i => normals[i]);
      if (ns.length === 3 && ns[0].clone().cross(ns[1]).dot(ns[2]) * home[0].clone().cross(home[1]).dot(home[2]) < 0) {
        [ns[0], ns[1]] = [ns[1], ns[0]];
      }
      const basis = frame(ns[0], ns[1]).multiply(source);
      const stickers = speedPaints(group);
      const paints = ns.map(n => stickers.find(s => s.userData.simStickerNormal.dot(n) > .99)!);
      parts.push({ geometry, paints, pivot, basis, offset: radial(ns).multiplyScalar(ns.length === 3 ? 27 : 24) });
    }
  }
  return { parts, units: R_IN / H };
}
