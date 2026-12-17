import { Vector3, type ShaderMaterial, type Vector4 } from 'three';
import type { Design } from '../workshop';
import type { HardwareMold } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { block, coil, cornerAxis, edgeAxis, facePoles, loft } from './smartCore';
import { type Mold, X, Z, turn } from './speedMold';

// Adjacent paint indices keep the shared ABS material's uniform table small.
const FRAME = 216, BALL = 217, OXIDE = 218, BRASS = 219, METAL = 220, SLIDE = 221;
const CAM = 222, COLLAR = 223, LOWER = 224, UPPER = 225, COIL = 226, BOLT = 227;
const INDEX = 228, POINTER = 229, SOCKET = 230;
const tau = Math.PI * 2;
export const hubRadius = (d: Design) => d.diameter * 28 / d.size;
export const tipSeat = 12.35;

function ring(m: Mold, id: number, z: number, h: number, r: number, bore: number) {
  const b = Math.min(.13, h * .26, (r - bore) * .24);
  turn(m, Z, id, [[z, bore], [z, r - b], [z + b, r], [z + h - b, r], [z + h, r - b],
    [z + h, bore + b], [z + h - b, bore], [z, bore]], 48);
}

function axle(m: Mold, d: Design) {
  const sphere = d.hub !== 'spider';
  const R = sphere ? hubRadius(d) : 4.35;
  // An opaque spindle stays visible behind the tinted ball.
  for (const axis of facePoles) {
    turn(m, axis, OXIDE, [[0, 2.58], [R, 2.58], [R + .3, 2.33], [R + .3, 0]]);
    turn(m, axis, BRASS, [[R - .47, 1.3], [R - .47, 2.79], [R + .42, 2.79],
      [R + .63, 2.56], [R + .63, 1.44], [R + .49, 1.3]]);
    turn(m, axis, METAL, [[R, 1.23], [14.3, 1.23], [14.49, 1.06], [14.49, 0]]);
    for (let i = 0; i < 4; i++) {
      const z = 13.1 + .29 * i;
      turn(m, axis, OXIDE, [[z, 1.23], [z + .08, 1.3], [z + .13, 1.23]], 16);
    }
  }
  if (sphere) {
    // Split the clear housing into two half-shells with a narrow equatorial joint.
    for (const sign of [-1, 1]) {
      // Radial normals keep the specular highlight continuous across latitudes.
      let last: number[] | undefined;
      for (let i = 0; i <= 22; i++) {
        const angle = .014 + (Math.PI / 2 - .014) * i / 22;
        const row = Array.from({ length: 56 }, (_, j) => {
          const phi = tau * j / 56;
          const n = new Vector3(Math.cos(angle) * Math.cos(phi), Math.cos(angle) * Math.sin(phi), sign * Math.sin(angle));
          return m.vertex(n.clone().multiplyScalar(R), n, BALL, .58);
        });
        if (last) m.link(last, row);
        last = row;
      }
    }
    turn(m, Z, OXIDE, [[-.1, R - .06], [.1, R - .06]], 56);
  } else {
    for (const axis of facePoles) turn(m, axis, BALL, [[0, 3.09], [3.76, 3.09],
      [3.99, 2.92], [3.99, 2.55]], 12);
  }
}

// The wider, three-lobed corner shoe slides behind two curved edge rails.
// Use the same radial envelope for the mechanical tip and its magnet.
function runner(m: Mold, d: Design, corner: boolean) {
  const a = corner ? cornerAxis : edgeAxis;
  const u = new Vector3(1, 0, -1).normalize(), v = a.clone().cross(u);
  const arc = d.rail / 100;
  const width = corner ? 3.56 + .017 * d.toe : 5.05;
  const top = corner ? 25.2 : 18.8;
  const stem = corner ? 3.14 : 3.59;
  turn(m, a, FRAME, [[tipSeat, 0], [tipSeat, 1.73], [12.58, 1.98], [13.1, 2.02],
    [13.55, stem - .48], [top - .82, stem], [top, stem + .28], [top, 0]], 36);
  turn(m, a, OXIDE, [[12.49, 1.88], [12.56, 2.04], [12.91, 2.04], [13, 1.98]]);
  // Elliptical rails on the edge; scalloped undercut on the corner.
  function rail(id: number, z: number, r: number, height: number, bend: number) {
    const roll = .04 + .39 * bend;
    const profile = [[0, .51], [roll * .16, 1 - roll], [roll * .46, .986], [roll * .87, 1],
      [1 - roll * .87, 1], [1 - roll * .46, .986], [1 - roll * .16, 1 - roll], [1, .51]];
    loft(m, id, profile.map(([h, factor]) => Array.from({ length: 48 }, (_, i) => {
      const angle = tau * i / 48;
      const radius = r * factor * (corner ? 1 + .088 * Math.sin(3 * angle) : 1);
      const lip = (corner ? .26 : .61) * bend * factor * factor;
      return a.clone().multiplyScalar(z + h * height - lip)
        .addScaledVector(u, radius * Math.cos(angle))
        .addScaledVector(v, radius * Math.sin(angle) * (corner ? 1 : .71));
    })));
  }
  if (corner) {
    rail(SLIDE, 13.86, width, 2.31, arc);
    rail(FRAME, 16.09, width * .94, .72, arc);
    turn(m, a, BRASS, [[17.5, 2.72], [17.61, 3.05], [18.06, 3.05], [18.18, 2.81]]);
    rail(FRAME, 20.2, 4.67, 4.62, arc);
  } else if (d.foot === 'double') {
    rail(SLIDE, 13.94, width, 1.24, arc);
    rail(FRAME, 15.32, width * 1.13, 2.97, arc);
  } else {
    rail(SLIDE, 13.95, width * (d.foot === 'flat' ? .91 : 1.08), 4.3,
      d.foot === 'flat' ? arc * .28 : .55 + .45 * arc);
  }
}

function center(m: Mold, spring: boolean) {
  turn(m, Z, FRAME, [[11.56, 1.51], [11.56, 3.67], [11.94, 4.37], [12.82, 4.37],
    [13.42, 3.64], [14.68, 3.64], [15.18, 4.42], [15.18, 1.51], [11.56, 1.51]], 48);
  ring(m, SLIDE, 12.31, .63, 4.6, 3.99);
  ring(m, LOWER, 15.14, .55, 4.22, 1.53);
  if (spring) coil(m, COIL, 15.69, 20.46, 2.95, .235, 6.4);
  else {
    ring(m, LOWER, 15.69, 1.29, 4.08, 1.8);
    ring(m, UPPER, 19.17, 1.29, 4.08, 1.8);
  }
  ring(m, UPPER, 20.46, .51, 4.32, 1.48);
  // Four windows expose the actual suspension while it is being compressed.
  for (let i = 0; i < 4; i++) {
    const axis = X.clone().applyAxisAngle(Z, (i + .5) * tau / 4);
    block(m, FRAME, axis.clone().multiplyScalar(4.72).setZ(18.14), Z, axis, .96, 2.13, 6.35);
  }
  turn(m, Z, FRAME, [[20.81, 4.45], [20.81, 6.97], [21.13, 7.75], [22.63, 8.25],
    [26.16, 8.25], [26.41, 8.02], [26.41, 7.46], [26.21, 7.26], [21.82, 7.26],
    [21.82, 4.45], [20.81, 4.45]], 64);
  ring(m, CAM, 21.85, 3.13, 6.98, 4.89);
  ring(m, COLLAR, 22.1, 3.12, 4.68, 2.39);
  ring(m, OXIDE, 21.06, .83, 4.2, 1.37);
  // Alternating engraved lines and a long pointer on each independent cam.
  for (let i = 0; i < 12; i++) {
    const axis = X.clone().applyAxisAngle(Z, Math.PI / 2 + tau * i / 12);
    const long = i % 3 === 0;
    block(m, CAM, axis.clone().multiplyScalar(6.93).setZ(24.25), Z, axis, .43, 1.12, 1.24);
    block(m, INDEX, axis.clone().multiplyScalar(5.97).setZ(24.99), Z, axis,
      i === 0 ? 1.61 : long ? 1.06 : .58, i === 0 ? .47 : .23, .055);
    block(m, POINTER, axis.clone().multiplyScalar(3.48).setZ(25.24), Z, axis,
      i === 0 ? 1.68 : long ? .89 : .52, i === 0 ? .57 : .23, .065);
  }
  block(m, OXIDE, new Vector3(0, 7.82, 26.44), Z, X, .84, .79, .09);
  turn(m, Z, BOLT, [[10.94, 0], [10.94, 1.17], [22.41, 1.24], [22.65, 2.17],
    [25.17, 2.17], [25.43, 1.94], [25.43, 0]], 32);
  turn(m, Z, SOCKET, [[25.42, 1.1], [25.5, 1.13], [25.5, 0]], 6);
}

export function workshopMold(d: Design): HardwareMold {
  const spring = d.suspension === 'spring';
  return {
    palette: {
      [FRAME]: [d.frame, 'plastic'], [BALL]: [d.core, d.transparency ? 'clear' : 'plastic'],
      [OXIDE]: [0x233447, 'rubber'], [BRASS]: [0xc29a55, 'metal'], [METAL]: [0xc7d1d8, 'metal'],
      [SLIDE]: [0x9fd4d1, 'plastic'], [CAM]: [0x087c83, 'plastic'], [COLLAR]: [0xf1ac43, 'plastic'],
      [LOWER]: [0xa5b3bf, 'metal'], [UPPER]: [0xc1ccd6, 'metal'], [COIL]: [0xb2c1cc, 'metal'],
      [BOLT]: [0xd5dbe3, 'metal'], [INDEX]: [0xf3ffff, 'ink'], [POINTER]: [0x192533, 'ink'], [SOCKET]: [0x243344, 'rubber'],
    },
    bodySurface: FRAME, padSurface: FRAME, lining: FRAME,
    core: m => axle(m, d), center: m => center(m, spring),
    cornerFoot: m => runner(m, d, true), edgeFoot: m => runner(m, d, false),
    pose(kind, settings, spread, gap, move, moveCoil) {
      if (kind !== 'center') return;
      const t = Math.max(0, (spread - .22) / .78);
      const travel = settings.travel - 1, tension = settings.tension - 1;
      const compression = .115 * camLevel(settings.tension, 12);
      const lower = 3 * t + gap * .09 + compression;
      const upper = 7.4 * t + gap * .23;
      move(LOWER, lower);
      move(UPPER, upper);
      if (spring) moveCoil(COIL, lower, upper);
      const outer = 10 * t + gap * .36;
      const inner = 13.5 * t + gap * .62;
      for (const id of [CAM, INDEX]) move(id, outer, travel * tau / 12);
      for (const id of [COLLAR, POINTER]) move(id, inner, -tension * tau / 12);
      for (const id of [BOLT, SOCKET]) move(id, 17 * t + gap * .85);
    },
  };
}

export function workshopPaint(material: ShaderMaterial, d: Design) {
  const paints = material.uniforms.partPaint.value as Vector4[];
  for (const [id, hex] of [[FRAME, d.frame], [BALL, d.core]]) {
    const p = paints[id - Number(material.defines.PART_FIRST)];
    const c = material.uniforms.frameColor.value.clone().setHex(hex);
    p.set(c.r, c.g, c.b, p.w);
  }
  material.uniforms.hubTransmission.value = d.transparency / 100;
}

export const hubSurface = BALL;
export const suspensionSurfaces = { lower: LOWER, upper: UPPER };
