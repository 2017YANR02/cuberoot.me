import { Matrix4, Quaternion, Vector3 } from 'three';
import { boss, printDial, radial } from '../nxn/gan16';
import { CUBE_FILL } from '../../support/cube-colors';
import { axes, GRAPHITE, MAGNET, Mold, PAD, POM, SEAM, STEEL, TEAL, turn, X, Y, Z } from '../nxn/speedMold';
import { speedPaints, type SpeedAssembly } from '../speedAssembly';
import { crossRecess, gesNut, magnetCam, phillipsHead, regulators, resin, sampledPaint, suspension, vinyl } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';
import { triangularShell } from '../speedShell';
import type PyraCube from './PyraCube';
import { EDGE_PAIRS, PYRA_A, vertexAxis } from './pyraGeometry';

// Reference layout: GAN Pyraminx M Enhanced (four spindles, six perforated
// edge shoes, three sets of magnet pairs), and CN114681896B. Dimensions in
// mm are estimates. The two turning planes are exactly those in pyraGeometry.
const R = 20, cut = R / 3, tip = R * 5 / 3, gap = .155;
const dirs = [0, 1, 2, 3].map(vertexAxis);
const up = dirs[0];
const outside = dirs.map(d => d.clone().negate());
type Kind = 'tip' | 'corner' | 'edge';

type Hardware = ReturnType<typeof hardware>;
function hardware(factory?: FactoryHardware) {
  const id = factory?.id, gan = !factory || id === 'pyram-gan', solar = id === 'pyram-solar-s';
  const dayan = id === 'pyram-dayan-v3', mgc = id === 'pyram-mgc-evo', bell = id === 'pyram-bell-v2';
  const qiyi = id === 'pyram-qiyi-pro', weilong = id === 'pyram-weilong';
  const maglev = !!factory?.mechanism.startsWith('maglev');
  const rs = id === 'pyram-rs', s = factory?.surface;
  const primary = s?.frame !== undefined ? resin.frame : solar ? resin.black :
    (weilong || rs) && maglev ? resin.violet : gan ? POM : resin.ivory;
  return {
    gan, solar, solarBlack: solar && factory?.edition === 'm',
    dayan, qiyi, mgc, weilong, rs, bell, factory, primary, maglev, sticker: s?.form === 'sticker',
    hub: s?.core !== undefined || s?.coreClear ? resin.core : dayan ? resin.purple : qiyi && maglev ? resin.lime : primary,
    outer: dayan ? resin.violet : solar ? resin.sapphire : qiyi ? maglev ? resin.red : resin.green : weilong ? resin.purple : primary,
    inner: dayan ? resin.purple : solar ? resin.sapphire : qiyi ? resin.red : primary,
    pad: gan ? PAD : primary,
    // GAN standard/explorer keep tip–centre and edge–core pairs only.
    side: !gan || !factory || factory.magnets === 60 || factory.edition.startsWith('enhanced'),
    core: !factory || factory.mechanism.includes('core'),
    corner: rs ? 1.73 : mgc ? 2.22 : weilong ? 1.31 : dayan ? 1.21 : solar ? 2.04 : 1.66,
    bevel: qiyi ? 1.08 : mgc ? 2.11 : bell ? 1.78 : 1.47,
    cap: rs ? 1.74 : qiyi ? 1.28 : solar ? 1.6 : dayan ? 1.43 : mgc ? 2.29 : 1.92,
  };
}

function shell(m: Mold, kind: Kind, hw: Hardware) {
  const edge = kind === 'edge', oct = kind === 'corner';
  const axis = edge ? X : up;
  const origin = axis.clone().multiplyScalar(edge ? 2 * R / Math.sqrt(3) : oct ? R : 2 * R);
  const faces = oct ? [...outside, ...dirs] : outside;
  const points = oct ? axes.flatMap(a => [1, -1].map(s => a.clone().multiplyScalar(s * Math.sqrt(3))))
    : dirs.map(d => d.clone().multiplyScalar(3));
  const balls = points.map((d, i) => {
    const r = oct ? (d.dot(up) > 0 ? hw.corner : 3.55) : edge ? (i < 2 ? hw.bevel : 2.22) : i ? hw.bevel : hw.cap;
    const center = origin.clone().addScaledVector(d, (oct ? 2 * cut : cut) - gap - r);
    return { r, center, normal: d.clone().normalize(), touches: (n: Vector3) => n.dot(d) > .9 };
  });
  const paint = outside.slice(edge ? 2 : 1);
  function buildSeat(center: Vector3, ring: Vector3[]) {
    const n = oct ? up : outside[0];
    // Open bearing seat under the cap, with a small turned lead-in.
    let last: number[] = [];
    const seat = [[0, 6.12, 0], [-.22, 5.91, .8], [-.45, 5.85, 1],
      [-5.55, 5.85, 1], [-5.7, 5.65, 0], [-5.7, oct ? 2.61 : 0, 0]];
    // The spindle passes right through the centre, including while the
    // assembly slides off it. Only the socket in the tip has a closed end.
    if (oct) seat.push([-5.88, 2.39, 1], [12.8 - center.dot(n), 2.39, 1]);
    for (const [h, r, side] of seat) {
      const row = ring.map(d => m.vertex(center.clone().addScaledVector(d, r).addScaledVector(n, h),
        n.clone().multiplyScalar(1 - side).addScaledVector(d, -side).normalize(), hw.primary, .44));
      if (last.length) m.link(last, row);
      last = row;
    }
  }
  triangularShell(m, {
    faces, balls, paint: hw.sticker ? [] : paint, pad: hw.pad, axis, clearance: edge ? 17.7 : oct ? 18.85 : 0,
    // In Solar S photos 05–07 the colour mouldings extend under the
    // removable tip plate and the transparent cup on the edge.
    join: !oct && hw.solarBlack ? 0 : R - gap - 1.95,
    opening(n) {
      if (!edge && n === (oct ? up : outside[0])) return { radius: 6.12, seat: buildSeat };
      if (oct && n === outside[0]) return { radius: 2.67 };
    },
  });
  if (hw.sticker) paint.forEach((n, channel) => {
    const tips = points.filter(d => n.dot(d) > .9).map(d =>
      origin.clone().addScaledVector(d, (oct ? 2 * cut : cut) - gap));
    vinyl(m, n, channel, tips, 1.55, 1.34);
  });
}

function finish(m: Mold, hw: Hardware) {
  const geometry = m.build();
  if (hw.factory && !hw.gan) {
    const surface = geometry.getAttribute('surface');
    for (let i = 0; i < surface.count; i++) {
      if (surface.getX(i) === hw.pad) surface.setY(i, Math.max(.79, surface.getY(i)));
    }
  }
  if (!hw.mgc) return geometry;
  // The EVO's contact panels have a dished finger rest. Reuse the shell's
  // tangent crown samples so every rounded seam remains closed.
  const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
  const p = new Vector3(), n = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    p.fromBufferAttribute(positions, i);
    n.fromBufferAttribute(normals, i);
    for (const face of outside) {
      const height = p.dot(face) - (R - gap);
      if (height <= 0 || n.dot(face) < .998) continue;
      p.addScaledVector(face, -height * 9);
      n.sub(face).multiplyScalar(-8).add(face).normalize();
      positions.setXYZ(i, p.x, p.y, p.z);
      normals.setXYZ(i, n.x, n.y, n.z);
      break;
    }
  }
  return geometry;
}

// Each pair shares the same point on a turning plane. The white retaining lip
// sits just above the sliding pad, with the magnet recessed inside its sleeve.
function contact(m: Mold, p: Vector3, n: Vector3, hw: Hardware) {
  turn(m, n, hw.primary, [[-.48, 2.31], [-.18, 2.31], [-.1, 2.19], [-.1, 1.94]], 20, p);
  turn(m, n, GRAPHITE, [[-.14, 1.99], [-.109, 1.96], [-.109, 1.67]], 20, p);
  turn(m, n, hw.gan ? MAGNET : resin.nickel, [[-.23, 1.79], [-.124, 1.69], [-.124, 0]], 20, p);
}

function magnetPoint(a: Vector3, b: Vector3) {
  const height = 19.35;
  return a.clone().multiplyScalar(height + cut / 3).addScaledVector(b, cut + height / 3).multiplyScalar(9 / 8);
}

// Bell V2, ZiiCube XMD003 photos 06–09. The red screw lives beside
// the orange capsule on the axial piece, exposed by half a turn.
function bellCam(axis: Vector3) {
  const m = new Mold();
  const center = magnetPoint(up, axis).addScaledVector(axis, -.083)
    .addScaledVector(up.clone().projectOnPlane(axis).normalize(), 4.69);
  turn(m, Z, resin.ruby, [[-.31, 0], [-.31, 1.57], [-.12, 1.59], [-.04, 1.51],
    [0, 1.38], [0, 0]], 28, undefined, .89);
  const slot = .256, arm = 1.08;
  const ridge = [[slot, arm], [slot, slot], [arm, slot], [arm, -slot],
    [slot, -slot], [slot, -arm], [-slot, -arm], [-slot, -slot], [-arm, -slot],
    [-arm, slot], [-slot, slot], [-slot, arm]];
  boss(m, resin.red, ridge.map(([x, y]) => new Vector3(x, y, 0)),
    [[-.02, .015, -.43], [.021, -.039, 1.35]]);
  const geometry = m.build().applyQuaternion(new Quaternion().setFromUnitVectors(Z, axis))
    .translate(center.x, center.y, center.z);
  return { name: 'magnet-cam', geometry, clear: true, adjust: { axis, center, channel: 'magnet' as const } };
}

function cornerContact(m: Mold, axis: Vector3, hw: Hardware) {
  const p = magnetPoint(up, axis);
  if (hw.solarBlack) {
    solarGrooves(m, p, axis, hw.primary);
    return solarSocket(m, p, axis);
  }
  if (!hw.bell) return contact(m, p, axis, hw);
  turn(m, axis, resin.red, [[-.63, 2.14], [-.18, 2.13], [-.1, 2.03], [-.1, 1.71]], 28, p, .67);
  turn(m, axis, resin.orange, [[-.19, 1.79], [-.113, 1.64], [-.113, 0]], 28, p, .93);
  const screw = p.clone().addScaledVector(up.clone().projectOnPlane(axis).normalize(), 4.69);
  turn(m, axis, resin.red, [[-.38, 1.78], [-.104, 1.72], [-.104, 1.49]], 24, screw, .47);
}

function solarSocket(m: Mold, p: Vector3, axis: Vector3) {
  turn(m, axis, resin.amethyst, [[-.81, 2.67], [-.23, 2.65], [-.1, 2.5], [-.1, 1.67]], 28, p, .99);
  turn(m, axis, resin.nickel, [[-.23, 1.74], [-.116, 1.64], [-.116, 0]], 24, p, 1);
}

// Solar S, T3301MS0-1 (6) and the black version in ZiiCube 08. The
// shallow lubrication pockets run around the hub, with the narrow end
// pointing along the track. Their spacing is estimated from the cutaway.
function solarGrooves(m: Mold, magnet: Vector3, n: Vector3, color: number) {
  const mid = magnet.clone().projectOnPlane(n).normalize();
  const outer = [
    [19.18, -.338], [19.18, -.117], [19.18, .104], [19.18, .325],
    [22.71, -.222], [22.71, .222], [26.77, -.086], [26.77, .086],
  ];
  for (const [radius, angle] of outer) {
    const y = mid.clone().applyAxisAngle(n, angle), x = y.clone().cross(n);
    const p = y.clone().multiplyScalar(radius).addScaledVector(n, cut);
    const rim: number[] = [], base: number[] = [];
    for (let j = 0; j < 20; j++) {
      const theta = j * Math.PI / 10, a = Math.cos(theta);
      const d = x.clone().multiplyScalar(1.78 * a).addScaledVector(y, Math.sin(theta) * (1 - .52 * a));
      const inward = n.clone().addScaledVector(d, -.58).normalize();
      rim.push(m.vertex(p.clone().add(d).addScaledVector(n, -.089), inward, color, .89));
      base.push(m.vertex(p.clone().addScaledVector(d, .76).addScaledVector(n, -.139), inward, color, .49));
    }
    m.link(rim, base);
    const c = m.vertex(p.clone().addScaledVector(n, -.144), n, color, .65);
    for (let j = 0; j < base.length; j++) m.triangle(c, base[j], base[(j + 1) % base.length]);
  }
}

function edgeContact(m: Mold, i: number, hw: Hardware) {
  const axis = outside[i], p = magnetPoint(dirs[1 - i], dirs[i]);
  if (hw.solarBlack) solarSocket(m, p, axis);
  else if (hw.mgc) {
    turn(m, axis, hw.primary, [[-.52, 2.87], [-.159, 2.71], [-.146, 1.96], [-.38, 1.87]], 28, p, .91);
  } else contact(m, p, axis, hw);
}

// On YJ8110 only the slotted insert turns. The six small numbers are
// moulded into the stationary edge, as shown in YongJun's exploded view.
function mgcCam(i: number): SpeedAssembly['parts'] {
  const insert = new Mold(), scale = new Mold(), axis = outside[i];
  const center = magnetPoint(dirs[1 - i], dirs[i]);
  const q = new Quaternion().setFromUnitVectors(Z, axis);
  turn(insert, Z, resin.nickel, [[-.59, 1.7], [-.23, 1.74], [-.14, 1.6], [-.14, 0]], 32);
  const slot = [new Vector3(-.23, -1.3), new Vector3(.23, -1.3), new Vector3(.23, 1.3), new Vector3(-.23, 1.3)];
  boss(insert, GRAPHITE, slot, [[-.153, .02, 0], [-.122, -.02, 1.4]]);
  turn(insert, Z, resin.transparent, [[-.42, 1.46], [-.18, 1.47], [-.09, 1.63],
    [-.09, 1.89], [-.39, 1.96]], 30);
  for (let j = 0; j < 6; j++) printDial(scale, resin.ivory, String(j + 1), -j * Math.PI / 3, 2.36, -.141, .53);
  const locate = (m: Mold) => m.build().applyQuaternion(q).translate(center.x, center.y, center.z);
  return [
    { name: 'magnet-index', geometry: locate(scale) },
    { name: 'magnet-cam', geometry: locate(insert), clear: true, adjust: { axis, center, channel: 'magnet' } },
  ];
}

// A drum built from curved sectors, each with a real through-hole. The outer
// and inner edges land on the same 48 divisions as the turned retaining rings.
function perforatedBand(m: Mold) {
  for (let j = 0; j < 12; j++) {
    let prev: number[] = [];
    for (const [r, hole, bevel, ao] of [[7.36, 0, 1, .62], [7.36, 1.02, 1, .57],
      [7.21, .88, 0, .42], [6.06, .88, 0, .26], [5.95, .98, -1, .36], [5.95, 0, -1, .47]]) {
      const row: number[] = [];
      for (let k = 0; k < 16; k++) {
        const t = (k % 4) * .5 - 1;
        const x = k < 4 ? 1 : k < 8 ? -t : k < 12 ? -1 : t;
        const y = k < 4 ? t : k < 8 ? 1 : k < 12 ? -t : -1;
        const len = Math.hypot(x, y);
        const a = (j + .5) * Math.PI / 6 + (hole ? x * hole / (7.36 * len) : x * Math.PI / 12);
        const out = new Vector3(0, Math.cos(a), Math.sin(a));
        const h = 13.22 + (hole ? y * hole / len : y * 1.25);
        const p = out.clone().multiplyScalar(r).addScaledVector(X, h);
        const n = bevel ? out.multiplyScalar(bevel)
          : X.clone().cross(out).multiplyScalar(-x).addScaledVector(X, -y).normalize();
        row.push(m.vertex(p, n, POM, ao));
      }
      if (prev.length) m.link(prev, row);
      prev = row;
    }
  }
}

// Each end of the exposed ridge has a small white latch just underneath
// the coloured skin. Its flanks continue the two cut planes into the notch.
function latch(m: Mold, n: Vector3) {
  const u = X.clone().projectOnPlane(n).normalize(), v = n.clone().cross(u);
  let prev: number[] = [];
  for (const [h, inset, bevel] of [[17.57, .28, Math.PI], [17.83, 0, 1.57],
    [18.48, 0, 1.24], [18.65, .15, 0]]) {
    const row: number[] = [];
    const left = (3 * (cut + .36) - h) / Math.SQRT2;
    const radius = (6.7 - left) * 2 / 3;
    const center = n.clone().multiplyScalar(h).addScaledVector(u, left + radius);
    for (const s of [-1, 0, 1]) for (let i = 0; i <= 6; i++) {
      const a = Math.PI + s * 2 * Math.PI / 3;
      const b = a + (i - 3) * Math.PI / 9;
      const out = u.clone().multiplyScalar(Math.cos(b)).addScaledVector(v, Math.sin(b));
      const p = center.clone().addScaledVector(u, (radius - 1.12) * Math.cos(a))
        .addScaledVector(v, (radius - 1.12) * Math.sin(a)).addScaledVector(out, .56 - inset);
      const normal = n.clone().multiplyScalar(Math.cos(bevel)).addScaledVector(out, Math.sin(bevel));
      row.push(m.vertex(p, normal, POM, .54));
    }
    if (prev.length) m.link(prev, row);
    if (inset) for (let i = 2; i < row.length; i++) m.triangle(row[0], row[i - 1], row[i]);
    prev = row;
  }
  const slot = n.clone().multiplyScalar(18.53).addScaledVector(u, 3.77);
  turn(m, v, GRAPHITE, [[-.82, 0], [-.82, .17], [-.75, .23], [.75, .23], [.82, .17], [.82, 0]], 10, slot);
}

function edgePiece(hw: Hardware) {
  const m = new Mold();
  shell(m, 'edge', hw);
  if (hw.gan) {
    latch(m, outside[2]);
    latch(m, outside[3]);
  }
  if (hw.side) for (const i of [0, 1]) edgeContact(m, i, hw);
  if (hw.mgc) {
    // The hollow runner in YJ8110 photo 08 has two nearly straight sides.
    // Keep both its rolled edge and the recessed floor in the same mould.
    const u = dirs[0].clone().projectOnPlane(X).normalize(), v = X.clone().cross(u);
    let previous: number[] = [];
    for (const [h, x, y, dx, shade] of [[15.87, 0, 0, -1, .52], [15.87, 4.49, 2.64, -1, .61],
      [15.54, 4.85, 2.95, -.38, .67], [12.04, 4.85, 2.95, -.16, .8],
      [11.79, 5.19, 3.31, -1, .92], [11.79, 6.63, 4.75, -1, .97],
      [12.01, 6.98, 5.08, -.44, .9], [13.96, 6.98, 5.08, 0, .88],
      [14.25, 6.79, 4.89, .85, .79], [14.42, 5.57, 3.67, .92, .67],
      [16.47, 5.14, 3.31, .11, .72], [18.28, 6.12, 4.73, .16, .84]]) {
      const row = Array.from({ length: 32 }, (_, j) => {
        const a = j * Math.PI / 16, c = Math.cos(a), s = Math.sin(a);
        const k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3);
        const p = X.clone().multiplyScalar(h).addScaledVector(u, x * c * k).addScaledVector(v, y * s * k);
        const n = u.clone().multiplyScalar(y * c * Math.abs(c)).addScaledVector(v, x * s * Math.abs(s)).normalize();
        if (x < 5) n.negate();
        n.multiplyScalar(1 - Math.abs(dx)).addScaledVector(X, dx).normalize();
        return m.vertex(p, n, hw.primary, shade);
      });
      if (previous.length) m.link(previous, row);
      previous = row;
    }
    return finish(m, hw);
  }
  if (hw.solarBlack) {
    // The cup opens towards the hub. Keep the four ribs and central
    // socket visible through the clear injection instead of a solid foot.
    const color = resin.sapphire;
    turn(m, X, color, [[14.83, 0], [14.83, 5.73], [14.62, 6.26], [12.04, 6.26],
      [11.58, 6.48], [11.43, 6.82], [11.43, 7.24], [11.66, 7.56], [12.03, 7.69],
      [13.53, 7.69], [13.69, 7.54], [13.89, 7.63], [14.21, 7.63], [14.66, 7.24],
      [15.06, 6.72], [15.78, 4.86], [16.57, 4.72], [17.94, 5.44]], 44, undefined, .94);
    turn(m, X, color, [[11.74, 0], [11.74, .96], [11.94, 1.24], [14.93, 1.24]], 24);
    for (const n of [Y, Z, Y.clone().negate(), Z.clone().negate()]) {
      turn(m, n, color, [[.87, .54], [6.42, .54]], 8, X.clone().multiplyScalar(12.27), .9);
    }
    return finish(m, hw);
  }
  if (!hw.gan) {
    const r = hw.solar ? 6.85 : hw.dayan ? 7.53 : 7.04;
    const color = hw.primary;
    // A solid flared runner with a shallow concentric relief. Only the GAN
    // mould has a perforated bearing cage. The core versions add a pole.
    turn(m, X, color, [[11.42, hw.core ? 2.3 : 0], [11.42, 3.01],
      [11.94, 3.46], [11.94, r - .8], [12.25, r - .25], [12.72, r],
      [13.46, r], [13.76, r - .4], [14.11, r - .4], [14.31, r],
      [14.91, r], [15.29, r - .44], [15.71, 4.36], [16.59, 4.43],
      [17.11, 5.38], [18.04, 5.58]], hw.mgc ? 18 : 36, undefined, .79);
    if (hw.core) {
      turn(m, X, hw.hub, [[10.41, 1.96], [10.41, 2.29], [10.81, 2.62], [11.66, 2.62]], 24);
      turn(m, X, resin.nickel, [[10.42, 0], [10.42, 1.92], [10.52, 1.98]], 24);
    }
    return finish(m, hw);
  }
  // Recessed pole, cross braces, annular runner and its flared neck.
  turn(m, X, MAGNET, [[10.42, 0], [10.42, 1.84], [10.52, 1.98]], 24);
  turn(m, X, GRAPHITE, [[10.55, 1.88], [10.35, 1.97], [10.35, 2.16]], 24);
  turn(m, X, POM, [[10.37, 2.11], [10.37, 2.44], [10.58, 2.64], [14.59, 2.64],
    [14.59, 5.83], [14.47, 5.95]], 48);
  turn(m, X, POM, [[11.97, 5.95], [11.59, 6.24], [11.59, 7.04], [11.97, 7.36]], 48);
  perforatedBand(m);
  turn(m, X, POM, [[14.47, 7.36], [14.78, 7.23], [15.18, 6.46], [15.71, 4.43],
    [16.59, 4.43], [17.11, 5.38], [17.9, 5.58]], 48);
  for (let i = 0; i < 4; i++) {
    const n = Y.clone().applyAxisAngle(X, i * Math.PI / 2);
    turn(m, n, POM, [[2.5, .55], [6.11, .55]], 10, X.clone().multiplyScalar(12.12));
  }
  return m.build();
}

// X-Man Bell V2 includes separate disks to stack on the three existing
// magnets inside each tip. Keep these on the independent tip pivot, not
// the corner cam that sets the strength of the main turning layer.
function bellDiscs() {
  const m = new Mold();
  for (const b of dirs.slice(1)) {
    const radial = b.clone().addScaledVector(up, 1 / 3).normalize();
    const p = up.clone().multiplyScalar(tip).addScaledVector(radial, 10.6);
    turn(m, outside[0], STEEL, [[-1.11, 0], [-1.11, 1.56], [-1.04, 1.67],
      [-.14, 1.67], [-.069, 1.58], [-.069, 0]], 32, p, .99);
  }
  return m.build();
}

function mountBellDiscs(hw: FactoryHardware, spread: number, pose: Matrix4) {
  const depth = Math.min(1, Math.max(0, hw.cap - 1));
  const travel = (4.16 + 11.94 * (1 - depth)) * spread - .11 * (1 - depth);
  pose.makeTranslation(outside[0].clone().multiplyScalar(travel));
  return depth > 0;
}

// Solar S 05–06 show a separate plate below the three coloured tip
// panels. The three sockets are moulded, but only one disc is visible.
function solarTipPlate(hw: Hardware) {
  const m = new Mold(), n = outside[0];
  const origin = up.clone().multiplyScalar(tip);
  const directions = dirs.slice(1).map(d => d.clone().projectOnPlane(n).normalize());
  if (directions[0].clone().cross(directions[1]).dot(n) < 0) directions.reverse();
  const corners = directions.map(s => Array.from({ length: 13 }, (_, i) => {
    const side = s.clone().applyAxisAngle(n, (i - 6) * Math.PI / 18);
    const rim = s.clone().multiplyScalar(13.09).addScaledVector(side, 1.96);
    return { side, rim, inward: rim.clone().normalize().negate() };
  }));
  const arc = corners.flatMap((corner, i) => {
    const { side, rim: start } = corner[12], end = corners[(i + 1) % 3][0].rim;
    const tabs = [[.07, 0], [.08, .93], [.16, .93], [.17, 0], [.29, 0], [.32, .89],
      [.38, .89], [.39, 0], [.45, 0], [.5, 0], [.55, 0], [.61, 0], [.62, .89], [.68, .89],
      [.71, 0], [.83, 0], [.84, .93], [.92, .93], [.93, 0]];
    return corner.concat(tabs.map(([t, d]) => {
      const rim = start.clone().lerp(end, t).addScaledVector(side, -d);
      return { side, rim, inward: rim.clone().normalize().negate() };
    }));
  });
  let prev: number[] = [];
  for (const [h, inset, tilt, bore] of [
    [-.89, .14, -1, 0], [-.78, 0, 0, 0], [-.26, 0, 0, 0], [-.145, .13, 1, 0],
    [-.145, 0, 1, 6.14], [-.28, 0, 0, 6], [-.89, 0, 0, 6],
    [-.89, 0, -1, 6.14], [-.89, .14, -1, 0],
  ]) {
    const row = arc.map(({ side, rim, inward }) => {
      const p = bore ? inward.clone().multiplyScalar(-bore) : rim.clone().addScaledVector(side, -inset);
      return m.vertex(p.add(origin).addScaledVector(n, h), tilt ? n.clone().multiplyScalar(tilt) :
        bore ? inward : side, hw.primary, .83);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  turn(m, n, hw.primary, [[-3.69, 6.34], [-.89, 6.34], [-.15, 6.63],
    [-.058, 6.54], [-.058, 5.82], [-.21, 5.64], [-3.67, 5.64], [-3.83, 5.76],
    [-3.83, 6.19], [-3.69, 6.34]], 32, origin, .85);
  for (const [i, d] of directions.entries()) {
    const p = origin.clone().addScaledVector(d, 10.6);
    turn(m, n, hw.primary, [[-2.19, 0], [-2.19, 2.29], [-.83, 2.29]], 20, p);
    if (!i) contact(m, p, n, hw);
    else {
      turn(m, n, hw.primary, [[-.65, 2.41], [-.19, 2.41], [-.065, 2.26],
        [-.065, 1.78], [-.155, 1.61]], 20, p);
      turn(m, n, SEAM, [[-.132, 1.64], [-.132, 0]], 20, p, .28);
    }
  }
  return m.build();
}

function axialPiece(center: boolean, hw: Hardware) {
  const m = new Mold();
  shell(m, center ? 'corner' : 'tip', hw);
  if (!center && hw.solarBlack) return finish(m, hw);
  for (const [i, b] of dirs.slice(1).entries()) {
    const radial = b.clone().addScaledVector(up, 1 / 3).normalize();
    const pos = up.clone().multiplyScalar(tip).addScaledVector(radial, hw.mgc ? 9.46 : 10.6);
    const n = center ? up : outside[0];
    if (hw.mgc) {
      // Two discs and an unoccupied third well in both exposed triangles.
      turn(m, n, hw.primary, [[-.83, 2.54], [-.17, 2.54], [-.116, 2.39],
        [-.116, 1.89], [-.18, 1.77], [-.43, 1.77]], 24, pos, .86);
      const pigment = i === 2 ? hw.primary : center ? GRAPHITE : resin.nickel;
      turn(m, n, pigment, [[-.38, 1.81], [-.145, 1.76], [-.145, 0]], 24, pos, i === 2 ? .49 : .91);
    } else contact(m, pos, n, hw);
    if (center && hw.side) cornerContact(m, b, hw);
  }
  if (center) {
    turn(m, up, hw.primary, [[12.8, 2.21], [12.8, 3.27], [13.1, 3.53], [15.18, 3.53],
      [15.64, 3.96], [16.58, 4.11], [17.45, 5.68], [19.2, 6.41]], 32);
    turn(m, up, GRAPHITE, [[15.18, 3.51], [15.23, 3.73], [15.49, 3.82]], 28);
  }
  return finish(m, hw);
}

function cartridge(hw: Hardware) {
  const m = new Mold();
  if (hw.mgc) {
    suspension(m, up, 27.62, 31.85, 3.04, false, .28, 5);
    return m.build();
  }
  if (hw.solar) {
    suspension(m, up, 28.06, 34.97, 2.52, false, .23, 5);
    return m.build();
  }
  if (hw.rs) {
    suspension(m, up, 27.79, 35.28, hw.maglev ? 3.86 : 2.89, hw.maglev, .21, 5);
    return m.build();
  }
  const end = hw.factory && !hw.gan ? 35.49 : 36.72;
  turn(m, up, STEEL, [[33.02, 0], [33.02, 2.06], [27.58, 2.06], [27.58, 4.82],
    [27.86, 5.21], [28.27, 5.21], [28.27, 2.35], [end, 2.35], [end + .13, 2.11], [end + .13, 1.32]], 32);
  suspension(m, up, 28.29, 33.13, hw.maglev ? 5.13 : 4.09, hw.maglev, .36);
  turn(m, up, hw.primary, [[33.14, 2.09], [33.14, 5.23], [33.33, 5.48], [33.94, 5.48], [34, 4.91]], 24);
  if (hw.factory) {
    if (hw.gan) {
      turn(m, up, GRAPHITE, [[36.79, 0], [36.79, 1.32], [36.87, 1.37], [36.87, 0]], 6);
    } else {
      const r = hw.factory.controls.tension ? 5.38 : 3.82;
      turn(m, up, hw.outer, [[33.94, 1.98], [33.94, r], [35.47, r],
        [35.61, r - .09], [35.61, 2.06]], 24);
    }
    return m.build();
  }
  turn(m, up, TEAL, [[33.89, 4.97], [34.18, 5.53], [36.18, 5.53], [36.58, 5.14],
    [36.58, 3.27], [36.26, 3.02], [34, 3.02]], 12);
  turn(m, up, GRAPHITE, [[34.04, 2.01], [34.04, 2.96], [36.07, 2.96], [36.07, 2.01]], 24);
  turn(m, up, SEAM, [[36.83, 1.56], [36.83, 0]], 6);
  for (let i = 0; i < 3; i++) {
    const p = Y.clone().cross(up).setLength(4.2).applyAxisAngle(up, i * 2 * Math.PI / 3);
    turn(m, up, i ? GRAPHITE : STEEL, [[36.52, .53], [36.63, .45], [36.63, 0]], 10, p);
  }
  return m.build();
}

// T3301MS0-1 (4) and (5). The blue three-legged ring presses the
// spring into the slotted sleeve. Its scale repeats 1–6 three times.
function solarControls(): SpeedAssembly['parts'] {
  const cup = new Mold(), ring = new Mold(), shaft = new Mold();
  const blue = resin.sapphire, clear = resin.transparent, pitch = Math.PI / 9;
  turn(cup, Z, clear, [[27.37, 1.54], [27.37, 4.76], [27.57, 5],
    [29.36, 5], [29.36, 3.16], [28.06, 3.16], [28.06, 1.54], [27.37, 1.54]], 36);
  for (let i = 0; i < 18; i++) {
    const a = i * pitch;
    const tooth = [[-.46, 3.06], [.46, 3.06], [.46, 4.97], [.11, 5.47],
      [-.11, 5.47], [-.46, 4.97]].map(([delta, r]) => radial(a + delta * pitch, r));
    const open = i % 6 === 0;
    boss(cup, clear, tooth, [[28.46, -.06, -.65], [28.69, 0, 0],
      [open ? 29.51 : 33.6, 0, 0], [open ? 29.62 : 33.76, -.11, 1.25]]);
    if (open) {
      const leg = [[-.43, 3.19], [.43, 3.19], [.43, 4.27], [-.43, 4.27]]
        .map(([delta, r]) => radial(a + delta * pitch, r));
      boss(ring, blue, leg, [[30.82, -.11, -1.15], [30.98, 0, 0], [35.14, 0, 0]]);
    }
  }
  turn(ring, Z, blue, [[34.97, 1.52], [34.97, 4.29], [35.1, 4.51], [36.08, 4.51],
    [36.21, 4.36], [36.21, 2.74], [36.09, 2.61], [35.52, 2.61], [35.52, 1.52],
    [34.97, 1.52]], 54, undefined, .95);
  for (let i = 0; i < 18; i++) printDial(ring, resin.powderBlue,
    String(i % 6 + 1), i * pitch, 3.56, 36.24, .97);
  turn(shaft, up, STEEL, [[10.89, 0], [10.89, .87], [11.23, 1.04], [16.31, 1.04],
    [16.42, 1.17], [35.51, 1.17], [35.51, 0]], 24);
  suspension(shaft, up, 11.15, 16.34, 1.24, false, .139, 9);
  // Point one "1" at the midpoint of a tip edge at the first setting.
  const north = outside[1].clone().projectOnPlane(up).normalize();
  const rot = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(north.clone().cross(up), north, up));
  const center = up.clone().multiplyScalar(36.58);
  const adjust = { channel: 'screw' as const, axis: up, lift: -.16 };
  const uncover = up.clone().multiplyScalar(6.28);
  return [
    { name: 'retainer', geometry: cup.build().applyQuaternion(rot), clear: true,
      adjust: { channel: 'tension', axis: up, lift: .098 } },
    { name: 'compression-ring', geometry: ring.build().applyQuaternion(rot), clear: true,
      uncover: up.clone().multiplyScalar(2.38), adjust: { channel: 'tension', axis: up },
      install: solarCompression },
    { name: 'shaft', geometry: shaft.build(), adjust, uncover },
    { name: 'screw', geometry: crossRecess(2.51).applyQuaternion(rot).translate(center.x, center.y, center.z),
      adjust, uncover },
  ];
}

// The legs rotate with the slotted sleeve. Only the lower spring seat
// rises as tension increases. The top ring follows the screw head.
function solarCompression(factory: FactoryHardware, _: number, pose: Matrix4) {
  pose.setPosition(up.clone().multiplyScalar(-.16 * (factory.screwTurns ?? 0)));
  return true;
}

// RS photos 05, 25 and 32. The transparent cup is open at the top.
// Its toothed rim sits below a broad Phillips head. The coil and the
// two opposed magnetic rings are interchangeable inside the cup.
function rsControls(): SpeedAssembly['parts'] {
  const cup = new Mold(), shaft = new Mold();
  turn(cup, Z, resin.clearBlue, [[27.12, 1.62], [27.12, 4.7], [27.36, 4.96],
    [31.63, 4.96], [31.71, 5.47], [31.84, 5.6], [32.26, 5.6], [32.39, 5.44],
    [32.39, 4.33], [32.24, 4.11], [27.79, 4.11], [27.79, 1.62], [27.12, 1.62]], 36);
  for (let tooth = 0; tooth < 9; tooth++) {
    const rim = [[-.23, 4.24], [.23, 4.24], [.2, 5.52], [-.2, 5.52]].map(([delta, r]) => {
      const a = tooth * 2 * Math.PI / 9 + delta;
      return new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
    });
    boss(cup, resin.clearBlue, rim, [[32.32, 0, 0], [32.87, 0, 0], [32.95, -.07, 1.22]]);
  }
  turn(shaft, up, STEEL, [[10.84, 0], [10.84, .89], [11.21, 1.16], [16.58, 1.16],
    [16.72, 1.29], [35.31, 1.29], [35.31, 2.83], [35.47, 2.83], [35.47, 0]], 24);
  suspension(shaft, up, 11.11, 16.52, 1.46, false, .16, 9);
  const rotation = new Quaternion().setFromUnitVectors(Z, up);
  const center = up.clone().multiplyScalar(36.54);
  const adjust = { channel: 'screw' as const, axis: up, lift: -.16 };
  return [
    { name: 'compression-ring', geometry: cup.build().applyQuaternion(rotation), clear: true,
      adjust: { channel: 'tension', axis: up, lift: .09 } },
    { name: 'shaft', geometry: shaft.build(), adjust },
    { name: 'screw', geometry: crossRecess(3.12).applyQuaternion(rotation).translate(center.x, center.y, center.z), adjust },
  ];
}

// Keep the illustrated spring between the two seats while tuning. The
// travel per detent here is fitted to the model, not a measured lead.
function springPreload(factory: FactoryHardware, _: number, pose: Matrix4) {
  const solar = factory.id === 'pyram-solar-s';
  const mgc = factory.id === 'pyram-mgc-evo';
  const bottom = mgc ? 27.62 : solar ? 28.06 : 27.79, top = mgc ? 31.85 : solar ? 34.97 : 35.28;
  const start = mgc ? bottom : bottom + (solar ? .098 : .09) * (factory.tension - 1);
  const end = top - .16 * (factory.screwTurns ?? 0);
  const scale = (end - start) / (top - bottom);
  const rotation = new Quaternion().setFromUnitVectors(Z, up);
  pose.makeRotationFromQuaternion(rotation).scale(new Vector3(1, 1, scale))
    .multiply(new Matrix4().makeRotationFromQuaternion(rotation.invert()))
    .setPosition(up.clone().multiplyScalar(start - bottom * scale));
  return true;
}

// Teardown YJ-MGC-Pyraminx-07. The blue-grey injection has four open
// bosses braced in pairs. The screw comes out with its spring at full spread.
function mgcSpindle(hw: Hardware) {
  const m = new Mold();
  for (const [i, a] of dirs.entries()) {
    turn(m, a, hw.hub, [[0, 2.79], [11.93, 2.79], [12.07, 2.67], [12.07, 1.42],
      [11.91, 1.28]], 28, undefined, .94);
    turn(m, a, hw.hub, [[11.91, 1.28], [5.53, 1.28], [5.53, 0]], 28, undefined, .32);
    for (const b of dirs.slice(i + 1)) {
      const d = a.clone().cross(b).normalize();
      // Terminate each brace within the tube wall, clear of the screw bore.
      const ends = [a, b].map(n => n.clone().multiplyScalar(8.17)
        .addScaledVector((n === a ? b : a).clone().projectOnPlane(n).normalize(), 2.32));
      const edge = ends.map(p => p.clone().addScaledVector(d, .38));
      const base = ends.map(p => p.clone().addScaledVector(d, -.38));
      for (const [side, sign] of [[edge, 1], [base, -1]] as const) {
        const n = d.clone().multiplyScalar(sign);
        m.triangle(m.vertex(new Vector3(), n, hw.hub, .54), m.vertex(side[0], n, hw.hub, .9),
          m.vertex(side[1], n, hw.hub, .9));
      }
      const n = a.clone().add(b).normalize();
      const [x, y, z, w] = [...base, ...edge].map(p => m.vertex(p, n, hw.hub, .96));
      m.triangle(x, y, w);
      m.triangle(x, z, w);
    }
  }
  return m.build();
}

function mgcScrew(): SpeedAssembly['parts'] {
  const m = new Mold();
  turn(m, up, STEEL, [[6.33, 0], [6.49, 1.12], [11.79, 1.12], [11.89, 1.28], [32.29, 1.28]], 24);
  suspension(m, up, 6.62, 11.87, 1.29, false, .11, 9);
  phillipsHead(m, up, 32.95, 3.27);
  return [{ name: 'screw', geometry: m.build(), adjust: { axis: up, channel: 'screw', lift: -.16 } }];
}

function core(hw: Hardware) {
  if (hw.mgc) return mgcSpindle(hw);
  const m = new Mold();
  const ball: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * i / 18;
    const r = hw.rs || hw.solar ? 4.21 : 6.35;
    ball.push([-r * Math.cos(a), r * Math.sin(a)]);
  }
  turn(m, Y, hw.hub, ball, 32);
  if (hw.dayan) for (const n of outside) {
    // Four further seats supplement the six edge-facing core magnets.
    turn(m, n, hw.hub, [[5.68, 2.14], [6.76, 2.07], [6.94, 1.82], [6.94, 1.41]], 20);
    turn(m, n, resin.nickel, [[6.81, 1.44], [6.98, 1.42], [6.98, 0]], 20);
  }
  for (const n of dirs) {
    // Both RS and Solar S 08 show four cylindrical arms. The screws
    // enter the open bosses directly. The primary Solar S hub colour
    // has no separate teardown, so it uses the plain frame pigment.
    if (hw.rs || hw.solar) {
      turn(m, n, hw.hub, [[2.4, 3.28], [5.33, 3.28], [5.52, 3.13], [14.86, 3.13],
        [15.21, 2.89], [15.21, 1.71], [15.08, 1.56], [12.86, 1.56]], 24);
      continue;
    }
    turn(m, n, hw.hub, [[4.42, 3.73], [7.63, 3.73], [8.02, 3.41], [9.42, 3.41], [9.81, 3], [9.81, 1.7]], 24);
    if (hw.bell) {
      turn(m, n, hw.hub, [[9.71, 2.94], [13.13, 2.87], [13.28, 2.49],
        [15.59, 2.49], [15.91, 2.27], [15.91, 1.73]], 24, undefined, .98);
    } else turn(m, n, GRAPHITE, [[9.71, 2.64], [10.25, 2.64], [10.39, 2.48], [10.39, 1.65]], 24);
    turn(m, n, STEEL, [[9.61, 1.74], [26.94, 1.74], [27.36, 1.56], [31.86, 1.56],
      [31.86, 1.93], [32.72, 1.93], [32.72, 0]], 20);
  }
  if (hw.core) for (const axis of axes) for (const sign of [-1, 1]) {
    const n = axis.clone().multiplyScalar(sign);
    turn(m, n, hw.hub, [[4.9, 3.35], [7.34, 3.35], [8.35, 2.92], [8.78, 2.56], [8.78, 1.99]], 24);
    turn(m, n, GRAPHITE, [[8.57, 2.13], [8.9, 2.13], [8.9, 1.89]], 20);
    turn(m, n, MAGNET, [[8.7, 1.95], [9.32, 1.95], [9.51, 1.76], [9.51, 0]], 20);
  }
  return m.build();
}

// Home moulds use vertex 0, or edge 0–1. This is the unique proper rotation
// taking that ordered pair into a,b. Two live axial directions also determine
// the spindle frame during face turns, unaffected by a tip or bearing spin.
const original = [CUBE_FILL.D, CUBE_FILL.B, CUBE_FILL.R, CUBE_FILL.F].map(v => Number.parseInt(v.slice(1), 16));
const ink = { D: original[0], B: original[1], R: original[2], F: original[3] };
const tones: Record<string, Partial<typeof ink>> = {
  'pyram-gan': { B: 0x1875e5, F: 0x00d300 },
  'pyram-weilong': { R: 0xc62923, D: 0xdbe627, B: 0x395fa4, F: 0x31ba47 },
  'pyram-rs': { R: 0xea3b39, D: 0xe2d83e, B: 0x275db1 },
  'pyram-solar-s': { B: 0x2f6bbd, D: 0xdcf232, F: 0x1fbd44 },
  'pyram-dayan-v3': { B: 0x2e5bb2, R: 0xbc3532, D: 0xd1d930, F: 0x33b45a },
  'pyram-mgc-evo': { B: 0x255eb5, R: 0xc4413e, D: 0xbdc430, F: 0x33d84f },
  'pyram-qiyi-pro': { B: 0x2e59a2, R: 0xc2413b, D: 0xdae918, F: 0x2db440 },
  'pyram-yufeng': { D: 0xfef000, F: 0x64ed54, B: 0x00c1ff, R: 0xe32f31 },
  'pyram-bell-v2': { D: 0xe5ee15, F: 0x64e132, R: 0xb4281f },
};

export function buildSpeedPyra(cube: PyraCube, factory?: FactoryHardware): SpeedAssembly {
  const hw = hardware(factory);
  const x = new Vector3(), y = new Vector3(), z = new Vector3();
  function frame(out: Matrix4, a: Vector3, b: Vector3) {
    x.addVectors(a, b).normalize();
    y.subVectors(a, b).normalize();
    z.crossVectors(x, y);
    y.sub(z).normalize();
    z.crossVectors(x, y);
    return out.makeBasis(x, y, z);
  }
  const a = new Vector3(), b = new Vector3();
  const parts: SpeedAssembly['parts'] = [{
    name: 'axles', geometry: core(hw), clear: factory?.surface?.coreClear,
    rotation(out) {
      a.copy(dirs[0]).applyQuaternion(cube.corners[0].pivot.quaternion);
      b.copy(dirs[1]).applyQuaternion(cube.corners[1].pivot.quaternion);
      frame(out, a, b);
    },
  }];
  const pieces = { tip: axialPiece(false, hw), corner: axialPiece(true, hw), edge: edgePiece(hw) };
  const adjuster = cartridge(hw);
  const tipPlate = hw.solarBlack ? solarTipPlate(hw) : undefined;
  const extras = hw.bell && factory?.controls.cap === 2 ? bellDiscs() : undefined;
  const rings = !factory ? [] : hw.gan ? gesNut(up, up.clone().multiplyScalar(36.38)) :
    hw.rs ? rsControls() : hw.solar ? solarControls() : hw.mgc ? mgcScrew() :
    regulators(factory, up, up.clone().multiplyScalar(36.36), 5.33, hw.outer, hw.inner);
  const cams = !factory ? [] : hw.bell ? dirs.slice(1).map(bellCam) : hw.mgc ? [0, 1].flatMap(mgcCam) : hw.dayan ?
    magnetCam(factory, X.clone().negate(), X.clone().multiplyScalar(10.63), 3.54, hw.outer) :
    [0, 1].flatMap(i => magnetCam(factory, outside[i],
      magnetPoint(dirs[1 - i], dirs[i]).addScaledVector(dirs[i], .077), 2.91,
      hw.weilong ? hw.primary : resin.ivory));
  function add(kind: Kind, piece: PyraCube['edges'][number], basis: Matrix4, offset: Vector3, uncover?: Vector3) {
    const stickers = speedPaints(piece.group);
    const paints = dirs.slice(kind === 'edge' ? 2 : 1).map(d => {
      const face = d.clone().applyMatrix4(basis);
      return stickers.find(s => dirs[s.userData.pyraFace].dot(face) > .99)!;
    });
    const clear = kind !== 'tip' && hw.solarBlack;
    // The small triangle just below the tip belongs to the axial piece,
    // so a tip-only turn must leave the print in place.
    const face = hw.gan || hw.mgc || hw.rs ? 1 : hw.dayan ? 2 : 0;
    const vertex = hw.solar ? 2 : face === 0 ? 1 : 0;
    const marked = factory && kind === 'corner' && piece === cube.corners[vertex]
      && factory.id !== 'pyram-yufeng';
    const normal = outside[face], sky = dirs[vertex].clone().projectOnPlane(normal).normalize();
    const mark = marked ? {
      normal, up: sky, center: normal.clone().multiplyScalar(R).addScaledVector(sky, 2 * R * Math.SQRT2 / 3),
      width: hw.mgc ? 18.2 : hw.qiyi ? 15.25 : hw.solar ? 14.4 : hw.rs ? 11.87 : hw.dayan ? 12.52 : 13.31,
      roll: hw.qiyi ? -42 : 0,
    } : undefined;
    parts.push({ name: kind, geometry: pieces[kind], clear, paints, pivot: piece.pivot, basis, offset, uncover, mark });
    if (kind === (hw.bell ? 'corner' : 'edge')) {
      for (const cam of cams) parts.push({ ...cam, pivot: piece.pivot, basis, offset });
    }
  }
  for (const [i, n] of dirs.entries()) {
    const basis = frame(new Matrix4(), n, dirs[(i + 1) % 4]);
    add('corner', cube.corners[i], basis, n.clone().multiplyScalar(14));
    const tipOffset = n.clone().multiplyScalar(37);
    const uncover = n.clone().cross(Y).setLength(19.55);
    add('tip', cube.tips[i], basis, tipOffset, uncover);
    if (tipPlate) parts.push({ name: 'tip-plate', geometry: tipPlate, pivot: cube.tips[i].pivot, basis,
      offset: tipOffset, uncover: uncover.clone().multiplyScalar(.66).addScaledVector(n, -7.71) });
    if (extras) parts.push({ name: 'tip-inserts', geometry: extras, pivot: cube.tips[i].pivot,
      basis, offset: tipOffset, uncover, install: mountBellDiscs });
    const offset = n.clone().multiplyScalar(25.5), pivot = cube.corners[i].pivot;
    parts.push({ name: 'spring-carriage', geometry: adjuster, pivot, basis, offset,
      install: hw.rs || hw.solar || hw.mgc ? springPreload : undefined });
    for (const ring of rings) parts.push({ ...ring, pivot, basis, offset });
  }
  for (const [i, [j, k]] of EDGE_PAIRS.entries()) {
    const basis = frame(new Matrix4(), dirs[j], dirs[k]);
    add('edge', cube.edges[i], basis, dirs[j].clone().add(dirs[k]).setLength(22));
  }
  const pigments = factory && sampledPaint(ink,
    { D: 0xfeed16, B: 0x0756e9, R: 0xf62439, F: 0x04d76f }, hw.sticker ? undefined : tones[factory.id]);
  return { units: PYRA_A / (R * Math.sqrt(3)), parts, pigments, originalInk: s => original[s.userData.pyraFace] };
}
