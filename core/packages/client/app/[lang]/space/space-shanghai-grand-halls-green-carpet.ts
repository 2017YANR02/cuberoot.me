import type { Vec3 } from './space-state';
import { green, type MeetingKit } from './space-shanghai-grand-halls-green-kit';

// The carpet is one continuous top surface. Each fan, stalk, notch and
// ground interval shares vertices with its neighbour, with no decals to
// z-fight in the long view and no raised outline for a shoe to catch.
export function ginkgoCarpet(k: MeetingKit) {
  const {tri, quad, apply} = k.sheets();
  const {m} = k;
  const nx = 6, nz = 9, segments = 44;
  const rx = green.width / nx / 2, rz = green.length / nz / 2;
  const fan = segments / 4;
  for (let row = 0; row < nz; ++row) for (let col = 0; col < nx; ++col) {
    const x = (2 * col + 1 - nx) * rx, z = (2 * row + 1 - nz) * rz;
    const phase = (row * 7 + col * 3 + row * col) % fan;
    const seed = (row + 1) * 29 + 79 * col;
    const centre: Vec3 = [x, 0, z];
    const vertices: Vec3[][] = [];
    for (let j = 0; j < segments; ++j) {
      const a = Math.PI * .25 + j * 2 * Math.PI / segments;
      const u = Math.cos(a), v = Math.sin(a);
      const at = (r: number): Vec3 => [x + r * u * rx, 0, z + v * r * rz];
      const t = ((j + phase) % fan) / fan;
      const edge = Math.abs(2 * t - 1);
      const lobe = .917 + .052 * Math.cos(a * 3.18 + seed);
      const fuzz = .036 * Math.cos(seed + 17 * a) + .031 * Math.sin(11 * a + seed);
      const notch = .18 * Math.exp(-37 * edge * edge);
      const tip = .116 + .427 * Math.pow(edge, 1.33);
      const outer = Math.min(.981, lobe + fuzz - notch - .324 * Math.pow(edge, 4));
      const core = Math.min(outer - .036, tip);
      const split = core + (outer - core) * (.551 + .17 * Math.sin(seed + 25 * a));
      vertices.push([at(core), at(split), at(outer), at(1 / Math.max(Math.abs(u), Math.abs(v)))]);
    }
    for (let j = 0; j < segments; ++j) {
      const a = vertices[j], b = vertices[(j + 1) % segments];
      const blade = (j + phase) % fan;
      const index = (Math.floor((j + phase) / fan) + seed) % 4;
      const light = index === 0 || (index === 2 && seed % 3 > 0);
      const vein = blade === 4 || blade === 6;
      const rim = blade < 1 || blade >= 10;
      tri(blade === 5 ? m.reed : m.pile, centre, b[0], a[0]);
      quad(rim ? m.pile : vein ? (light ? m.reed : m.jade) : light ? m.dew : m.reed,
        a[0], b[0], b[1], a[1]);
      quad(rim ? m.pile : light ? (blade % 3 ? m.bud : m.dew) : (vein ? m.pile : m.reed),
        a[1], b[1], b[2], a[2]);
      quad(m.pile, a[2], b[2], b[3], a[3]);
    }
  }
  apply();
  k.solid(m.frame, 0, -.044, 0, green.width + .053, .079, green.length + .051);
}
