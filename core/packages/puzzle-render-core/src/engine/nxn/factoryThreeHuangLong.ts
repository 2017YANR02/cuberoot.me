import { Vector2, type Vector3 } from 'three';
import { F } from './factoryThreeCore';
import { boss, printDial, radial, relief } from './gan16';
import { block, circle, cornerAxis as C, crossBlade as B, edgeAxis as E, loft, type padPlane, sheet } from './smartCore';
import { type Mold, turn, X, Y, Z } from './speedMold';

const tau = Math.PI * 2;
const U = X.clone().projectOnPlane(C).normalize(), V = C.clone().cross(U);
const signed = (x: number, exponent: number) => Math.sign(x) * Math.pow(Math.abs(x), exponent);

/** HuangLong V2 VT and UV. YuXin plates 14–17 and retail photos 32790,
 * 32785. The black collar is visible on the edge. The opposite magnet
 * is behind the ivory skin of the corner. Geometry uses a 56-unit cube. */
export function huangLongPad(m: Mold, pad: ReturnType<typeof padPlane>, edge: boolean) {
  const { normal, outline, point } = pad;
  const center = new Vector2(23.1, 23.1), p = point(center);
  sheet(m, F.shell, outline, edge ? [circle(center, 1.86, 36)] : [], point, normal, .72);
  if (edge) {
    turn(m, normal, F.well, [[-2.31, 1.33], [-2.31, 1.86], [-.08, 1.86],
      [0, 1.76], [0, 1.39], [-.06, 1.33], [-2.31, 1.33]], 36, p);
    turn(m, normal, F.clip, [[-2.24, 0], [-2.24, 1.32], [-.15, 1.32],
      [-.075, 1.25], [-.075, 0]], 36, p, .93);
    return;
  }
  turn(m, normal, F.clip, [[-2.37, 0], [-2.37, 1.39], [-.57, 1.39], [-.57, 0]], 28, p);
}

/** The smooth triangular lip curls towards the ball. The centre stem is
 * ivory up to the clear lemon-coloured sleeve around its silver disc. */
export function huangLongCorner(m: Mold) {
  const profile = [
    [2.03, 13.56], [2.26, 13.57], [2.48, 13.46], [3.17, 13.33],
    [4.74, 12.88], [5.33, 12.67], [5.5, 12.46], [5.57, 12.03],
    [5.67, 11.89], [5.89, 11.86], [6.06, 11.98], [6.12, 12.18],
    [6.11, 12.93], [6.07, 13.11], [5.86, 13.31], [5.55, 13.43],
    [4.55, 13.89], [3.02, 14.36], [2.42, 14.45], [2.28, 14.57],
  ];
  loft(m, F.shoe, profile.map(([size, z]) => Array.from({ length: 72 }, (_, i) => {
    const a = tau * i / 72;
    const r = size * (1 + Math.min(1, (size - 2) / 3.6) * (.123 * Math.cos(3*a) + .026 * Math.cos(6*a)));
    return U.clone().multiplyScalar(r * Math.cos(a)).addScaledVector(V, r * Math.sin(a))
      .addScaledVector(C, z - .034 * (r*r - size*size));
  })), .85);
  turn(m, C, F.shoe, [[13.35, 2.04], [14.5, 2.32], [15.38, 2.29], [15.57, 2.06],
    [15.66, 1.92], [19.61, 1.92], [19.82, 2.1], [19.91, 2.36], [22.81, 2.42],
    [23.72, 3.76], [24.21, 3.92], [24.21, 0]], 36);
  turn(m, C, F.cornerBoss, [[10.12, 1.45], [10.12, 1.94], [10.22, 2.06], [11.87, 2.06],
    [11.95, 2.15], [12.09, 2.15], [12.18, 2.06], [13.69, 2.06], [13.69, 1.37],
    [10.2, 1.37], [10.12, 1.45]], 36);
  turn(m, C, F.rod, [[10.15, 0], [10.15, 1.27], [10.22, 1.34],
    [11.64, 1.34], [11.64, 0]], 32, undefined, .93);
}

/** The split continues right across the bridge and up to the edge pole.
 * The two sides of the rail have a curved waist and radiused ends. */
export function huangLongEdge(m: Mold) {
  const band = (h: number, width: number, length: number, round: number, slope: number) =>
    Array.from({ length: 64 }, (_, j) => {
      const a = j * tau / 64;
      const x = signed(Math.cos(a), round), y = signed(Math.sin(a), round);
      // The wings span the split red/white shells, not the gap between
      // the two corners. The curved tips rise into the centre undercuts.
      return E.clone().multiplyScalar(h - slope*y*y + .21*x*x)
        .addScaledVector(Y, -x * width * (1 - .18*y*y))
        .addScaledVector(B, y * length);
    });
  loft(m, F.shell, [
    band(13.09, 1.74, 1.61, .94, .06), band(13.19, 1.96, 4.47, .73, .66),
    band(13.42, 2.08, 5.92, .75, 1.37), band(13.63, 2.24, 6.33, .75, 1.65),
    band(13.92, 2.31, 6.56, .75, 1.75), band(14.71, 2.46, 6.48, .69, 1.75),
    band(14.95, 2.43, 6.24, .69, 1.64), band(15.16, 2.38, 5.95, .72, 1.43),
    band(15.28, 2.04, 3.37, .71, .46), band(15.47, 1.78, 2.57, .69, .16),
    band(17.43, 1.77, 2.41, .58, .17), band(18.73, 2.11, 2.78, .57, .18),
    band(20.96, 4.59, 3.95, .78, .21), band(22.52, 5.88, 4.98, .66, .21),
  ], .82);
  // Paired triangular braces on either side of the central bridge.
  for (const side of [-1, 1]) {
    loft(m, F.shell, [[14.68, 4.44], [15, 4.19], [17, 2.99], [19.6, 1.75],
      [21.85, 1.41]].map(([z,w]) => Array.from({ length: 28 }, (_, i) => {
      const a = tau * i / 28;
      return E.clone().multiplyScalar(z).addScaledVector(Y, .86*signed(Math.sin(a), .49))
        .addScaledVector(B, side * 1.15 + w * signed(Math.cos(a), .6));
    })), .78);
  }
  turn(m, E, F.shell, [[10.55, .88], [10.55, 1.37], [10.68, 1.57], [11.65, 1.57],
    [11.74, 1.42], [12.85, 1.6], [13.18, 1.89], [13.59, 1.99], [13.72, 0]], 32);
  turn(m, E, F.slug, [[10.59, 0], [10.59, .81], [10.7, .88], [11.96, .88], [11.96, 0]], 24);
}

/** YuXin 1524 V2, plates 3/5 and the VT/UV top views from CCCStore.
 * The three runs of digits and the three pointers rotate on different
 * parts. The opaque insert is 0.765 of the diameter of the amber ring. */
export function huangLongDial(m: Mold) {
  const n = 144, R = 6.92, r = 5.29;
  const rim: Vector3[] = [], socket: Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = tau * i / n;
    rim.push(radial(a, r));
    // The post is visible through a round hole with four short keyways.
    const j = Math.min(i % 36, 36 - i % 36);
    const length = j < 6 ? 1.7 / Math.cos(j * tau / n) : j === 6 ? 1.61 : 1.414;
    socket.push(radial(a, length));
  }
  turn(m, Z, F.tension, [[19.38,5.42], [19.38,6.28], [19.56,6.41],
    [23.55,6.52], [23.72,R-.15], [23.81,R], [25.08,R], [25.22,R-.13],
    [25.22,r+.22], [25.05,r+.07], [23.46,r+.07], [23.32,5.68],
    [19.98,5.68], [19.75,5.42], [19.38,5.42]], 72);
  // The sprung seat follows the lower magnet and the ramp, inside the cup.
  turn(m, Z, F.layer, [[19.39,1.84], [19.39,5.19], [19.47,5.29],
    [19.81,5.29], [19.84,1.84], [19.39,1.84]], 52);
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12 - tau / 24;
    const d = radial(a, 1);
    block(m, F.tension, radial(a, 6.155, 25.21), Z, d, 1.37, .11, .12);
    if (!(i % 2)) {
      // Six lobes under the outer rim locate the compression cam.
      boss(m, F.tension, [radial(a-.104,6.32), radial(a-.081,7.11),
        radial(a+.081,7.11), radial(a+.104,6.32)], [[19.6,-.09,-1.57],
        [19.71,0,0], [23.61,0,0], [23.68,-.05,1.57]]);
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = tau * i / 3;
    boss(m, F.tensionInk, [radial(a-.077,6.61), radial(a+.077,6.61),
      radial(a,5.64)], [[25.202,0,0], [25.31,-.042,1.57]]);
    const p = radial(a - Math.PI / 6, 6.19);
    turn(m, Z, F.tensionInk, [[25.19,.31], [25.19,.53], [25.28,.51],
      [25.31,.37], [25.24,.31], [25.19,.31]], 18, p);
  }
  const face = relief(m, F.travel, rim, [[23.49,-.1,-1.57], [23.62,0,0],
    [25.11,0,0], [25.18,-.06,.72], [25.21,-.13,1.57]]);
  const bore = relief(m, F.travel, socket, [[23.49,.07,-1.57], [23.59,0,Math.PI],
    [25.12,0,Math.PI], [25.21,.075,1.57]]);
  m.link(face, bore);
  m.link(relief(m, F.travel, rim, [[23.49,-.1,-1.57]]),
    relief(m, F.travel, socket, [[23.49,.07,-1.57]]));
  turn(m, Z, F.travel, [[25.2,3.03], [25.27,3.14], [25.27,3.23], [25.2,3.29]], 60);
  for (let i = 0; i < 18; i++) {
    const a = i * tau / 18;
    printDial(m, F.travelInk, String(i % 6 + 1), a, 4.19, 25.253, 1.015);
    if (i % 6) continue;
    const split = a - tau / 36;
    block(m, F.travel, radial(split, 4.16, 25.24), Z, radial(split,1), 2.01, .1, .115);
    turn(m, Z, F.travel, [[25.18,.43], [25.29,.52], [25.29,.64], [25.19,.7]], 24, radial(split, 2.85));
  }
  turn(m, Z, F.driver, [[21.65,0], [21.65,1.21], [24.32,1.21],
    [24.42,1.06], [24.43,0]], 40);
  for (const d of [X,Y]) block(m, F.key, radial(0,0,24.43), Z, d, 2.09, .3, .037);
}
