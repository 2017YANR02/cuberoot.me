import { Vector3 } from 'three';
import { hasMetaHousing, type FactoryHardware } from '../turnFeel';
import { octants, socketBall, spindles } from './gan17Ball';
import { block, smartCore } from './smartCore';
import { Mold, turn, X, Y, Z } from './speedMold';

/** The sphere, feet and suspension are independent: e.g. 76 positioning
 * magnets can mean 48 face + 8 corner + 8 hub + 12 edge, with NO edge
 * drilling in the ball. Dimensions below are photo estimates in 56 mm. */
export const F = {
  shell: 170, shoe: 171, trim: 172, shaft: 173, ball: 174, socket: 175,
  pole: 176, pin: 177, clip: 178, well: 179, lens: 180,
  travel: 181, travelInk: 182, tension: 183, tensionInk: 184,
  bottom: 185, top: 186, wire: 187, driver: 188, key: 189,
  dial: 190, label: 191, rod: 192, edge: 193, edgeLabel: 194, slug: 195,
  cap: 196, capInk: 197, contact: 198, sleeve: 199, rotor: 200,
  colors: 201, // two sets of eight star-dial sectors, 201..216
  backEdge: 217, backLabel: 218,
  layer: 219, // individual intermediate magnetic rings, 219..222
  drum: 223, counter: 224, traveller: 225,
  cornerSeat: 226, edgeSeat: 227, cornerBoss: 228,
  rib: 232, // sockets and retaining clips under the clear MGC3 caps
  sidePole: 229, // TG's independent transverse magnet plungers, 229–231
} as const;

export type Ball = 0 | 8 | 20;
export function stations({ id, edition, mechanism }: FactoryHardware): Ball {
  if (mechanism.includes('core')) return 8;
  if (!mechanism.includes('repelling')) return 0;
  if (id === '333-vin3' || id === '333-huanglong-v2' || hasMetaHousing({ id, edition }) || id === '333-mgc3-beta'
    || id === '333-super-aolong-ai' || id === '333-super-weilong-v2-ai'
    || (id === '333-waverider-v2' && edition === 'pioneer')) return 8;
  return 20;
}

/** Re-use an existing injection but replace or omit a separately modelled
 * insert. Forward triangles to the destination so the original contour,
 * winding, ambient occlusion and rim attributes are retained exactly. */
export class InsertMold extends Mold {
  constructor(private readonly out: Mold, private readonly insert: (id: number) => number | undefined) {
    super();
  }
  override vertex(p: Vector3, n: Vector3, id: number, light: number, rim = 0) {
    const to = this.insert(id);
    return to === undefined ? -1 : this.out.vertex(p, n, to, light, rim);
  }
  override triangle(a: number, b: number, c: number) {
    if (a >= 0 && b >= 0 && c >= 0) this.out.triangle(a, b, c);
  }
}

function arm(m: Mold, axis: Vector3, screw: boolean, extended: boolean, guHong = false) {
  const end = extended ? 25.71 : 24.11;
  const shoulder = screw ? 9.96 : guHong ? 21.65 : end - 1.12;
  turn(m, axis, F.shaft, [[0, 3.74], [3.14, 3.74], [4.13, 3.1], [5.27, 2.83],
    [7.13, 2.32], [8.86, 1.99], [9.23, 1.79], [9.39, 1.5], [shoulder, 1.5],
    [shoulder + .12, 1.36], [shoulder + .12, 1.17]], 28);
  const u = new Vector3(axis.y, axis.z, axis.x);
  const v = axis.clone().cross(u);
  for (const direction of [u, v, u.clone().negate(), v.clone().negate()]) {
    // A tapered web joins each perpendicular pair of roots.
    const tangent = axis.clone().cross(direction);
    const rim = [[2.53, 3.48], [3.68, 3.47], [4.88, 3.01], [6.84, 2.34], [3.11, 2.29]];
    const side = (sign: number) => rim.map(([z, r]) =>
      m.vertex(axis.clone().multiplyScalar(z).addScaledVector(direction, r)
        .addScaledVector(tangent, sign * .41), tangent.clone().multiplyScalar(sign), F.shaft, .72));
    const a = side(-1), b = side(1);
    for (let i = 2; i < a.length; i++) {
      m.triangle(a[0], a[i - 1], a[i]);
      m.triangle(b[0], b[i - 1], b[i]);
    }
    m.link(a, b);
  }
  if (screw) {
    turn(m, axis, F.socket, [[8.73, 2.03], [9.72, 2.05], [9.96, 1.89], [9.96, 1.11],
      [9.82, .99], [8.34, .99]], 26);
    return;
  }
  if (guHong) {
    // The Pro+ diagram shows a fork below the orange socket. Two short
    // parallel lugs leave the stem visible between the flats on either side.
    turn(m, axis, F.shaft, [[shoulder, 1.18], [shoulder + .16, 1.18],
      [shoulder + .26, .76], [23.33, .76], [23.5, .93], [24.21, .93], [24.3, .82], [24.3, 0]], 24);
    for (const sign of [-1, 1]) {
      block(m, F.shaft, axis.clone().multiplyScalar(22.56).addScaledVector(u, sign * .91),
        u, axis, 1.88, 1.52, .52, .79);
    }
    turn(m, axis, F.shaft, [[23.24, .66], [23.24, 1.29], [23.33, 1.34], [23.54, 1.34],
      [23.64, 1.24], [23.64, .91]], 28);
    return;
  }
  turn(m, axis, F.shaft, [[shoulder, 1.18], [shoulder + .67, 1.18], [shoulder + .76, 1.36],
    [end, 1.36], [end + .18, 1.19], [end + .18, 0]], 24);
  for (const sign of [-1, 1]) {
    const n = u.clone().multiplyScalar(sign);
    block(m, F.shaft, axis.clone().multiplyScalar(13.3).addScaledVector(n, 1.43), n, axis, 5.6, .47, .24);
  }
}

const edges = [X, Y, Z].flatMap((a, i) => [-1, 1].flatMap(s => [-1, 1].map(t =>
  a.clone().multiplyScalar(s).addScaledVector([Y, Z, X][i], t).normalize())));

function socket(m: Mold, n: Vector3, z: number, edge: boolean) {
  const r = edge ? 1.17 : 1.41;
  turn(m, n, edge ? F.pin : F.pole, [[z - 1.76, 0], [z - 1.76, r], [z, r],
    [z + .09, r - .1], [z + .09, 0]], 22, undefined, .86);
  turn(m, n, F.socket, [[z - 2.46, 0], [z - 2.46, r + .31], [z - 2.29, r + .56],
    [z - .58, r + .56], [z - .21, r + .46], [z + .07, r + .46],
    [z + .19, r + .34], [z + .19, r + .15], [z + .055, r + .015], [z - .28, r + .015]], 24);
}

/** CN221655803U figs 2–5. The openings are cut into the two hemispheres,
 * with individual recessed plugs; a second bore set faces the edge feet. */
export function sphere(m: Mold, count: Ball, radius: number) {
  if (!count) return;
  const full = count === 20;
  for (const n of octants) socket(m, n, radius + .04, false);
  if (full) for (const n of edges) socket(m, n, radius - .02, true);
  for (const axis of spindles) {
    const r = full ? 2.12 : 2.86;
    turn(m, axis, F.socket, [[radius - 1.02, r], [radius - .19, r],
      [radius + .061, r - .1], [radius + .061, 1.72], [radius - .1, 1.61],
      [radius - .87, 1.61]], 28);
  }
  socketBall(m, radius, F.ball, F.ball, full);
}

export function factoryHub(m: Mold, hw: FactoryHardware) {
  const { id, edition, controls } = hw;
  const count = stations(hw);
  if (hw.smart) {
    // The X-Man shell has no diagonal bores. M Pro V3 AI adds a collar
    // for each corner magnet over the electronics.
    smartCore(m, 'xmd');
    if (count) for (const n of octants) socket(m, n, 10.44, false);
    return;
  }
  if (id === '333-ms3r') {
    // Six moulded sockets in a clear spider hold the sliding drive pins.
    // They stop at the shoulder of the centre instead of extending through it.
    for (const n of spindles) {
      arm(m, n, true, false);
      turn(m, n, F.shaft, [[9.58, 1.95], [10.18, 1.95], [10.3, 1.85],
        [10.3, 1.4], [10.16, 1.32], [7.4, 1.32]], 28);
    }
    return;
  }
  for (const n of spindles) arm(m, n, !!controls.screw, hw.brand === 'MoYu' && id !== '333-tg-v2', id === '333-guhong-pro-plus');
  if (id === '333-mgc3-beta' || hasMetaHousing(hw)) {
    // The milky META3 hub diffuses light through its thicker web. This
    // inset surface represents the thickness, not a separate core part.
    const milk = hasMetaHousing(hw) && hw.surface?.coreClear;
    if (milk) for (const n of spindles) {
      turn(m,n,F.sleeve,[[0,3.5],[3.11,3.5],[4.73,2.69],[7.06,2.13],
        [8.73,1.83],[9.66,1.81],[9.76,1.12],[5.23,1.12],[5.23,0]],24);
    }
    // The M-Core and META3 teardowns show eight individual bosses moulded
    // between the spokes. Open gaps remain around the arms.
    if (count) for (const n of octants) {
      turn(m, n, F.shaft, [[2.64, 3.08], [5.32, 2.45], [7.61, 1.91],
        [8.01, 1.94], [8.17, 1.58], [8.11, 1.42]], 24);
      if (milk) turn(m,n,F.sleeve,[[2.62,2.91],[5.24,2.27],[7.97,1.77],[7.98,1.47]],22);
      socket(m, n, 8.18, false);
    }
    return;
  }
  const r = id === '333-waverider-v2' ? 8.67 : id === '333-guhong-pro-plus' ? 9.28
    : id === '333-longlin' ? 9.34 : id === '333-vin3' ? 9.04 : 9.16;
  if (id === '333-vin3' && edition === 'lite') {
    // The clear surround visible below the transparent centre has no
    // corner magnets. Keep the clear moulded seats, without metal plugs.
    socketBall(m, r, F.ball, F.ball, false);
    for (const axis of spindles) {
      turn(m, axis, F.socket, [[r - .88, 2.79], [r - .12, 2.79], [r, 2.59],
        [r, 1.72], [r - .13, 1.56], [r - .62, 1.56]], 28);
    }
    for (const n of octants) {
      turn(m, n, F.ball, [[r - .23, 1.88], [r - .14, 1.46], [r - .1, .62],
        [r - .16, .52], [r - .36, .51], [r - .36, 0]], 24);
    }
    return;
  }
  sphere(m, count, r);
  if (id === '333-longlin' && count === 20) {
    // Red and blue retaining collars sit proud of the transparent ball.
    for (const [directions, surface, bore] of [[octants, F.cornerSeat, 1.42], [edges, F.edgeSeat, 1.2]] as const) {
      for (const n of directions) turn(m, n, surface, [[r-.26, bore+.53], [r+.13, bore+.53],
        [r+.24, bore+.42], [r+.24, bore], [r-.17, bore]], 28);
    }
  }
  if (id === '333-waverider-v2' && edition !== 'standard') {
    // Six alignment rings sit around the hub. The centre still has a
    // helical spring. They never move with the spring washers.
    for (const a of spindles) {
      turn(m, a, F.socket, [[8.73, 1.69], [8.73, 3.11], [8.98, 3.29], [9.93, 3.29],
        [10, 3.17], [10, 3], [9.78, 2.93], [9.15, 2.93]], 32);
      turn(m, a, F.pin, [[9.04, 1.6], [9.04, 2.92], [9.86, 2.92], [9.94, 2.84],
        [9.94, 1.72], [9.87, 1.62], [9.04, 1.6]], 32);
    }
  }
}
