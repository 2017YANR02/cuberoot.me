import { Vector3 } from 'three';
import {
  type Mold, axes, X, Y, Z, turn, speedDimensions, POM, GRAPHITE, STEEL, TEAL, MAGNET, PAD, RESIN,
} from './speedMold';
import { capsule, carrier } from './speedCube4';
import { LayerMold, LC } from './layerMold';
import { triangularCornerFoot } from './layerCorner';
import { bigHub, boltSeat } from './layerDrive';
import { centerPlate, centerSleeve } from './layerCenterPlate';
import { trackCenter, trackCorner, trackKey, trackPlates, trackWing } from './speedTracks';

type Order = 5 | 6 | 7 | 8 | 9;
type Part = 'center' | 'edge' | 'corner';

// GAN562 and AoShi V4 / AoFu V5 proportions. The double corner hook and
// nested centre runners reference CN203916045U, CN201370957Y, IL171549A
// and the concentric rail layout in CN201524400U (7x7).
// Seats, shafts and their running clearances are visual approximations in mm.
const diagonal = new Vector3(1, 1, 1).normalize();
const edge = new Vector3(1, 0, 1).normalize();
const tangent = new Vector3(1, 0, -1).normalize();
const clearance = .225;
const cutFor = (m: Mold, n: Order) => m instanceof LayerMold ? m.cut : speedDimensions[n].cut;
const pitch = (m: Mold, n: Order) => 2 * cutFor(m, n) / (n - 2);

// The internal mould has tight fillets where it meets the coloured lids
// and softer ones on the sliding faces. Each shoulder retreats from the
// adjoining stem's swept circle as the neighbouring layer turns past 45°.
function insert(m: Mold, n: Order, kind: Part, u: number, v: number) {
  const { half, cap } = speedDimensions[n], cut = cutFor(m, n);
  const outer = [kind !== 'center', kind === 'corner', true];
  const width = pitch(m, n), lid = half - (m instanceof LayerMold ? m.plateDepth : cap) + .045;
  const bottom = kind === 'center' ? (n > 7 ? cut + 3.4 : 22.62) : cut + clearance;
  const coord = [u, v, 0];
  const fillet = kind === 'corner' ? 1.72 : width * .18;
  const grid = axes.map((_, k) => {
    const a = outer[k] ? bottom : coord[k] - width / 2 + clearance;
    const b = outer[k] ? lid : coord[k] + width / 2 - clearance;
    const r = outer[k] ? .34 : fillet;
    return [a, a + fillet / 2, a + fillet, b - r, b - r / 2, b];
  });
  function sample(p: Vector3, material: number) {
    const normal = new Vector3(), radius = new Vector3();
    for (let i = 0; i < 3; i++) {
      const a = grid[i], x = p.getComponent(i);
      const core = Math.max(a[2], Math.min(a[3], x));
      const r = x > core ? a[5] - core : fillet;
      radius.setComponent(i, r);
      normal.setComponent(i, (x - core) / r);
      p.setComponent(i, core);
    }
    normal.normalize();
    p.add(normal.clone().multiply(radius));
    normal.divide(radius).normalize();
    if (kind === 'edge') {
      const overhang = p.y - (p.x + p.z) / 2 + 2.6;
      if (overhang > 0) {
        p.y -= overhang;
        normal.addScaledVector(edge, -Math.max(0, normal.y) * .72).normalize();
      }
    } else if (kind === 'center') {
      const upper = cut - clearance;
      const slope = Math.max(0, lid - p.z);
      const bevel = n > 7 ? .46 : .78;
      for (const k of [0, 1]) {
        const weight = Math.max(0, (p.getComponent(k) - upper + width * .70) / (width * .70));
        p.setComponent(k, p.getComponent(k) - slope * weight * bevel);
        normal.z -= bevel * weight * Math.max(0, normal.getComponent(k));
      }
      normal.normalize();
    }
    return m.vertex(p, normal, material, .52);
  }
  for (let k = 0; k < 3; k++) for (const end of [0, 5]) {
    const a = (k + 1) % 3, b = (k + 2) % 3;
    const material = outer[k] && end === 5 ? POM : PAD;
    let prev: number[] = [];
    for (const x of grid[a]) {
      const row = grid[b].map(y => sample(axes[k].clone().multiplyScalar(grid[k][end])
        .addScaledVector(axes[a], x).addScaledVector(axes[b], y), material));
      if (prev.length) for (let i = 1; i < row.length; i++) {
        m.triangle(prev[i - 1], prev[i], row[i]);
        m.triangle(prev[i - 1], row[i], row[i - 1]);
      }
      prev = row;
    }
  }
}

// YJ's black MGC6 has long natural keys and darker outer rails. On the
// MGC7 only the deep ring around the blue-green cross is light. The
// section breaks below are fitted to the exploded views, in model mm.
const naturalRing = (m: Mold, six: number, seven: number) =>
  m instanceof LayerMold && m.hw.edition === 'black'
    ? m.hw.id === '666-mgc6' ? six : m.hw.id === '777-mgc7' ? seven : 0 : 0;

// The three corner/wing seats meet their counterparts on the next mould.
function corner(m: Mold, n: Order, seat: number) {
  if (n === 8 || n === 9) return trackCorner(m, n, seat);
  const cut = cutFor(m, n);
  for (let i = 0; i < 3; i++) {
    capsule(m, axes[i].clone().negate(), new Vector3(seat, seat, seat).setComponent(i, cut + clearance), 2.02);
    if (m instanceof LayerMold && n === 5 && m.hw.magnets === 240) {
      const inner = new Vector3().setScalar(seat - 2.86).setComponent(i, cut + clearance);
      capsule(m, axes[i].clone().negate(), inner, 1.41);
    }
  }
  if (m instanceof LayerMold && triangularCornerFoot(m)) return;
  if (!(m instanceof LayerMold) || m.core) {
    turn(m, diagonal, STEEL, [[8.07, 0], [8.07, 1.09], [8.36, 1.17]], 12);
  }
  carrier(m, diagonal, tangent, [
    [8.23, m instanceof LayerMold ? 2.6 : 1.33, m instanceof LayerMold ? 2.6 : 1.33],
    [9.81, 1.47, 1.47], [10.48, 2.71, 2.71],
    [11.04, 2.71, 2.71], [12.51, 1.58, 1.58], [14.08, 1.58, 1.58],
    [14.97, 2.93, 2.93], [15.54, 2.93, 2.93], [17.42, 1.68, 1.68],
    [29.57, 1.18, 1.18], [32.91, .99, .99], [35.72, 2.45, 2.45],
  ], true, naturalRing(m, 17.6, 11.2));
}

// The middle edge of the odd cubes is the deep central key. On a 6x6
// the smaller version of this key lies entirely beneath the two inner wings.
function key(m: Mold, n: Order) {
  const w = n === 5 ? 3.81 : n === 6 ? 1.63 : 2.36;
  const end = n === 6 ? 21.84 : 28.32;
  carrier(m, edge, tangent, [
    [8.11, 1.22, 1.02], [9.65, 1.74, 1.06], [10.82, 3.47, 1.22],
    [11.36, 3.49, 1.26], [13.02, 1.86, 1.37], [14.56, 1.86, 1.37],
    [15.67, 3.76, 1.51], [16.38, 3.76, 1.54], [17.63, 2.25, w],
    [20.27, 2.25, w], [21.12, 3.6, w], [end, 3.13, w],
  ], false, naturalRing(m, end, 11.5));
  if (m instanceof LayerMold ? m.innerTrack : n !== 5) for (const sign of [-1, 1]) {
    const axis = Y.clone().multiplyScalar(sign);
    capsule(m, axis, edge.clone().multiplyScalar(18.98).addScaledVector(axis, w), 1.03);
  }
}

export function bigGuide(m: Mold, n: 6 | 8): void {
  if (n === 8) trackKey(m, n);
  else key(m, n);
}

function wing(m: Mold, n: Order, v: number, seat: number) {
  if (n === 8 || n === 9) return trackWing(m, n, v, seat);
  const width = pitch(m, n);
  // The magnetic Warrior 6 uses one diametrically magnetised disc on
  // each side of the middle cut. Each edge has ten magnets near the
  // shell, one in each of its four wing stems and two in the hidden key.
  const radial = n === 6 && m instanceof LayerMold && m.innerTrack && m.hw.id === '666-warrior';
  for (const side of [-1, 1]) {
    const plane = v + side * (width / 2 - clearance);
    const pair = n === 6 && !radial && Math.abs(plane) < 1;
    for (const d of pair ? [-1.82, 1.82] : [0]) {
      capsule(m, Y.clone().multiplyScalar(side), new Vector3(seat + d, plane, seat - d),
        pair ? 1.73 : 2.02);
    }
  }
  // The Warrior 5 has a second row set deeper in the injection. These
  // mirror the outer 96, separate from the stem-to-key track below.
  if (m instanceof LayerMold && n === 5 && m.hw.magnets === 240) {
    for (const side of [-1, 1]) {
      const y = v + side * (width / 2 - clearance);
      capsule(m, Y.clone().multiplyScalar(side), new Vector3(seat - 2.86, y, seat - 2.86), 1.41);
    }
  }
  if (v === 0) return key(m, n);
  // The outer pair of wings on 6/7 ride shallow plates. The inner pair
  // extend further down, hooking into the recess behind the middle key.
  const outer = n !== 5 && v > width;
  const low = outer ? v - width / 2 + .28 : n === 5 ? 4.38 : n === 6 ? 2.43 : 2.94;
  const h = outer ? 21.57 : 14.99;
  const t = outer ? .84 : 1.13;
  carrier(m, edge, tangent, [
    [h, 2.53, t - .24, low + t], [h + .53, 3.31, t, low + t],
    [h + 1.16, 3.31, t, low + t], [h + 1.92, 2.09, t, low + t],
    [outer ? 23.68 : 20.37, 2.09, t, low + t],
    [outer ? 24.39 : 21.14, 3.52, t + .14, low + t + .36],
    [outer ? 25.03 : 22.21, 3.52, t + .18, low + t + .49],
    [28.33, 3.12, width * .245, v],
  ], false, outer ? 0 : naturalRing(m, 17.1, 0));
  if (m instanceof LayerMold ? m.innerTrack : n !== 5) {
    const seat = edge.clone().multiplyScalar(outer ? 23.22 : 18.98).addScaledVector(Y, low);
    capsule(m, Y.clone().negate(), seat, .98);
  }
}

// The fixed centre is the only visible mould with a screw and a removable
// cap. Its bolt, compression collar and index marks stay below the lifted lid.
function fixedCenter(m: Mold, n: Order) {
  const { half, cap } = speedDimensions[n];
  const top = half - (m instanceof LayerMold ? m.plateDepth : cap), r = pitch(m, n) / 2 - .31;
  if (n === 9) trackPlates(m, Z, n);
  const moSheng = m instanceof LayerMold && m.hw.id === '555-mosheng';
  // The magnetic 7505A-1 has a continuous coloured sleeve down to the
  // red spider. The shorter nonmagnetic version shows a natural-colour base.
  // A disassembled red, orange or green fixed centre reveals the matching
  // coloured shaft on these split moulds. Use the cubie's local face channel
  // so the other five sides have their own colour even after a whole turn.
  const matching = m instanceof LayerMold && m.painted && (moSheng ? m.magnetic || n === 7
    : /^(?:555-(?:mgc5|hong|vin|qiyi-m-pro|aochuang-v6|zhilong|warrior|yufeng)|777-(?:mgc7|spark-v2|qiyi-m-pro|aofu-v5|warrior|xiaosheng))$/.test(m.hw.id));
  const seat = matching ? 2 : m instanceof LayerMold ? LC.body : POM;
  if (moSheng) {
    turn(m, Z, seat, [[8.33, 1.87], [8.33, 2.12], [8.62, 2.26], [14.32, 2.26],
      [15.49, 2.46], [15.49, 1.87], [8.33, 1.87]], 20);
  } else if (m instanceof LayerMold && m.hw.id === '777-smc') {
    // White slip sleeve around the steel axle on the 56 mm SMC.
    turn(m, Z, LC.body, [[10.18, 1.84], [10.18, 1.98], [10.3, 2.02], [14.35, 2.02],
      [14.35, 1.84], [10.18, 1.84]], 20);
  }
  const plate = m instanceof LayerMold && centerPlate(m);
  if (plate && m instanceof LayerMold) {
    centerSleeve(m, r, plate);
  } else {
    turn(m, Z, seat, [[14.31, 0], [14.31, 1.99], [15.1, 2.61], [16.18, 2.61],
      [16.82, 2.12], [20.19, 2.12], [20.76, r * .81], [21.53, r * .81],
      [22.17, r * .71], [23.56, r * .71]], 16);
  }
  turn(m, Z, m instanceof LayerMold ? seat : PAD, [[23.27, 0], [23.27, r * .77], [24.38, r], [top - .41, r],
    [top, r * .93], [top, r * .8], [top - .79, r * .8], [top - .79, 0]], 24);
  if (m instanceof LayerMold) return boltSeat(m, top - .13, r * .78, matching ? 2 : undefined);
  turn(m, Z, RESIN, [[top - .82, r * .76], [top - .45, r * .76], [top - .27, r * .7],
    [top - .27, r * .45], [top - .79, r * .42]], 20);
  turn(m, Z, STEEL, [[top - .81, r * .41], [top - .34, r * .41],
    [top - .17, r * .37], [top - .17, 0]], 16);
  turn(m, Z, GRAPHITE, [[top - .17, r * .21], [top - .145, r * .21], [top - .145, 0]], 6);
  for (let i = 0; i < 6; i++) {
    const p = X.clone().applyAxisAngle(Z, i * Math.PI / 3).multiplyScalar(r * .58);
    turn(m, Z, i ? GRAPHITE : MAGNET, [[top - .27, r * .053], [top - .22, 0]], 6, p);
  }
}

function runner(m: Mold, n: Order, u: number, v: number) {
  if (n === 8 || n === 9) return trackCenter(m, n, u, v);
  // A radial key for each T / X / oblique centre. Their retaining flanges
  // are staggered in height so the outer rows can ride above the inner row.
  const direction = new Vector3(u, v, 0);
  const distance = direction.length();
  const outer = n !== 5 && Math.max(u, v) > pitch(m, n) + 1e-5;
  const axis = direction.normalize().cross(Z);
  const plate = m instanceof LayerMold && !outer && centerPlate(m);
  if (plate) {
    // A T or X centre hooks around the outside of the bowed plate.
    // Its toe stays underneath the flange while the neck clears its lip.
    const diagonal = !!(u && v);
    const tip = distance * (n === 5 ? .68 : .79);
    const heel = diagonal ? (plate.half + 1.36) * Math.SQRT2 : plate.half + 1.14;
    const z = diagonal ? (n === 5 ? 14.26 : 16.18) : (n === 5 ? 17.74 : 18.66);
    const width = diagonal ? 1.18 : 1.62;
    const mid = .5 * (tip + heel), bridge = .5 * (heel - tip) + .83;
    carrier(m, Z, axis, [
      [z - 1.33, width, 1.02, tip], [z - .94, width * 1.19, 1.27, tip],
      [z - .68, width * 1.19, 1.27, tip], [z - .42, width, bridge, mid],
      [z + .24, width, bridge, mid], [z + .48, width, .83, heel],
      [22.17, width, .83, heel], [23.72, width * 1.19, .98, n === 7 ? heel - .78 : heel],
    ]);
    return;
  }
  if (outer && n === 7) {
    // These shoes run between the second wing and the oblique centre.
    // Their heel is short and narrow, with a single flared reverse hook.
    const start = distance * .808;
    carrier(m, Z, axis, [
      [20.43, .66, .53, start], [20.89, .88, .66, start],
      [21.37, .88, .66, start], [21.72, .53, .43, start + .11],
      [22.24, .53, .43, start + .24], [23.64, 1.47, 1.23, distance * .89],
    ]);
    return;
  }
  const depth = outer ? 18.46 : n === 5 ? 17.82 : u && v ? 16.58 : 14.88;
  const a = outer ? .85 : u && v ? 1.35 : 1.87;
  const b = outer ? .91 : 1.18;
  const start = distance * (outer ? .77 : n === 5 ? .68 : n === 6 ? .92 : .84);
  carrier(m, Z, axis, [
    [depth, a, b, start], [depth + .42, a * 1.28, b * 1.12, start],
    [depth + .93, a * 1.28, b * 1.12, start],
    [depth + 1.36, a * .76, b * .76, start],
    [20.14, a * .76, b * .76, start],
    [20.68, a * 1.24, b * 1.25, start + .23],
    [21.19, a * 1.24, b * 1.25, start + .23],
    [21.81, a, b, start + .38], [23.53, a * 1.5, b * 1.5, distance * .91],
  ], false, outer ? 0 : naturalRing(m, 18.12, 0));
}

export function bigBody(m: Mold, n: Order, kind: Part, u: number, v: number): void {
  if (kind === 'center' && !u && !v) return fixedCenter(m, n);
  insert(m, n, kind, u, v);
  const { half, cap } = speedDimensions[n], cut = cutFor(m, n);
  const seat = (cut + half - (m instanceof LayerMold ? m.plateDepth : cap)) / 2;
  if (kind === 'corner') corner(m, n, seat);
  else if (kind === 'edge') wing(m, n, v, seat);
  else runner(m, n, u, v);
}

function shaft(m: Mold, axis: Vector3, even: boolean) {
  const u = axis.clone().cross(Math.abs(axis.y) < .9 ? Y : Z).normalize();
  turn(m, axis, GRAPHITE, [[5.25, 2.13], [7.21, 2.13], [7.5, 1.93], [7.5, .9]], 14);
  turn(m, axis, STEEL, [[7.35, .93], [14.27, .93], [14.27, 0]], 12);
  let prev: number[] = [];
  for (let j = 0; j <= 48; j++) {
    const ray = u.clone().applyAxisAngle(axis, j * Math.PI / 6);
    const p = axis.clone().multiplyScalar(7.73 + .13 * j).addScaledVector(ray, 1.53);
    const row = Array.from({ length: 5 }, (_, i) => {
      const theta = i * Math.PI * 2 / 5;
      const normal = axis.clone().multiplyScalar(Math.sin(theta)).addScaledVector(ray, Math.cos(theta));
      return m.vertex(p.clone().addScaledVector(normal, .27), normal, STEEL, .63);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  if (even) {
    turn(m, axis, POM, [[13.86, 0], [13.86, 1.77], [14.27, 2.1],
      [20.76, 2.1], [21.22, 1.97], [21.22, 0]], 16);
    turn(m, axis, RESIN, [[21.12, 1.73], [21.46, 1.73], [21.46, .98], [21.18, .98]], 16);
    turn(m, axis, STEEL, [[21.15, .9], [21.62, .9], [21.62, 0]], 12);
    turn(m, axis, GRAPHITE, [[21.62, .48], [21.64, 0]], 6);
  }
}

export function bigCore(m: Mold, n: Order): void {
  if (m instanceof LayerMold) return bigHub(m);
  const ball: [number, number][] = [];
  for (let j = 0; j <= 14; j++) {
    const t = j * Math.PI / 14;
    ball.push([-6.18 * Math.cos(t), 6.18 * Math.sin(t)]);
  }
  turn(m, Y, n === 5 ? MAGNET : TEAL, ball, 24);
  for (const axis of axes) for (const side of [-1, 1]) {
    const pole = axis.clone().multiplyScalar(side);
    shaft(m, pole, n % 2 === 0);
    if (n === 8) trackPlates(m, pole, n);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const axis = new Vector3(x, y, z).normalize();
    turn(m, axis, RESIN, [[5.69, 1.73], [7.3, 1.68], [7.57, 1.42], [7.57, 0]], 12);
    turn(m, axis, STEEL, [[7.48, 1.1], [7.79, 1.1], [7.79, 0]], 12);
  }
}
