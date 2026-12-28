import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Long architectural fillets use single faces. Large lit surfaces use the
// studio grid or the curved cloth grid for the baked contact and light pass.
export function mould(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  w: number, h: number, d: number) {
  k.add(m, new THREE.BoxGeometry(w, h, d), x, y, z);
}
export function cloth(k: Studio, m: THREE.Material, nu: number, nv: number,
  point: (u: number, v: number) => Vec3) {
  const sheet = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; ++i) p.setXYZ(i, ...point(.5 + p.getX(i), .5 - p.getY(i)));
  sheet.computeVertexNormals();
  k.add(m, sheet);
}
export function overhead(k: Studio, x: number, y: number, z: number, radius = .051) {
  const { m, disc } = k;
  disc(m.bronze, x, y - .004, z, radius, .009, radius, 1, 12);
  disc(m.wick, x, y - .01, z, radius * .62, .005, radius * .62, 1, 12);
}
export function rail(k: Studio, m: THREE.Material, a: Vec3, b: Vec3, size: number, depth = size) {
  k.rod(m, a, b, size, depth, false);
}
export function horizontal(k: Studio, m: THREE.Material, x0: number, x1: number,
  z0: number, z1: number, y: number, up = true, pitch = .24) {
  const w = x1 - x0, d = z1 - z0;
  k.add(m, new THREE.PlaneGeometry(w, d, Math.ceil(w / pitch), Math.ceil(d / pitch))
    .rotateX((up ? -1 : 1) * pi / 2), x0 + w / 2, y, z0 + d / 2);
}

// The flared underside, crown and corner seams all share one perimeter.
// The azimuth follows the seam of each cushion. Keep the four corners
// rounded but preserve the long, relatively flat faces of hotel cushions.
export function pillow(k: Studio, mat: THREE.Material, centre: Vec3, width: number,
  height: number, depth: number, tilt: number, roll = 0, pleats = false) {
  const per = (angle: number, layer: number): Vec3 => {
    const ease = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), .44);
    const t = Math.cos(layer), bulge = Math.sin(layer);
    const edge = Math.pow(Math.max(0, t), .67) * (1 + .052 * Math.exp(-38 * layer * layer));
    const x = ease(Math.cos(angle)), y = ease(Math.sin(angle));
    const fold = pleats ? .074 * Math.sin(7 * angle + 2.3 * layer) * Math.pow(t, 5) : 0;
    const dx = width / 2 * edge * x;
    const dy = height / 2 * edge * y;
    const dz = depth / 2 * bulge * (1.056 - .132 * t * t * x * x * y * y + fold);
    const rx = Math.cos(roll) * dx - Math.sin(roll) * dy;
    const ry = Math.sin(roll) * dx + Math.cos(roll) * dy;
    return [centre[0] + rx, centre[1] + Math.cos(tilt) * ry - Math.sin(tilt) * dz,
      centre[2] + Math.sin(tilt) * ry + Math.cos(tilt) * dz];
  };
  // Tiny flat end caps avoid coincident vertices at either pole.
  const limit = pi / 2 - .036;
  cloth(k, mat, 24, 10, (u, v) => per(2 * pi * u, (1 - 2 * v) * limit));
  for (const side of both) {
    const edge = Array.from({ length: 24 }, (_, i) => per(2 * pi * side * i / 24, side * limit));
    const cap = new THREE.BufferGeometry();
    cap.setAttribute('position', new THREE.Float32BufferAttribute(edge.flat(), 3));
    cap.setAttribute('uv', new THREE.Float32BufferAttribute(Array(48).fill(0), 2));
    cap.setIndex(Array.from({ length: 22 }, (_, i) => [0, i + 1, i + 2]).flat());
    cap.computeVertexNormals();
    k.add(mat, cap);
  }
}

export function orchid(k: Studio, x: number, y: number, z: number, scale = 1) {
  const { m, place, ball, tube, turn } = k;
  place(x, y, z, 0, () => {
    const S = scale;
    turn(m.glass, 0, 0, 0, [[.055*S,0],[.061*S,.012*S],[.064*S,.141*S],[.058*S,.141*S],[.056*S,.016*S]], 1, 12);
    k.disc(m.leaf, 0, .054*S, 0, .054*S, .091*S);
    for (let i = 0; i < 5; ++i) place(0, .105*S, 0, 2.4 * i, () => {
      const rise = i % 2 ? .08 : .042;
      cloth(k, m.leaf, 5, 4, (u, v) => [
        (.018 + .149 * u) * S, (.045 + rise * Math.sin(pi * u * .87) - .021 * (1 - v) * v) * S,
        (.006 + .041 * Math.sin(pi * u)) * (v * 2 - 1) * S,
      ]);
    });
    tube(m.leaf, [[.01*S,.096*S,0],[.03*S,.27*S,0],[.012*S,.382*S,.008*S],
      [-.087*S,.452*S,-.011*S],[-.208*S,.437*S,.014*S]], .0035*S, 10);
    for (let i = 0; i < 5; ++i) {
      const t = .77 * i;
      place((.006 - .053*i)*S, (.405 + .055*Math.sin(.87*t))*S, .02*S*Math.sin(3*t), t-.7, () => {
        for (let j = 0; j < 4; j++) {
          const a = j * pi / 2 + .53;
          ball(m.duvet,.021*S*Math.cos(a),.021*S*Math.sin(a),0,.024*S,.017*S,.009*S,6,.24,a);
        }
        ball(m.ochre,0,0,.009*S,.012*S,.008*S,.009*S,5);
      });
    }
  });
}
