import { between } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { plot, type Plot } from './space-xuhui-plot';
import { at, normal, shifted, stations, twins, type Node } from './space-xuhui-twins-layout';
import { skirtPoint } from './space-xuhui-twins-skirt';
import { glassPalette } from './space-xuhui-twins-wall';

// Nikken Sekkei, https://www.archiposition.com/items/64b3ca5611
// The 500 mm sun fins and natural ventilation of the office windows are
// documented. Fold widths, vent profile and spacing are estimates scaled
// to the existing paired lights on the river and park faces of Tower X.
const tower = twins.find(t => t.key === 'westBundTwinEast')!;
const base = 8.07, rim = tower.height - 8.149;
const rise = (rim - base) / tower.courses;

function finNose(p: Plot, node: Node, bottom: number) {
  // The existing 247 mm wide upright reaches 430 mm from the glass.
  // Seat the folded nose inside its tip and stop below the luminous crown.
  const top = rim - 18.724, split = tower.height * .642;
  const [x,z] = node.base, [nx,nz] = node.n;
  const section = (h: number) => {
    const point = (u: number, d: number): Vec3 => [x - nz*u + nx*d, h, z + nx*u + nz*d];
    return [point(-.11,.42), point(-.077,.5), point(.077,.5), point(.11,.42)];
  };
  const a = section(bottom), b = section(split), c = section(top);
  p.quad('steel', a[0], c[0], c[1], a[1]);
  p.quad('blade', a[1], b[1], b[2], a[2]);
  p.quad('silk', b[1], c[1], c[2], b[2]);
  p.quad('steel', a[2], c[2], c[3], a[3]);
  p.quad('steel', a[0], a[1], a[2], a[3]);
  p.quad('steel', c[3], c[2], c[1], c[0]);
}

function officeVents(p: Plot, a: Node, b: Node, first: number) {
  // Fit a recessed dark throat and sloped rain hood between the fin and
  // half-bay mullion. Turn back from the existing silver sill's top edge
  // (705 mm plus 64 mm) to close the recess when seen from above.
  const n = normal(a.base, b.base);
  const jamb = (s: number) => {
    const center = between(a.base, b.base, s);
    // Run the folded shell into the original pane by 4 mm. The inset
    // throat meets the underside of the slope 26 mm ahead of the pane.
    const back = shifted(center, n, -.004), front = shifted(center, n, .101);
    const throat = shifted(center, n, .026);
    return (y: number) => [
      at(back, y + .769), at(back, y + 1.033),
      at(front, y + .956), at(front, y + .769),
      at(throat, y + .769), at(throat, y + 1.011),
    ];
  };
  const left = jamb(.09), right = jamb(.435);
  const lastBelt = tower.belts[tower.belts.length - 1];
  for (let j = first; j < lastBelt; j++) {
    if (tower.belts.includes(j)) continue;
    const y = base + j * rise;
    const l = left(y), r = right(y);
    p.quad('liner', l[4], l[5], r[5], r[4]);
    p.quad('steel', l[2], l[1], r[1], r[2]);
    p.quad('steel', l[0], r[0], r[3], l[3]);
    p.quad('steel', l[0], l[1], l[2], l[3]);
    p.quad('steel', r[3], r[2], r[1], r[0]);
  }
}

export const westSmartCraft: ShanghaiSite = {
  key: 'westBundAIWindowVents', ways: [], requires: tower.ways,
  build: plot('AI Tower X office sun fins and vents', tower.center, p => {
    glassPalette(p);
    const ring = stations(tower);
    for (const [i,a] of ring.entries()) {
      if (!a.tangent || (a.side !== 2 && a.side !== 5)) continue;
      const b = ring[(i + 1) % ring.length];
      const clear = Math.max(skirtPoint(a,0)[1], skirtPoint(b,0)[1]) + .35;
      const first = Math.ceil((clear - base) / rise);
      finNose(p, a, base + first * rise);
      officeVents(p, a, b, first);
    }
  }),
};
