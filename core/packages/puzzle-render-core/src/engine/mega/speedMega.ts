import { Matrix4, Quaternion, Vector3 } from 'three';
import { type SpeedAssembly, speedPaints } from '../speedAssembly';
import { Mold, turn, GRAPHITE, MAGNET, PAD, POM, RESIN, STEEL, TEAL, Z } from '../nxn/speedMold';
import { boss } from '../nxn/gan16';
import { magnetCam, phillipsHead, regulators, resin, sampledPaint, suspension } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';
import { defaultPlatonicColorSchemes } from '../../support/pg-colors';
import { R_IN } from './megaGeometry';
import { CORNER_DIR, CORNER_FACES, EDGE_FACES, FACE_NAME, FACE_NORMAL } from './megaState';
import type MegaminxCube from './MegaminxCube';

// GAN Megaminx Maglev. CN220558523U figs. 2, 6, 10, 15–16 and the
// corner/edge capsule layout in CN109568928A. Approximate mm profiles.
// 70 mm between opposite faces, with the same cut planes as megaGeometry.
const H = 35, cut = .7 * H, shoulder = 1.18;
const cos = 1 / Math.sqrt(5), sin = 2 * cos;
const normals = FACE_NORMAL.map(n => new Vector3(...n));
const radial = (ns: Vector3[]) => ns.reduce((p, n) => p.add(n), new Vector3()).normalize();
const around = (n: Vector3) => normals.filter(q => q.dot(n) > .4 && q !== n);
const tau = Math.PI * 2;

type Hardware = ReturnType<typeof hardware>;

function hardware(factory?: FactoryHardware) {
  const id = factory?.id, edition = factory?.edition;
  const gan = !factory || id === 'minx-gan-maglev', dayan = id === 'minx-dayan-pro-plus';
  const vin = id === 'minx-vin-azure', yuhu = id === 'minx-yuhu-v3';
  const diansheng = id === 'minx-galaxy';
  const yufeng = id === 'minx-shengshou-yufeng', aohun = id === 'minx-aohun-wr';
  const xman = id === 'minx-xman-galaxy-v2', large = xman && (edition === 'lm' || edition === 'l');
  const s = factory?.surface, sticker = s?.form === 'sticker', pocket = id === 'minx-pocket';
  const galaxyHub = xman && !sticker && s?.core !== undefined;
  const concave = !!edition?.includes('concave');
  const core = !factory || factory.mechanism.includes('core');
  const shell = vin || yuhu || yufeng || aohun || (xman && !sticker);
  const primary = s?.frame !== undefined || s?.frameClear ? resin.frame : gan ? POM : resin.ivory;
  const grip = pocket ? .24 : vin ? .39 : yuhu ? .34 : xman && !concave ? .38 :
    yufeng ? .37 : diansheng ? .49 :
    id === 'minx-aohun-wr' ? .39 : 0;
  return {
    gan, factory, dayan, vin, yuhu, yufeng, aohun, xman, diansheng, core, shell, primary, grip, sticker, ballShell: core || yuhu || pocket,
    galaxyHub, colouredCarrier: yufeng || aohun || (xman && !sticker && !galaxyHub) || yuhu || vin,
    dish: pocket ? .26 : gan ? .39 : concave ? 1.03 : dayan ? .54 : .08,
    shoulder: concave ? 1.47 : yuhu ? .92 : large ? .95 : shoulder,
    rim: large ? .37 : yuhu ? .62 : yufeng ? .31 : .48,
    joint: pocket ? 3.45 : yuhu ? 3.77 : vin ? 3.23 : xman ? 2.28 : yufeng ? 1.98 : 2.53,
    edgeJoint: xman ? 3.12 : yufeng ? 2.78 : 4.05,
    gap: xman || yufeng ? .095 : .15,
    sector: pocket ? 7.67 : yuhu || sticker ? 1.37 : vin ? 2.33 : dayan ? 3.89 :
      gan ? 0 : xman ? 2.93 : yufeng ? 4.19 : 5.76,
    hub: s?.core !== undefined || s?.coreClear ? resin.core :
      gan && factory ? resin.transparent : dayan ? resin.ruby : vin ? resin.sapphire : yuhu ? resin.violet : primary,
    outer: gan ? resin.teal : dayan ? resin.green : yuhu && factory?.mechanism.startsWith('maglev')
      ? resin.sapphire : yufeng ? resin.ruby : primary,
    inner: gan ? resin.ice : dayan ? resin.lime : primary,
    maglev: !!factory?.mechanism.startsWith('maglev'), magnetic: factory?.mechanism !== 'plain',
  };
}

// Intersect one coloured face with its neighbours. A corner is a rhombus
// bounded by two cuts and two colour joints. An edge widens towards the hub.
function cap(m: Mold, ns: Vector3[], id: number, hw: Hardware) {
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
  const { rim, dish, shoulder, gap } = hw;
  // Galaxy V2's moulding closes around each individual patch. YuFeng
  // carries the raised shoulder only across the edge and corner seam.
  const ridges = hw.xman ? walls : hw.yufeng && !corner ? cuts.filter(w => w.sign > 0) : cuts;
  let last: number[] = [];
  function row(d: number, inset: number, roll: number, shade: number, material: number, shrink = 0, lift = 0) {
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
      const film = hw.sticker && !!lift;
      // The one-piece mould meets its neighbour at a mitre. On the
      // sticker versions all four corners of each film are rounded.
      const r = film ? (corner ? .96 : 1.38) :
        Math.max(.05, Math.min(corner ? hw.joint : hw.edgeJoint, (h - cut) * .44) - inset);
      const arc = [];
      if (!film && (v.joint || w.joint)) {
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
      // A moulded ridge follows the two inside edges of each corner and
      // continues on the adjacent edge. Yuhu's ridge is a circular arc.
      if (hw.grip && d === 0) {
        const local = p.clone().addScaledVector(n, -H);
        const dist = ridges.map(w => ({ u: w.u, d: w.joint ?
          (H - p.dot(w.q)) / sin : (w.sign * (cut - p.dot(w.q)) - gap) / sin }));
        const nearest = dist.reduce((x, y) => x.d < y.d ? x : y);
        const direction = hw.yuhu ? local.clone().normalize() : nearest.u.clone().negate();
        const t = hw.yuhu ? local.length() - 16.88 : nearest.d - (hw.vin ? 1.97 : hw.xman ? 1.3 : 1.49);
        const width = hw.vin ? 1.61 : hw.yuhu ? 2.17 : hw.xman ? .84 : hw.yufeng ? 1.35 : .99;
        const w = Math.max(0, 1 - (t / width) ** 2);
        const seam = Math.min(...neighbours.map(q => H - p.dot(q)));
        const fade = hw.xman ? Math.max(0, Math.min(1, (seam - .49) / .58)) :
          Math.max(0, Math.min(1, (seam - .69) / 1.76));
        p.addScaledVector(n, hw.grip * w * w * fade);
        normal.addScaledVector(direction, 4 * hw.grip * t * w * fade / (width * width)).normalize();
      }
      const dist = Math.min(...cuts.map(w => w.sign * (cut - p.dot(w.q)) - gap));
      const light = shade * (.52 + .48 * Math.min(1, Math.max(0, dist / .82)));
      normal.lerp(side, roll).normalize();
      if (lift) p.addScaledVector(n, lift);
      ring.push(m.vertex(p, normal, material, light, Math.max(0, dist)));
      skip.push(seam);
    }
    for (const [i, item] of join.entries()) {
      const k = (i + 1) % 4, w = walls[k];
      const end = item.arc[item.arc.length - 1], next = join[k].arc[0];
      for (const point of item.arc) add(point.p.clone(), point.normal, point === end && w.joint);
      const steps = hw.grip && !w.joint ? Array.from({ length: 13 }, (_, k) => (k + 1) / 14) : w.joint ? [.08, .21, .5, .79, .92] : [.06, .14, .33, .5, .67, .86, .94];
      for (const t of steps) add(end.p.clone().lerp(next.p, t), w.normal, w.joint);
    }
    if (!last.length && d === 0) {
      const c = m.vertex(center.addScaledVector(n, lift + (corner ? -dish : .02)), n, material, 1, 4);
      ring.forEach((v, i) => m.triangle(c, v, ring[(i + 1) % ring.length]));
    } else if (last.length) m.link(last, ring, d > 0 ? skip : undefined);
    last = ring;
    return center;
  }
  const stops = hw.grip ? [.87, .77, .67, .57, .49, .43, .39, .34, .29, .24, .19, .14, .09, .04, 0] : corner ? [.8, .59, .4, .25, .15, .08, .035, 0] : [.51, .25, .13, .064, .033, 0];
  const base = hw.sticker ? hw.primary : id;
  if (hw.sticker) {
    // Follow the concavity and raised finger grips with a thin die-cut
    // film. The exposed border stays the colour of the moulded plastic.
    const border = corner ? .19 : .196;
    for (const t of stops) if (t > border + .021) row(0, rim, 0, 1, id, t, .128);
    row(0, rim, 0, 1, id, border + .017, .128);
    row(0, rim, .23, .98, id, border + .005, .115);
    row(0, rim, .87, .86, id, border, .062);
    row(0, rim, 1, .62, id, border, -.028);
    last = [];
  }
  for (const t of stops) row(0, rim, 0, 1, base, t);
  for (let i = 1; i <= 5; i++) {
    const t = Math.PI * i / 10, s = Math.sin(t), c = Math.cos(t);
    row(rim * (1 - c), rim * (1 - s), s / (s + c), 1 - .31 * s ** 4, base);
  }
  row(1.61, .02, 1, .39, base);
  row(1.88, .14, 1, .24, base);
  last = [];
  // Keep the underside of the edge above the swept arc of a corner stem.
  const thickness = corner ? 8.48 : 6.21;
  const inside = hw.shell ? id : hw.gan ? PAD : hw.primary;
  for (const d of [1.88, 2.19, 3.76, 5.12, thickness - .41, thickness]) {
    const light = hw.shell ? Math.max(.52, 1.61 / d) : (hw.factory ? 1.21 : .39) / d;
    const center = row(d, d === 1.88 ? .14 : .088, 1, light, inside);
    if (d === thickness) {
      const c = m.vertex(center, n.clone().negate(), inside, hw.factory ? .31 : .085);
      last.forEach((v, i) => m.triangle(c, v, last[(i + 1) % last.length]));
    }
  }
}

// Capped cylindrical magnet on a shared corner/edge plane. Each opposing
// pair uses the same centre, including the two ends of a flipped edge.
function capsule(m: Mold, hw: Hardware, a: Vector3, b: Vector3, q: Vector3, side: number) {
  const h = 29.8;
  const axial = (h - cos * cut) / (1 + cos - 2 * cos * cos);
  const at = a.clone().add(b).multiplyScalar(axial).addScaledVector(q, cut - 2 * cos * axial);
  const axis = q.clone().multiplyScalar(side);
  turn(m, axis, hw.primary, [[-.6, 2.14], [-.21, 2.14], [-.17, 2], [-.17, 1.85]], 18, at);
  if (hw.diansheng) {
    // The T220028MS cutaways show red corner seats opposing blue edge seats.
    turn(m, axis, GRAPHITE, [[-.32, 1.93], [-.14, 1.82], [-.12, 1.37]], 24, at);
    turn(m, axis, side < 0 ? resin.red : resin.blue,
      [[-.21, 1.42], [-.13, 1.37], [-.12, 1.19], [-.15, 1.09], [-.15, 0]], 24, at, .86);
    return;
  }
  turn(m, axis, hw.dayan ? resin.green : hw.gan ? RESIN : hw.primary, [[-.29, 1.93], [-.14, 1.9], [-.1, 1.7], [-.1, 1.18]], 18, at);
  turn(m, axis, STEEL, [[-.23, 1.26], [-.17, 1.2], [-.17, 0]], 16, at);
}

// Keep the colour partitions on the neck below each panel. This is visible
// through the small gaps at the ends of a centred edge even when assembled.
function splitNeck(m: Mold, axis: Vector3, faces: Vector3[], profile: [number, number][]) {
  const steps = 24 / faces.length;
  for (const [id, face] of faces.entries()) {
    const normal = face.clone().projectOnPlane(axis).normalize();
    const ds = Array.from({ length: steps + 1 }, (_, i) =>
      normal.clone().applyAxisAngle(axis, (i / steps - .5) * tau / faces.length));
    for (let j = 1; j < profile.length; j++) {
      const [h0, r0] = profile[j - 1], [h1, r1] = profile[j];
      const row = (h: number, r: number) => ds.map(d => {
        const p = axis.clone().multiplyScalar(h).addScaledVector(d, r);
        const n = d.clone().multiplyScalar(h1 - h0).addScaledVector(axis, r0 - r1).normalize();
        return m.vertex(p, n, id, .57);
      });
      const a = row(h0, r0), b = row(h1, r1);
      for (let i = 0; i < steps; i++) {
        m.triangle(a[i], b[i], a[i + 1]);
        m.triangle(b[i], b[i + 1], a[i + 1]);
      }
    }
  }
}

// Flared bearing shoes follow a spherical track. The edge shoe is wider
// across the two faces and has a pair of small guide ribs under the shell.
function foot(m: Mold, ns: Vector3[], hw: Hardware) {
  const axis = radial(ns);
  const corner = ns.length === 3;
  // YJ V3 06–07 and VIN 10, 18–19 show the shell pigments continuing
  // into the stem. A YuHu edge locks two coloured half-shoes together.
  const coloured = hw.yuhu || hw.vin;
  const plastic = coloured ? 0 : hw.primary;
  const split = hw.yuhu && !corner;
  const u = ns[0].clone().cross(ns[1]).normalize();
  const v = axis.clone().cross(u);
  if (corner && hw.diansheng) {
    // Figure 4 shows a silver pole at the end of a long, straight stem.
    turn(m, axis, resin.nickel, [[15.09, 0], [15.09, 1.34], [15.18, 1.46], [15.49, 1.46]], 24, undefined, .96);
    turn(m, axis, plastic, [[15.38, 1.4], [15.38, 1.82], [15.6, 1.93], [21.35, 1.93],
      [21.64, 2.29], [22.12, 2.46], [22.12, 0]], 24, undefined, .83);
  } else if (corner && hw.core) {
    turn(m, axis, MAGNET, [[15.48, 0], [15.48, 1.41], [15.67, 1.55]], 18);
    turn(m, axis, hw.dayan ? resin.green : plastic, [[15.55, 1.43], [15.55, 1.81], [15.85, 2.01], [17.55, 2.01],
      [18, 2.3], [18.63, 3.62], [19.04, 3.8]], 22);
  }
  const segments = 24;
  let last: number[] = [];
  function ring(r: number, x: number, y: number, tilt: number) {
    // Coincident vertices on the two joint lines keep the ABS boundary
    // sharp. The channel on each half follows the source sticker masks.
    const row = Array.from({ length: segments + (split ? 2 : 0) }, (_, i) => {
      const second = split && i > segments / 2;
      const t = tau * (second ? i - 1 : i) / segments;
      const p = u.clone().multiplyScalar(x * Math.cos(t)).addScaledVector(v, y * Math.sin(t));
      p.addScaledVector(axis, Math.sqrt(r * r - p.lengthSq()));
      const n = u.clone().multiplyScalar(y * Math.cos(t)).addScaledVector(v, x * Math.sin(t)).normalize();
      n.lerp(p.clone().normalize().multiplyScalar(Math.sign(tilt)), Math.abs(tilt));
      // The yellow YuFeng socket is rounded on three sides. Its lobes
      // follow the three corner wings as the corner turns.
      if (hw.diansheng) {
        // The triangular base of each corner engages the rounded rectangle
        // at the foot of each edge, both on the same spherical track.
        const c = Math.cos(t), s = Math.sin(t);
        const k = corner ? .91 + .107 * Math.sin(3 * t) : (c ** 6 + s ** 6) ** (-1 / 6);
        p.addScaledVector(u, x * c * (k - 1)).addScaledVector(v, y * s * (k - 1)).setLength(r);
        if (!corner) {
          n.copy(u).multiplyScalar(y * c ** 5).addScaledVector(v, x * s ** 5).normalize();
          n.lerp(p.clone().normalize().multiplyScalar(Math.sign(tilt)), Math.abs(tilt));
        }
      } else if (corner && (hw.yufeng || coloured)) {
        const lobe = coloured ? .91 + .152 * Math.sin(t * 3) : .93 + .095 * Math.cos(t * 3);
        p.addScaledVector(u, x * Math.cos(t) * (lobe - 1))
          .addScaledVector(v, y * Math.sin(t) * (lobe - 1)).setLength(r);
      }
      return m.vertex(p, n.normalize(), second ? 1 : plastic, hw.factory ? .78 : .17);
    });
    if (last.length) m.link(last, row);
    last = row;
  }
  const width = hw.yuhu ? 5.41 : hw.vin ? 4.86 : hw.yufeng ? 4.71 : hw.diansheng ? 4.16 : hw.aohun ? 4.24 : 3.95;
  const x = corner ? width : hw.vin ? 4.45 : 3.19, y = corner ? width : hw.yuhu ? 5.87 : hw.diansheng ? 4.24 : 5.29;
  const r = hw.diansheng ? 21.93 : corner ? 19.18 : 21.18;
  ring(r, 0, 0, -1);
  ring(r, x - .34, y - .34, -.87);
  ring(r + .32, x, y, -.21);
  if (hw.diansheng) {
    ring(r + .74, x, y, .08);
    ring(r + .92, x - .35, y - .35, .92);
    ring(r + 1.22, x - .35, y - .35, .08);
    ring(r + 1.38, x, y, -.85);
  }
  ring(r + 1.92, x, y, .08);
  ring(r + 2.22, x - .27, y - .27, .78);
  ring(r + 2.51, 2.29, 2.29, .92);
  const end = corner ? 31.76 : 31.53;
  const neck: [number, number][] = [[r + 2.25, 2.29], [r + 2.83, 1.94], [end - 4.68, 1.94],
    [end - 4.16, 2.86], [end - 2.46, 3.6], [end - 1.62, 3.63], [end - 1.27, 2.16],
    [end + 2.77, 2.16], [end + 2.77, 0]];
  if (coloured) return splitNeck(m, axis, ns, neck);
  turn(m, axis, plastic, neck, 22, undefined, .12);
  for (let i = 0; i < 2; i++) {
    const height = end - 4.39 + i * 1.01, lip = (corner ? 3.82 : 4.21) + i * .24;
    turn(m, axis, hw.primary, [[height, 3.05], [height, lip - .24], [height + .24, lip],
      [height + .51, lip], [height + .74, 3.33]], 22, undefined, .12);
  }
}

function block(ns: Vector3[], hw: Hardware) {
  const m = new Mold();
  for (let i = 0; i < ns.length; i++) cap(m, ns, i, hw);
  if (hw.magnetic && ns.length === 3) {
    ns.forEach((q, i) => capsule(m, hw, ns[(i + 1) % 3], ns[(i + 2) % 3], q, -1));
  } else if (hw.magnetic) {
    for (const q of around(ns[0])) if (Math.abs(q.dot(ns[1]) - cos) < .01) {
      capsule(m, hw, ns[0], ns[1], q, 1);
    }
  }
  foot(m, ns, hw);
  return m.build();
}

// Five rounded flanks taper into the nearly circular face of the removable
// centre lid. The underside is hollow to clear the two concentric dials.
function pentagonalProfile(m: Mold, n: Vector3, material: number) {
  const steps = 50;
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
      return m.vertex(p, normal, material, ao, rim);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  return ring;
}

function lid(n: Vector3, hw: Hardware) {
  const m = new Mold();
  let ring = pentagonalProfile(m, n, 0);
  const pent = hw.sector;
  if (hw.sticker) {
    ring(H + .219, 0, 0, 0, 1, 9);
    ring(H + .196, 4.84, pent * .5, .009, 1, 4.78);
    ring(H + .145, 8.01, pent * .84, .019, 1, .89);
    ring(H + .125, 8.1, pent * .85, .36, .99, .84);
    ring(H + .06, 8.13, pent * .85, 1.1, .92, .82);
    ring(H, 8.13, pent * .85, 1.57, .66, .82);
    ring = pentagonalProfile(m, n, hw.primary);
  }
  ring(H + .091, 0, 0, 0, 1, 9);
  ring(H + .068, 4.84, pent * .5, .009, 1, 4.78);
  ring(H, 9.21, pent, .029, 1, .45);
  ring(H - .046, 9.42, pent, .41, .99, .25);
  ring(H - .15, 9.57, pent, .82, .91, .1);
  ring(H - .35, 9.7, pent, 1.23, .82);
  ring(H - .64, 9.76, pent, 1.47, .7);
  if (hw.yuhu || hw.vin) {
    // A round cap over a broader colour-matched socket. Carry the rounded
    // shoulder down to the socket without exposing a deep pentagonal ledge.
    ring(34.09, 9.92, pent, 1.21, .91, .26);
    ring(33.61, 10.11, 4.26, .97, .87, .49);
    ring(32.37, 10.9, 7.94, 1.2, .71, .34);
    ring(30.85, 11.56, 10.01, 1.29, .64);
    ring(29.47, 12.19, 10.27, 1.37, .58);
    ring(29.19, 12.17, 10.21, 2.31, .52);
    ring(29.12, 11.83, 10.07, Math.PI, .45);
  } else {
    ring(32.37, 10.78, 6.85, 1.27, .38);
    ring(30.85, 11.36, 8.41, 1.37, .14);
    ring(29.47, 10.78, 7.64, 1.67, .12);
    ring(29.19, 10.61, 7.37, 2.31, .5);
    ring(29.12, 10.27, 7.21, Math.PI, .45);
  }
  ring(29.12, 8.13, 0, Math.PI, .41);
  ring(29.25, 7.86, 0, 4.47, .37);
  ring(34.02, 7.86, 0, 4.71, .32);
  ring(34.02, 0, 0, Math.PI, .32);
  return m.build();
}

function carriage(n: Vector3, hw: Hardware) {
  const m = new Mold();
  if (hw.galaxyHub) {
    // V2 10, V2LM 10 and CubeBRO 2:14 show an ivory pentagonal cup
    // under the entire coloured lid, with the spring exposed inside.
    turn(m, n, hw.primary, [[16.29, 1.61], [16.29, 3.66], [16.59, 4.09],
      [18.19, 4.09], [18.62, 3.34], [23.54, 3.34], [23.54, 1.61], [16.29, 1.61]], 28, undefined, .88);
    const ring = pentagonalProfile(m, n, hw.primary);
    ring(23.32, 1.58, 0, Math.PI, .58);
    ring(23.32, 4.9, 0, 2.71, .71);
    ring(24.97, 9.13, 6.27, 2.43, .84);
    ring(25.94, 10.22, 7.21, 1.94, .93);
    ring(28.87, 10.34, 7.28, 1.42, .94);
    ring(29.16, 10.13, 7.22, .37, .9);
    ring(29.16, 9, 7.1, -.35, .95);
    ring(28.93, 8.82, 7.11, -1.31, .93);
    ring(26.63, 8.71, 6.91, -1.14, .78);
    ring(25.04, 5.36, .48, -.26, .74);
    ring(25.04, 1.58, 0, -.16, .59);
    ring(23.32, 1.58, 0, -1.57, .49);
    turn(m, n, STEEL, [[25.03, 1.32], [32.9, 1.32]], 20);
    suspension(m, n, 25.11, 32.64, 2.6, false, .27, 5);
    turn(m, n, STEEL, [[32.59, 1.32], [32.59, 3.37], [32.73, 3.43],
      [33.02, 3.43], [33.12, 3.28], [33.12, 1.32]], 32, undefined, .94);
    return m.build();
  }
  if (hw.diansheng) {
    // Keep the bore open to the lower spring seat, visible with the cap off.
    turn(m, n, hw.primary, [[16.24, 1.48], [16.24, 3.84], [16.59, 4.08],
      [17.85, 4.08], [18.41, 3.3], [21.63, 3.3], [22.27, 4.93], [24.54, 4.93],
      [24.54, 3.86], [23.72, 3.86], [23.72, 1.48], [16.24, 1.48]], 30, undefined, .89);
    turn(m, n, hw.primary, [[22.16, 4.23], [23.07, 7.23], [24.41, 7.23],
      [25.28, 8.66], [28.94, 9.79], [29.17, 9.55], [29.17, 8.26],
      [24.95, 6.74], [24.23, 4.33], [22.16, 4.23]], 10, undefined, .81);
    turn(m, n, resin.nickel, [[23.71, 1.51], [23.71, 3.55], [23.98, 3.55],
      [24, 3.43], [24, 1.51], [23.71, 1.51]], 32);
    return m.build();
  }
  if (hw.colouredCarrier) {
    // The split shell continues into a hollow cup of the face colour.
    // Only the socket that bears against the core is a second moulding.
    turn(m, n, hw.yuhu || hw.vin ? 0 : hw.primary, [[16.29, 1.72], [16.29, 3.61], [16.55, 4.13],
      [18.24, 4.13], [18.61, 3.36], [23.65, 3.36]], 30, undefined, .88);
    turn(m, n, 0, [[21.88, 3.36], [22.67, 4.65], [23.48, 4.65], [25.38, 7.68],
      [26.13, 7.82], [28.75, 8.44], [29.21, 8.31], [29.21, 7.21],
      [26.63, 6.82], [26.63, 3.27], [26.82, 2.97], [26.82, 1.72]], hw.yufeng ? 5 : 10, undefined, .87);
    if (hw.aohun || hw.xman || hw.vin) {
      const r = 4.36;
      turn(m, n, 0, [[26.64, r], [28.94, r], [29.08, r - .18],
        [29.08, r - .84], [28.97, r - .96], [26.64, r - .96]], 30, undefined, .9);
      for (const q of around(n)) {
        const d = q.clone().projectOnPlane(n).normalize();
        turn(m, d, 0, [[r - .14, .45], [7.28, .45]], 4, n.clone().multiplyScalar(27.63), .89);
      }
    }
    turn(m, n, hw.aohun || hw.xman || hw.vin ? 0 : hw.outer, [[26.76, 1.72], [26.76, 4.75], [27.16, 4.82], [27.29, 4.51],
      [27.29, 1.73]], 32, undefined, .91);
    turn(m, n, STEEL, [[26.68, 1.32], [33.34, 1.32]], 20);
    suspension(m, n, hw.yufeng ? 28.67 : 27.34, 32.68, hw.maglev ? 4.4 : 2.6, hw.maglev, .27, 4);
    turn(m, n, hw.yufeng ? resin.ruby : STEEL, [[32.59, 1.32], [32.59, 3.37],
      [32.72, 3.44], [33.01, 3.44], [33.1, 3.27], [33.1, 1.32]], 32, undefined, .94);
    return m.build();
  }
  turn(m, n, hw.primary, [[16.3, 1.73], [16.3, 3.9], [16.68, 4.26], [17.9, 4.26],
    [18.7, 3.4], [21.55, 3.42], [22.1, 4.81], [22.91, 5.94], [23.21, 5.94],
    [23.48, 5.43], [24.36, 5.43], [25.12, 7.12]], 30, undefined, hw.factory ? .64 : .16);
  turn(m, n, hw.gan ? PAD : hw.primary, [[25.12, 7.12], [26.18, 7.57], [27.98, 8.76], [28.58, 9.06],
    [28.91, 8.92], [28.91, 1.73], [16.3, 1.73]], 30, undefined, hw.factory ? .58 : .14);
  if (hw.factory) {
    turn(m, n, hw.outer, [[28.78, 1.52], [28.78, 6.53], [29.05, 6.74], [29.43, 6.74],
      [29.55, 6.43], [29.55, 2.33], [32.6, 2.33], [32.6, 0]], 32, undefined, .89);
    suspension(m, n, 29.57, 32.57, hw.maglev ? 5.08 : 4.48, hw.maglev, .26, 4);
    turn(m, n, hw.inner, [[32.57, 2.33], [32.57, 5.41], [32.72, 5.49], [32.77, 0]], 32);
    return m.build();
  }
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

// T220028MS figure 3. In the master mesh the screw runs along U (+Y).
// The wire follows its moving washer without stretching across the bore.
function galaxySuspension(): SpeedAssembly['parts'] {
  const screw = new Mold(), spring = new Mold(), n = normals[0];
  const seat = 24, washer = 32.24, pitch = .16;
  turn(screw, n, STEEL, [[10.71, 0], [10.88, 1.15], [11.46, 1.27], [32.7, 1.27]], 24);
  turn(screw, n, resin.nickel, [[washer, 1.3], [washer, 3.05], [32.4, 3.09], [32.54, 2.93], [32.54, 1.3]], 32);
  phillipsHead(screw, n, 33.56, 3.18);
  suspension(spring, n, seat, washer, 2.95, false, .3, 5);
  return [
    { name: 'screw', geometry: screw.build(), adjust: { axis: n, channel: 'screw', lift: -pitch } },
    { name: 'spring', geometry: spring.build(), install(factory, _, pose) {
      const scale = 1 - pitch * (factory.screwTurns ?? 0) / (washer - seat);
      pose.makeScale(1, scale, 1).setPosition(0, seat * (1 - scale), 0);
      return true;
    } },
  ];
}

// The YuFeng's translucent ratchet is below the spring, separate from
// the washer under the screw. ZiiCube images 06 and 07 show the mating
// teeth in the cap. Their count and the ramp height are visual fits.
function yuFengRatchet(n: Vector3) {
  const m = new Mold(), center = n.clone().multiplyScalar(28.27);
  turn(m, Z, resin.ruby, [[-.92, 1.68], [-.92, 4.59], [-.75, 4.74], [.14, 4.74],
    [.36, 4.55], [.36, 3.35], [.92, 3.35], [1.02, 3.18], [1.02, 2.99], [.39, 2.97],
    [.39, 1.67], [-.92, 1.68]], 48, undefined, .95);
  for (let j = 0; j < 12; j++) {
    const p = (fraction: number, r: number) =>
      new Vector3(0, r, 0).applyAxisAngle(Z, (j + fraction) * tau / 12);
    boss(m, resin.ruby, [p(0, 4.55), p(.54, 4.82), p(.78, 5.49), p(.99, 5.49), p(.99, 4.55)],
      [[-.83, -.065, -.96], [-.73, 0, 0], [.08, 0, 0], [.18, -.04, 1.2]]);
  }
  const geometry = m.build().applyQuaternion(new Quaternion().setFromUnitVectors(Z, n))
    .translate(center.x, center.y, center.z);
  return { name: 'compression-ring', geometry, clear: true,
    adjust: { axis: n, center, channel: 'tension' as const, lift: .067 } };
}

// Five reinforcing webs meet each screw boss. A pair of neighbouring
// centres shares one web. The Galaxy V2 has dogleg ribs at the joint
// between the two halves (V2 12 and V2LM 10).
function hubWebs(m: Mold, hw: Hardware) {
  for (const [a, b] of EDGE_FACES) {
    const u = normals[a], v = normals[b];
    const across = u.clone().cross(v).normalize();
    const jog = hw.galaxyHub && u.y * v.y < 0;
    const points = jog ? [0, .31, .39, .61, .69, 1] : [0, .21, .5, .79, 1];
    const shift = [0, 0, 1.38, -1.38, 0, 0];
    const heights = jog ? [14.85, 14.49, 14.4, 14.4, 14.49, 14.85] :
      hw.yuhu || hw.galaxyHub ? [14.75, 14.42, 14.12, 14.42, 14.75] : [14.1, 13.64, 13.23, 13.64, 14.1];
    let prev: number[] = [];
    for (const [i, t] of points.entries()) {
      const axis = u.clone().lerp(v, t).normalize();
      const height = heights[i];
      const section = [[-.53, 7.8, -1], [-.53, height - .16, -.84], [-.38, height, 0],
        [.38, height, 0], [.53, height - .16, .84], [.53, 7.8, 1]];
      const row = section.map(([x, h, tilt]) => {
        const p = axis.clone().multiplyScalar(h).addScaledVector(across, x + (jog ? shift[i] : 0));
        const n = axis.clone().multiplyScalar(1 - Math.abs(tilt)).addScaledVector(across, tilt).normalize();
        return m.vertex(p, n, hw.hub, h < 8 ? .53 : .96);
      });
      if (prev.length) m.link(prev, row);
      prev = row;
    }
  }
}

function ball(hw: Hardware, casing: boolean) {
  const m = new Mold();
  const profile: [number, number][] = [];
  const ribbed = hw.yuhu || (hw.vin && !hw.core) || hw.galaxyHub;
  const r = hw.yuhu ? 13.22 : hw.ballShell ? 14 : 8.3;
  for (let i = 0; i <= 24; i++) {
    const t = Math.PI * i / 24;
    profile.push([-r * Math.cos(t), r * Math.sin(t)]);
  }
  if (casing) {
    turn(m, normals[0], hw.hub, profile, 48, undefined, .83);
    if (hw.diansheng) {
      // Transparent sphere, with sockets at the twenty vertices of the
      // dodecahedron. Keep the silver magnets in the opaque axle mesh.
      for (const dir of CORNER_DIR) turn(m, new Vector3(...dir), hw.hub,
        [[10.74, 1.88], [10.74, 2.24], [13.91, 2.3], [14.2, 2.12], [14.24, 1.94], [14.13, 1.8]], 24);
      return m.build();
    }
    if (!ribbed) turn(m, normals[0], STEEL, [[-.09, r + .02], [.09, r + .02]], 48);
    return m.build();
  }
  if (hw.diansheng) {
    turn(m, normals[0], resin.powderBlue, [[-5.6, 0], [-4.27, 4.2], [0, 5.6], [4.27, 4.2], [5.6, 0]], 24);
    for (const n of normals) {
      turn(m, n, resin.powderBlue, [[3.39, 2.68], [5.48, 2.72], [11.29, 2.72], [12.24, 2.97],
        [13.73, 2.97], [13.92, 3.36], [14.41, 3.39], [14.65, 3.08], [14.65, 1.48],
        [14.41, 1.35], [10.54, 1.35], [10.54, 0]], 28);
    }
    for (const dir of CORNER_DIR) {
      const n = new Vector3(...dir);
      turn(m, n, resin.blue, [[11.8, 1.78], [14.21, 1.81], [14.35, 1.68], [14.35, 1.35]], 24);
      turn(m, n, resin.nickel, [[12.2, 1.4], [14.35, 1.47], [14.45, 1.38], [14.45, 0]], 24);
    }
    return m.build();
  }
  if (ribbed) hubWebs(m, hw);
  if (hw.core) turn(m, normals[0], hw.primary, [[-7, 0], [-6, 4.9], [-2.7, 7],
    [2.7, 7], [6, 4.9], [7, 0]], 20);
  for (const n of normals) {
    if (hw.galaxyHub) {
      turn(m, n, hw.hub, [[6.92, 2.96], [14.85, 2.96], [15.28, 2.82],
        [15.36, 2.74], [15.36, 1.53]], 24, undefined, .89);
    } else {
      turn(m, n, ribbed ? hw.hub : hw.yufeng ? resin.white : hw.primary,
        [[5.49, 3.46], [7.32, 3.91], [12.96, 3.91], [13.3, 3.75], [14.16, 3.44], [15.21, 2.41],
        [15.34, 2.02], [15.34, 1.53]], 20);
    }
    turn(m, n, STEEL, [[15.08, 1.53], [26.46, 1.53], [26.88, 1.26], [26.88, 0]], 16);
    turn(m, n, GRAPHITE, [[25.31, 1.57], [25.79, 1.57]], 16);
  }
  if (hw.core) for (const dir of CORNER_DIR) {
    const n = new Vector3(...dir);
    turn(m, n, hw.yufeng ? resin.ruby : hw.primary, [[11.42, 2.3], [13.57, 2.61], [14.19, 2.42], [14.53, 2.13], [14.53, 1.61]], 16);
    if (hw.yuhu || hw.vin) {
      turn(m, n, hw.yuhu ? resin.ivory : hw.hub, [[14.32, 1.54], [14.7, 1.54], [14.83, 1.42],
        [14.83, 1.21], [14.59, 1.21]], 20);
      turn(m, n, hw.yuhu ? GRAPHITE : resin.nickel, [[14.43, 1.28], [14.67, 1.17], [14.67, 0]], 16);
    } else turn(m, n, MAGNET, [[14.32, 1.65], [14.96, 1.65], [15.11, 1.5], [15.11, 0]], 16);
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

const tones: Record<string, Partial<Record<typeof FACE_NAME[number], number>>> = {
  'minx-xman-galaxy-v2': { R: 0xde302b, F: 0x289451, BR: 0x3677d2, BL: 0xe2ee2f, I: 0xff8b2c,
    BF: 0x90d933, D: 0xaaa0a4, A: 0x96dbff },
  // Cubezz QYGX2M1W, QYGX2M1B and QYGX2MMB. The factory stickers use
  // a bluer green and cooler purple than the coloured shell moulds.
  'minx-xman-sticker': { F: 0x25bea1, R: 0xcd5259, BR: 0x4268bb, BL: 0xf0da22, L: 0x7257ad },
  'minx-aohun-wr': { R: 0xb82f2d, A: 0x599bd1, L: 0x6c3a87, I: 0xfd8846, E: 0xfa77c1, BL: 0xe3d247 },
  'minx-shengshou-yufeng': { E: 0xf874af, BF: 0x7ba643, R: 0xd0333c, A: 0x588ebc, I: 0xf27337,
    L: 0x833d93, F: 0x376349, BR: 0x3f5393, BL: 0xdec53d },
  'minx-gan-maglev': { BR: 0x1e55b5, R: 0xcc2b2a, L: 0x714093, BF: 0x7caf3c, I: 0xfe7634, E: 0xcb658c, F: 0x278443 },
  'minx-galaxy': { BR: 0x3180cf, L: 0x573a8a, F: 0x00963e, R: 0xd00d01 },
  'minx-dayan-pro-plus': { BF: 0x9ad367, F: 0x2a9a5a, A: 0x65a5cf, R: 0xd84749, I: 0xf76d29, L: 0x793a9a },
  'minx-yuhu-v3': { A: 0x5388b9, R: 0xc3332e, I: 0xe76b1c, BF: 0x75b93c, L: 0x6a348e },
  'minx-vin-azure': { L: 0x7b4aa1, R: 0xab3137, BR: 0x415b94, F: 0x3c8753 },
  'minx-pocket': { R: 0xcd3736, BR: 0x479fd1, F: 0x33925c, L: 0x6d3f9d },
};

export function buildSpeedMega(cube: MegaminxCube, factory?: FactoryHardware): SpeedAssembly {
  const hw = hardware(factory), rotation = axleMotion(cube);
  const parts: SpeedAssembly['parts'] = [
    { name: 'axles', geometry: ball(hw, false), rotation },
    { name: 'housing', geometry: ball(hw, true), rotation, clear: factory?.surface?.coreClear ?? (hw.core && (hw.gan && !!factory || hw.dayan || hw.vin)) },
  ];
  const cover = lid(normals[0], hw), dial = carriage(normals[0], hw);
  const rings = hw.diansheng ? galaxySuspension() : factory ? regulators(hw.yufeng ? { ...factory, controls: { screw: true } } : factory,
    normals[0], normals[0].clone().multiplyScalar(33.46), hw.yufeng ? 5.37 : 6.47, hw.outer, hw.inner) : [];
  if (hw.yufeng) rings.push(yuFengRatchet(normals[0]));
  if (hw.yuhu && hw.maglev) for (const ring of rings) {
    if (ring.name === 'compression-ring') {
      const d = normals[0].clone().multiplyScalar(-4.07);
      ring.geometry.translate(d.x, d.y, d.z);
      ring.clear = true;
    }
  }
  const centerFrame = frame(normals[0], around(normals[0])[0]).transpose();
  // The white cap is keyed to a pentagon, so use a photographed adjoining
  // face to orient the lettering instead of the viewer's current "up".
  const galaxyFilm = hw.xman && hw.sticker;
  const printTop = hw.aohun || (galaxyFilm && !hw.magnetic) ? 'F' : hw.vin || hw.dayan ? 'L' :
    hw.gan || hw.diansheng ? 'BL' : 'R';
  for (const { pieceId, group, pivot } of cube.centers) {
    const n = normals[pieceId];
    const basis = frame(n, around(n)[0]).multiply(centerFrame);
    const uncover = n.clone().cross(around(n)[0]).setLength(17.94);
    const mark = pieceId === 0 && factory && !hw.yufeng ? {
      normal: n, up: normals[FACE_NAME.indexOf(printTop)], center: n.clone().multiplyScalar(H),
      // On the dark gold sticker D points towards red. The black
      // print on both non-magnetic versions has X towards green.
      roll: galaxyFilm && hw.magnetic ? 120 : 0,
      width: hw.dayan ? 10.9 : galaxyFilm ? 11.87 : hw.xman ? 12.6 : hw.vin ? 14.57 : hw.yuhu ? 12.36 :
        hw.gan ? 13.42 : hw.diansheng ? 11.92 : 12.53,
    } : undefined;
    parts.push({ name: 'lid', geometry: cover, pivot, basis, paints: speedPaints(group), uncover, mark,
      offset: n.clone().multiplyScalar(33.5) });
    const offset = n.clone().multiplyScalar(16.4);
    parts.push({ name: 'carrier', geometry: dial, pivot, basis, offset,
      paints: hw.colouredCarrier ? speedPaints(group) : undefined, clear: hw.yufeng || hw.yuhu && hw.maglev });
    for (const ring of rings) parts.push({ ...ring, pivot, basis, offset });
  }
  for (const [entries, faces] of [[cube.edges, EDGE_FACES], [cube.corners, CORNER_FACES]] as const) {
    const home = faces[0].map(i => normals[i]);
    const source = frame(home[0], home[1]).transpose();
    const geometry = block(home, hw);
    const cams = factory && home.length === 3
      ? magnetCam(factory, radial(home).negate(), radial(home).multiplyScalar(17.35), 2.55, hw.outer)
      : [];
    for (const { pieceId, group, pivot } of entries) {
      const ns = faces[pieceId].map(i => normals[i]);
      if (ns.length === 3 && ns[0].clone().cross(ns[1]).dot(ns[2]) * home[0].clone().cross(home[1]).dot(home[2]) < 0) {
        [ns[0], ns[1]] = [ns[1], ns[0]];
      }
      const basis = frame(ns[0], ns[1]).multiply(source);
      const stickers = speedPaints(group);
      const paints = ns.map(n => stickers.find(s => s.userData.simStickerNormal.dot(n) > .99)!);
      const offset = radial(ns).multiplyScalar(ns.length === 3 ? 27 : 24);
      parts.push({ name: ns.length === 3 ? 'corner' : 'edge', geometry, paints, pivot, basis, offset });
      for (const cam of cams) parts.push({ ...cam, pivot, basis, offset });
    }
  }
  // Preserve the engine's mask/paint colours. Only original diagram inks
  // are replaced by stock pigments sampled from each face under white light.
  const inks = defaultPlatonicColorSchemes()[12] as Record<string, string>;
  const paint = {
    U: 0xf8fafc, I: 0xff7818, BL: 0xfeed16,
    F: hw.dayan ? 0x11b461 : 0x00ad53, C: 0xffecb9, A: 0x64baff, R: 0xfa202e,
    BR: 0x1263eb, L: 0x8425b4, BF: 0x9dee25, E: 0xff73ad,
    D: hw.gan && factory?.edition.startsWith('black-') ? 0x111316 : hw.gan ? 0x90929a : 0x94969f,
  };
  const original = FACE_NAME.map(key => Number.parseInt(inks[key].slice(1), 16));
  const pigments = factory && sampledPaint(Object.fromEntries(FACE_NAME.map((k, i) => [k, original[i]])),
    paint, tones[galaxyFilm ? 'minx-xman-sticker' : factory.id]);
  return {
    parts, units: R_IN / H, pigments,
    originalInk: s => original[Number(s.userData.stickerKey.split(':').at(-1))],
  };
}
