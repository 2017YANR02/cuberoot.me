import { Vector3 } from 'three';
import { octants, socketBall, spindles } from './gan17Ball';
import type { HardwareMold } from './hardwareMold';
import { axes, type Mold, turn, X, Y } from './speedMold';
import type { WeiLongVersion } from './weiLongVersions';

const shaft = 270, shell = 271, lip = 272, nickel = 273, seat = 274;
const radius = 9.85;
const signs = [-1, 1];

// MoYu CN220309720U, figs. 2–4. The six arms and the twelve webs between
// adjacent roots form one part. The split ball clips into the annular
// grooves on that part. Sizes fitted to the V11 disassembly photographs
// in the shared 56-unit envelope, not dimensioned patent drawings.
function axle(m: Mold, n: Vector3) {
  turn(m, n, shaft, [[0, 2.24], [2.27, 2.24], [3.58, 1.93], [7.85, 1.73],
    [8.64, 1.73], [8.84, 1.58], [8.97, 1.53], [9.76, 1.53], [9.8, 1.69],
    [9.92, 1.69], [10.04, 1.58], [10.15, 1.29], [22.77, 1.29], [22.97, 1.12],
    [23.16, .95], [25.83, .95], [26.02, .8], [26.02, 0]], 28);
  // Two opposed retaining lugs with a tapered lead-in. The narrow part
  // of the head passes between the flats on the adjustment tool.
  const side = n.y ? X : Y;
  const tangent = n.clone().cross(side);
  for (const sign of signs) {
    let prev: number[] = [];
    for (const [z, r, slope] of [[24.46, .9, -1.57], [24.46, 1.17, -1.55],
      [24.53, 1.19, 0], [25.37, 1.19, 0], [25.91, .82, .57]]) {
      const row = [[.68, -.43], [r - .06, -.43], [r, -.34], [r, .34],
        [r - .06, .43], [.68, .43]].map(([u, v], i) => {
        const point = n.clone().multiplyScalar(z).addScaledVector(side, sign * u).addScaledVector(tangent, v);
        const normal = side.clone().multiplyScalar(sign * (i === 0 || i === 5 ? 0 : 1));
        if (i < 2 || i > 3) normal.addScaledVector(tangent, Math.sign(v));
        normal.normalize().multiplyScalar(Math.cos(slope)).addScaledVector(n, Math.sin(slope));
        return m.vertex(point, normal, shaft, .78);
      });
      if (prev.length) m.link(prev, row, [false, false, false, false, false, true]);
      prev = row;
    }
  }
}

function web(m: Mold, a: Vector3, b: Vector3) {
  const side = a.clone().cross(b);
  const point = (u: number, v: number, width: number) =>
    a.clone().multiplyScalar(u).addScaledVector(b, v).addScaledVector(side, width);
  const edge = [[1.7, 7.57], [1.86, 7.25], [2.18, 6.83], [6.83, 2.18], [7.25, 1.86], [7.57, 1.7]];
  let prev: number[] = [];
  for (const [u, v] of edge) {
    // A small bevel catches the light along the long diagonal edge.
    const row = [[-.43, -.14], [-.34, 0], [.34, 0], [.43, -.14]].map(([w, d]) =>
      m.vertex(point(u + d, v + d, w), point(1, 1, Math.abs(w) > .4 ? 5 * w : 0).normalize(), shaft, .79));
    if (prev.length) m.link(prev, row, [false, false, false, true]);
    prev = row;
  }
  for (const s of signs) {
    const flat = (u: number, v: number) => m.vertex(point(u, v, .43 * s), side.clone().multiplyScalar(s), shaft, .67);
    const center = flat(1.77, 1.77);
    let last = flat(1.56, 7.43);
    for (const [u, v] of edge.slice(1)) {
      const next = flat(u - .14, v - .14);
      m.triangle(center, last, next);
      last = next;
    }
  }
}

// Both the corner attractors and the optional twelve edge repulsors have
// a silver face. The narrow, clear shoulder holds the magnet below its rim.
function station(m: Mold, n: Vector3, corner: boolean, solid = false) {
  const r = corner ? 1.86 : 1.67;
  const h = Math.sqrt(radius ** 2 - r ** 2) - (solid ? .12 : 0);
  turn(m, n, nickel, [[7.09, 0], [7.09, 1.17], [7.2, 1.28], [9.55, 1.28],
    [9.63, 1.2], [9.65, 1.09], [9.65, 0]], 24, undefined, .85);
  turn(m, n, seat, [[6.83, 0], [6.83, r - .23], [7, r - .08], [h, r],
    [h, 1.31], [7.08, 1.31], [7.08, 0]], 24);
  if (solid) return; // The red shell covers every pocket in one piece.
  // The magnet sits in a blind recess. A thin continuous outer skin
  // follows the spherical bearing surface across its flat silver face.
  turn(m, n, lip, [[h - .11, r], [h, r], [9.74, 1.53], [9.77, 1.4],
    [9.75, 1.33], [9.77, 1.28], [9.83, .74], [radius, 0]], 24);
}

// Ferrocore V2 detail 1, looking down the unoccupied sixth bore. The
// removable metal spindle belongs to the centre. A bright flanged insert
// remains in the ball. Its face must clear the foot of the centre at 10.1.
function ferroSocket(m: Mold, n: Vector3) {
  const a = n.y ? X : Y, b = n.clone().cross(a);
  const bore = 1.91, z = Math.sqrt(radius ** 2 - bore ** 2);
  // Loft six spherical patches from the real openings to their shared
  // bisectors. The opaque shell is smooth across the 20 buried magnets.
  let previous: number[] = [];
  for (let j = 0; j <= 10; j++) {
    const row = Array.from({ length: 48 }, (_, i) => {
      const phase = i * Math.PI / 24, c = Math.cos(phase), s = Math.sin(phase);
      const side = a.clone().multiplyScalar(c).addScaledVector(b, s);
      const edge = n.clone().multiplyScalar(Math.max(Math.abs(c), Math.abs(s))).add(side).normalize();
      const normal = n.clone().multiplyScalar(z).addScaledVector(side, bore)
        .normalize().lerp(edge, j / 10).normalize();
      return m.vertex(normal.clone().multiplyScalar(radius), normal, shell, .89);
    });
    if (previous.length) m.link(previous, row);
    previous = row;
  }
  turn(m, n, shaft, [[5.48,0],[5.48,1.46],[5.74,1.7],[8.92,1.7],[9.05,1.91],
    [9.63,1.91],[9.63,2.08],[9.69,2.16],[9.98,2.16],[10.04,2.09],[10.04,.96],
    [9.96,.84]], 48, undefined, .89);
  // With the cam fully seated the screw starts at 5.82. The blind
  // bore leaves .14 of axial clearance even before adding the face gap.
  turn(m, n, seat, [[9.96,.84],[5.68,.84],[5.68,0]], 48, undefined, .29);
}

// Parallel ribs behind each corner pocket run towards the mould split.
// In the 20-magnet shell they stop at the neighbouring edge socket.
function cornerRibs(m: Mold, n: Vector3, full: boolean) {
  const side = n.clone().cross(Y).normalize();
  const span = Math.asin(n.y) - (full ? .18 * Math.sign(n.y) : 0);
  for (const s of signs) {
    let prev: number[] = [];
    for (let i = 0; i <= 4; i++) {
      const axis = n.clone().applyAxisAngle(side, -span * i / 4);
      const row = [[1.62, 9.63, -1], [1.62, 8.55, -1], [1.74, 8.43, 0],
        [1.89, 8.55, 1], [1.89, 9.63, 1]].map(([x, r, tilt]) => {
        const normal = axis.clone().multiplyScalar(tilt ? -.17 : -1).addScaledVector(side, s * tilt);
        return m.vertex(axis.clone().multiplyScalar(r).addScaledVector(side, s * x), normal.normalize(), lip, .78);
      });
      if (prev.length) m.link(prev, row);
      prev = row;
    }
  }
}

// Joint between the two hemispheres. Interrupt the lips at all the
// through-bores and add the pairs of locating posts visible inside.
function partingLine(m: Mold, full: boolean) {
  const count = full ? 8 : 4, pitch = 2 * Math.PI / count;
  const gap = (i: number) => Math.asin((full ? i % 2 ? 1.67 : 1.97 : 2.78) / radius);
  for (let i = 0; i < count; i++) {
    const start = pitch * i + gap(i), end = pitch * (i + 1) - gap(i + 1);
    let prev: number[] = [];
    for (let j = 0; j <= 12; j++) {
      const a = start + (end - start) * j / 12;
      const radial = new Vector3(Math.cos(a), 0, Math.sin(a));
      const row = [[-.17, -.04, -.86], [-.07, .04, -.38], [0, 0, .84],
        [.07, .04, .38], [.17, -.04, .86]].map(([y, d, tilt]) =>
        m.vertex(radial.clone().multiplyScalar(radius + d).setY(y), radial.clone().setY(tilt).normalize(), lip, .62));
      if (prev.length) m.link(prev, row, [false, false, false, false, true]);
      prev = row;
    }
  }
  // Alternating pin and socket (patent callouts 212, 213) on either
  // side of every equatorial spindle, clear of the four edge magnets.
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * Math.PI / 4;
    const p = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(8.99);
    turn(m, i % 2 ? Y : Y.clone().negate(), seat, [[-2.47, 0], [-2.47, .54],
      [-2.33, .58], [-.18, .55], [-.04, .62], [.11, .62], [.11, .42],
      [2.41, .42], [2.54, .51], [2.54, 0]], 12, p);
  }
}

function ball(m: Mold, full: boolean, solid = false) {
  for (const n of octants) {
    if (!solid) cornerRibs(m, n, full);
    station(m, n, true, solid);
  }
  if (full) {
    for (const n of spindles) for (const t of signs) {
      const edge = new Vector3(n.y, n.z, n.x).multiplyScalar(t).add(n).normalize();
      station(m, edge, false, solid);
    }
  }
  if (solid) {
    for (const axis of spindles) ferroSocket(m, axis);
    return;
  }
  // The transparent pass writes depth. Draw the internal pegs before
  // the spherical skin so both layers contribute to the final colour.
  partingLine(m, full);
  socketBall(m, radius, shell, shell, full);
  for (const n of spindles) {
    const r = full ? 1.97 : 2.78;
    const h = Math.sqrt(radius ** 2 - r ** 2);
    turn(m, n, lip, [[8.84, 1.61], [8.84, 1.85], [h - .14, r], [h, r],
      [9.67, 1.93], [9.74, 1.81], [9.74, 1.55], [9.03, 1.55], [8.84, 1.61]], 28);
  }
}

export function weiLongCore(v: WeiLongVersion): Pick<HardwareMold, 'palette' | 'core'> {
  if (v.ferrocore) return {
    palette: {
      [shaft]: [0xcbcdd1, 'metal'], [shell]: [0xc3101b, 'plastic'],
      [nickel]: [0xb5b1af, 'metal'], [seat]: [0x831721, 'plastic'],
    },
    core: m => ball(m, v.core === 20, true),
  };
  const pink = v.color === 'pink';
  const blue = v.color === 'blue';
  const dark = v.color === 'black';
  const tint = pink ? 0xe994c9 : blue ? 0x9aebef : v.anniversary ? 0xe0ebf2 : 0xd3c7c2;
  // The black SE internals surround a clear spindle. Only SE CF has
  // the opaque carbon shaft (side-by-side teardown at 313 seconds).
  // Both blue editions use a colourless cross, visible through the
  // translucent pieces in the split view of the 500-piece edition.
  const arm = dark ? 0xc1c5cc : v.picube || blue ? 0xe0e6ea : tint;
  return {
    palette: {
      [shaft]: v.carbon ? [0x26272b, 'carbon'] : [arm, 'clear'],
      [shell]: [tint, 'clear'],
      [lip]: [pink ? 0xe8a3d5 : blue ? 0xa9e7ed : 0xe4dddb, 'clear'],
      [nickel]: [0xb5b1af, 'metal'],
      [seat]: [pink ? 0xd36cba : blue ? 0x6fc9d3 : 0xb4a7a0, 'clear'],
    },
    core(m) {
      for (const axis of spindles) axle(m, axis);
      for (const [i, a] of axes.entries()) for (const u of signs) for (const w of signs)
        web(m, a.clone().multiplyScalar(u), axes[(i + 1) % 3].clone().multiplyScalar(w));
      if (v.core) ball(m, v.core === 20);
    },
  };
}
