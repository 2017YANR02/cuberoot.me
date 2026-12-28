import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';

export const ceiling = 4.18;
export const terrace = .58;
export const pavilionCentre: Point = [.55, -1.91];

// Metre coordinates. Keep narrow brass profiles inexpensive even on long runs.
export function bar(k: Studio, mat: THREE.Material,
  x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0) {
  const n = (length: number) => pitch ? Math.ceil(length / pitch) : 1;
  k.add(mat, new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), x, y, z);
}

// Swept upholstery and decorative wirework use the same low-density surface
// sampler. Caps at the ends of a sweep are made separately if they are visible.
export function patch(k: Studio, mat: THREE.Material, along: number, across: number,
  point: (i: number, j: number) => Vec3) {
  const p: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= along; i++) {
    for (let j = 0; j <= across; j++) {
      p.push(...point(i, j));
      uv.push(i / along, j / across);
      if (!i || !j) continue;
      const q = i * (across + 1) + j;
      index.push(q - across - 2, q - 1, q, q, q - across - 1, q - across - 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  k.add(mat, geo);
}

export function downlight(k: Studio, x: number, z: number, h = ceiling) {
  const { m } = k;
  // Flush with the soffit. Only the recessed rim and lens are exposed.
  k.add(m.smoke, new THREE.RingGeometry(.05,.077,12).rotateX(pi/2), x,h-.0155,z);
  k.add(m.wick, new THREE.CircleGeometry(.052,12).rotateX(pi/2),x,h-.02,z);
}

export function reedLamp(k: Studio, x: number, z: number, heading = 0) {
  const { m, disc } = k;
  k.place(x, 0, z, heading, () => {
    disc(m.silver, 0, .028, 0, .167, .053, .167, .92);
    disc(m.smoke, 0, .055, 0, .132, .016);
    disc(m.bronze, 0, .177, 0, .024, .247);
    disc(m.glow, 0, .775, 0, .099, 1.165);
    for (const y of [.189, 1.359]) disc(m.gold, 0, y, 0, .105, .019);
    for (const s of both) {
      bar(k, m.silver, .05 * s, .761 - .29 * s, .098, .019, .728, .019);
      bar(k, m.silver, -.024 * s, .763 + .148 * s, .103, .015, .451, .015);
    }
  });
}

// Polished flutes around the existing 2.4 × 1.9 m box sections. The
// rectangular inner clearance protects all four corners of the old steel.
export function flutes(k: Studio, x: number, z: number, marble: boolean, post = false) {
  const { m, disc } = k;
  const a = post ? .35 : 1.335, b = post ? .35 : 1.087;
  const n = post ? 18 : marble ? 21 : 35;
  const shell = marble ? m.shell : m.gold;
  const exponent = post ? 1 : .265;
  const at = (t: number, stretch: number): Point => {
    const f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) < 1e-12 ? 0 : Math.abs(v), exponent);
    return [x + (a + stretch) * f(Math.cos(t)), z + (b + stretch) * f(Math.sin(t))];
  };
  const stations = n * 4;
  // Equal arc pitch prevents pinching at the middle of a broad face.
  const poly = Array.from({length: 513}, (_, i) => at(2 * pi * i / 512, 0));
  const run = [0];
  for (let i = 1; i < poly.length; i++) {
    run.push(run[i-1] + Math.hypot(poly[i][0]-poly[i-1][0], poly[i][1]-poly[i-1][1]));
  }
  let j = 1;
  const outline = Array.from({length: stations + 1}, (_, i): Point => {
    const d = run[512] * i / stations;
    while (j < 512 && run[j] < d) j++;
    const t = (d-run[j-1]) / (run[j]-run[j-1]);
    const r = (marble ? .071 : .063) * Math.sqrt(Math.abs(Math.sin(pi * (i % 4) / 4)));
    const u = poly[j-1][0] * (1-t) + poly[j][0] * t;
    const v = poly[j-1][1] * (1-t) + poly[j][1] * t;
    return [u + (u-x)*r/a, v + (v-z)*r/b];
  });
  patch(k, shell, stations, 3, (i, h) => [outline[i][0], [ceiling, 3.96, .24, 0][h], outline[i][1]]);
  for (const [y, width] of [[.005,.07],[ceiling-.038,.04]]) {
    const factor = y > .5 ? .081 : .047;
    patch(k, y > .5 ? m.glow : m.bronze, stations, 1, (i,j) =>
      [x+(outline[i][0]-x)*(1+factor/a), y+width*(1-j), z+(outline[i][1]-z)*(1+factor/b)]);
  }
  if (post) disc(m.bronze, x, .036, z, .441, .071, .441, 1, 24);
  if (marble && !post) for (const s of both) for (const d of [-.9,-.3,.3,.9]) {
    downlight(k, x+d, z+s*(b+.23));
  }
}
