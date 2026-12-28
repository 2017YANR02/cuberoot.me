import * as THREE from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import { plot, type Plot } from './space-xuhui-plot';
import { plaza } from './space-xuhui-survey';
import { shore } from './space-xuhui-theatre-wharf';

// Tianhua Landscape, Gate M riverside planting and terraced seating:
// https://mooool.com/gate-m-west-bund-dream-center-by-tianhua-landscape.html
// Fill the sparse strip behind the curved seats in westBundDreamWalk.
// Spacing, blade lengths and straw-coloured heads are estimates from the
// existing grasses and 142 mm risers, not a surveyed planting schedule.
function grass(p: Plot, x: number, y: number, z: number, size: number) {
  const phase = p.random() * tau;
  for (let i = 0; i < 13; i++) {
    const a = phase + i * 2.4, c = Math.cos(a), s = Math.sin(a);
    const point = (r: number, h: number, w: number): Vec3 =>
      [x + c * r - s * w, y + h, z + s * r + c * w];
    const h = size * (.67 + p.random() * .42), r = .14 + .161 * p.random();
    const k = i % 3 === 0 ? 'sedge' : i % 2 ? 'blade' : 'olive';
    const w = .01 + .009 * p.random();
    const b = point(.38 * r, h * .81, -w), d = point(.38 * r, h * .81, w);
    const e = point(.71 * r, h, -.72 * w), f = point(.71 * r, h, .72 * w);
    p.quad(k, point(.029, -.073, -w), b, d, point(.029, -.073, w));
    p.quad(k, b, e, f, d);
    p.tri(k, e, point(r, h * (.61 + .32 * p.random()), 0), f);
  }
  // Two slender stems with tapering seed heads, each rooted in the bank.
  for (const a of [phase, phase + 2.86]) {
    const h = size * (1.04 + .33 * p.random());
    const u = .134 * Math.cos(a), v = .134 * Math.sin(a);
    const mid: Vec3 = [x + u, y + h, z + v];
    p.beam('olive', [x, y - .072, z], [mid[0] + .18 * u, mid[1] + .048, mid[2] + .18 * v], .008);
    const tip: Vec3 = [x + 1.52 * u, y + h + .137, z + 1.52 * v];
    const ring = (i: number): Vec3 => [
      mid[0] + .18 * u + .018 * Math.cos(i * tau / 5),
      mid[1] + .048, mid[2] + .18 * v + .018 * Math.sin(i * tau / 5),
    ];
    for (let j = 0; j < 5; j++) {
      p.tri('straw', mid, ring(j), ring(j + 1));
      p.tri('straw', ring(j + 1), ring(j), tip);
    }
  }
}

export const westEdgeDream: ShanghaiSite = {
  key: 'westEdgeDream', ways: [], requires: [863990745, 863990756],
  build: plot('Gate M terraced bank grasses', [282, 308], p => {
    p.paint('blade', 0x617d37, 0, .92).side = THREE.DoubleSide;
    p.paint('sedge', 0x9caa51, 0, .94).side = THREE.DoubleSide;
    p.paint('olive', 0x455e2d, 0, .9).side = THREE.DoubleSide;
    p.paint('straw', 0xdac88b, 0, .91);
    // Match berm() and the back of terraces() in space-xuhui-theatre-tidal.
    // Plant on the bank side of the last tread and inside the existing rim.
    for (let i = 0; i < 31; i++) {
      const z = 357.61 + i * .283;
      const t = (z - 341.184) / (384.613 - 341.184);
      const scale = Math.sin(Math.PI * t);
      const width = 7.489 * (.067 + scale ** .681);
      const bank = shore(z)[0] - 10.957 + 1.326 * Math.sin(t * 5.308);
      const seat = shore(z)[0] - 3.638 - 5.275 * Math.sin(Math.PI * (z - 347.123) / (15 * 1.355));
      const edge = Math.min(seat - .48, bank + width * .193);
      for (let j = 0; j < 3; j++) {
        const x = edge - j * .327 - p.random() * .137;
        const u = .5 + (x - bank) / width;
        const y = plaza + .107 + .848 * Math.sin(u * Math.PI) * scale;
        grass(p, x, y, z, .312 + .124 * p.random() + .052 * Math.sin(z * 2.19 + j));
      }
    }
  }),
};
