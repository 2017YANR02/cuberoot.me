import * as THREE from 'three';
import { ceiling, pi, type Stair } from './space-shanghai-bund06-stairs-kit';
import type { Vec3 } from './space-state';

// Closed, flat facets alternate highlights as the viewer climbs the stair.
// A tapered six-sided cut keeps the suspension small enough for the well.
function drop(k: Stair, x: number, y: number, z: number, r: number, h: number, phase: number) {
  const p: number[] = [];
  const vertex = (i: number, upper: boolean): Vec3 => {
    const a = phase + i * pi / 3 + (upper ? .13 : 0);
    const radius = r * (upper ? 1 : .72);
    return [Math.cos(a) * radius, (upper ? .307 : -.176) * h, Math.sin(a) * radius];
  };
  for (let i = 0; i < 6; i++) {
    const a = vertex(i, false), b = vertex(i + 1, false);
    const c = vertex(i, true), d = vertex(i + 1, true);
    p.push(...a, ...c, ...d, ...a, ...d, ...b);
    p.push(0, h * .5, 0, ...d, ...c, 0, -h * .5, 0, ...a, ...b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2 * p.length / 3), 2));
  geo.computeVertexNormals();
  k.add(k.m.crystal, geo, x, y, z);
}

function basket(k: Stair, y: number, phase: number) {
  const { m, rod, ring, disc, solid } = k;
  const radius = .664;
  // Six radial brackets and three diagonal stays transfer the load from
  // each of the two brass rings to the common central stem.
  for (let i = 0; i < 6; ++i) {
    const a = i * pi / 3, u = Math.cos(a), v = Math.sin(a);
    const end: Vec3 = [radius * u, y, radius * v];
    rod(m.gold, [.092 * u, y, .092 * v], end, .021, .032, false);
    if (!(i % 2)) rod(m.bronze, [.051 * u, y + .463, .051 * v], end, .012, .012, false);
    disc(m.glow, end[0], y - .077, end[2], .047, .132, .047, 1, 8);
    disc(m.gold, end[0], y - .154, end[2], .049, .024, .049, .91, 8);
  }
  disc(m.gold, 0, y + .017, 0, .146, .133, .146, .887, 14);
  disc(m.gold, 0, y + .462, 0, .08, .066, .08, 1.139, 12);
  disc(m.glow, 0, y - .148, 0, .097, .223, .097, .723, 12);
  ring(m.gold, 0, y, 0, radius, .021, radius, false, 36);
  ring(m.gold, 0, y, 0, .358, .016, .358, false, 24);
  for (const [r, count] of [[radius, 24], [.358, 12]]) {
    for (let j = 0; j < count; ++j) {
      const a = 2 * pi * (j + .5) / count;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const length = (r === radius ? .642 : 1.09) + .224 * Math.cos(a * 3 + phase) + .096 * (j % 2);
      const height = .197 + .047 * Math.cos(a * 2.287 + phase);
      solid(m.gold, x, y - length / 2, z, .0054, length, .0054);
      drop(k, x, y - .36 * length, z, .043, .118, a);
      drop(k, x, y - length, z, .059, height, a + phase);
      if (r < .5) drop(k, x, y - .698 * length, z, .048, .136, -a);
    }
  }
}

export function chandelier(k: Stair) {
  const { m, disc } = k;
  const top = ceiling - .153;
  disc(m.smoke, 0, ceiling - .045, 0, .845, .09, .845, 1, 36);
  disc(m.gold, 0, top + .042, 0, .632, .057, .632, 1.067, 28);
  disc(m.glow, 0, top, 0, .476, .034, .476, 1, 24);
  disc(m.bronze, 0, (top + 3.15) / 2, 0, .041, top - 3.15, .041, 1, 12);
  for (const [i, y] of [3.996, 8.199, 12.43, 16.774].entries()) {
    basket(k, y, i * 1.137);
    if (!i) continue;
    // The intermediate pendants continue along three narrow droplines.
    for (let j = 0; j < 3; ++j) {
      const a = 2 * pi * j / 3 + .676;
      const x = .226 * Math.cos(a), z = .226 * Math.sin(a);
      const start = y - 1.599, end = y - 3.786;
      k.solid(m.gold, x, (start + end) / 2, z, .008, start - end, .008);
      k.rod(m.gold, [0, start + .209, 0], [x, start, z], .014, .014, false);
      for (let n = 0; n < 6; ++n) {
        const u = start - (n + .71) * .352;
        drop(k, x, u, z, n % 2 ? .047 : .061, .242, a + n);
      }
    }
  }
  drop(k, 0, 2.932, 0, .119, .467, .64);
}
