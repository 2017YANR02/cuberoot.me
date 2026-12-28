import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { AvenueTrees } from './space-bund-plane-trees-crowns';
import { avenueFinish } from './space-bund-plane-trees-finish';
import { treeSites, type TreeSite } from './space-bund-plane-trees-sites';
import { bundPlazaY as grade } from './space-bund-promenade-grade';
import type { Lot, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';

type Border = TreeSite['borders'][number];
type Pit = TreeSite['grates'][number];
type Surface = (u: number, v: number, height: number) => Vec3;
const anchor: Point = [-1230, 1590];

function surface({ point }: Pick<Border, 'point'>): Surface {
  return (u, v, h) => {
    const [x, z] = point(u, v);
    return [x, grade + h, z];
  };
}

// Mitre all four corners of the kerb. Profile pairs step inwards and
// upwards from the paving, then back down into soil or a cast-iron rebate.
function curb(p: Plot, f: Surface, length: number, width: number, profile: Point[], key: string, pitch?: number) {
  const corner = (i: number, [inset, h]: Point) => f(
    (i === 0 || i === 3 ? -1 : 1) * (length / 2 - inset),
    (i < 2 ? -1 : 1) * (width / 2 - inset), h);
  for (let j = 1; j < profile.length; ++j) {
    const lo = profile[j - 1], hi = profile[j];
    for (let i = 0; i < 4; ++i) {
      const k = (i + 1) % 4;
      const span = i % 2 ? width : length;
      const courses = pitch && (j === 1 || j === 3) ? Math.round(span / pitch) : 1;
      // Segment the two exposed faces of the long stone surrounds. Cuts
      // continue from the face across the cap, even at the mitred ends.
      const cut = (s: number, [inset, height]: Point) => {
        const sign = i < 2 ? 1 : -1;
        return i % 2 ? f(sign * (length / 2 - inset), sign * s, height)
          : f(sign * s, -sign * (width / 2 - inset), height);
      };
      let a = corner(i, lo), b = corner(i, hi);
      for (let n = 1; n < courses; ++n) {
        const s = span * (n / courses - .5);
        const left = cut(s - .0045, lo), right = cut(s - .0045, hi);
        p.quad(key, a, left, right, b);
        a = cut(s + .0045, lo);
        b = cut(s + .0045, hi);
        p.quad('joints', left, a, b, right);
      }
      p.quad(key, a, corner(k, lo), corner(k, hi), b);
    }
  }
}

function grate(p: Plot, trees: AvenueTrees, pit: Pit) {
  const f = surface(pit);
  curb(p, f, 1.79, 1.79, [[0, -.047], [0, .021], [.012, .033], [.121, .033], [.136, .018], [.136, .004]], 'granite');
  curb(p, f, 1.515, 1.515, [[0, .005], [0, .034], [.043, .034], [.043, .005]], 'iron');
  p.quad('soil', f(-.76, -.76, .006), f(.76, -.76, .006), f(.76, .76, .006), f(-.76, .76, .006));
  const ray = (angle: number, r: number, h: number) => f(r * Math.cos(angle), r * Math.sin(angle), h);
  const count = 32;
  for (let i = 0; i < count; ++i) {
    const a = tau * i / count, b = tau * (i + 1) / count;
    // Two retaining hoops, a clear central opening for the trunk and
    // radial bars terminating under a square outer lip. The slots are open.
    for (const [inR, outR, h] of [[.362, .409, .035], [.562, .583, .031]]) {
      const P = ray(a, inR, h), Q = ray(b, inR, h), R = ray(b, outR, h), S = ray(a, outR, h);
      p.quad('iron', P, S, R, Q);
      p.quad('iron', P, Q, ray(b, inR, .005), ray(a, inR, .005));
      p.quad('iron', S, ray(a, outR, .005), ray(b, outR, .005), R);
    }
    const mid = (a + b) / 2;
    const side = (d: number, end: boolean, h: number) => {
      const t = mid + d * (end ? .028 : .036);
      return ray(t, end ? .731 / Math.max(Math.abs(Math.sin(t)), Math.abs(Math.cos(t))) : .393, h);
    };
    const A = side(-1, false, .025), B = side(-1, true, .025);
    const C = side(1, true, .025), D = side(1, false, .025);
    p.quad('iron', A, B, C, D);
    p.quad('iron', A, side(-1, false, .004), side(-1, true, .004), B);
    p.quad('iron', D, C, side(1, true, .004), side(1, false, .004));
  }
  for (const u of [-.661, .661]) for (const v of [-.661, .661]) {
    const [x, z] = pit.point(u, v);
    p.box('iron', x, grade + .02, z, .126, .023, .126, pit.angle);
    const head = (i: number, h: number) => f(u + .024 * Math.cos(i * tau / 6), v + .024 * Math.sin(i * tau / 6), h);
    for (let i = 0; i < 6; ++i) {
      const a = head(i, .043), b = head(i + 1, .043);
      p.quad('studs', head(i, .031), head(i + 1, .031), b, a);
      p.tri('studs', f(u, v, .044), a, b);
    }
  }
  trees.grow(pit, grade + .006, true);
}

function garden(p: Plot, trees: AvenueTrees, bed: Border) {
  const f = surface(bed);
  const { length, width, hedge } = bed;
  const u = length / 2 - .157, v = width / 2 - .157;
  const h = .134;
  curb(p, f, length, width, [[0, -.062], [0, .163], [.013, .178], [.146, .178], [.162, .166], [.162, .109]], 'granite', 1.32);
  p.quad('turf', f(-u, -v, h), f(u, -v, h), f(u, v, h), f(-u, v, h));

  if (hedge) {
    const side = (hedge === 'river' ? 1 : -1) * (v - .449);
    // Low clipped borders stop before both ends, leaving a grass margin
    // where pedestrians turn around each planting bed.
    const n = Math.floor((length - 2.23) / .611);
    for (let j = 0; j < n; ++j) {
      const s = (j - (n - 1) / 2) * .611;
      const [x, y, z] = f(s, side + .045 * Math.cos(j), h);
      const height = .453 + .083 * Math.sin(.32 * s + bed.z) + p.random() * .057;
      trees.shrub(x, y, z, height);
    }
  }
  for (const t of bed.trees) {
    // Small uneven mulch rings meet the root flares and catch their shade.
    const radius = .041 * t.h;
    const rim = (i: number): Vec3 => {
      const angle = i * tau / 12;
      const r = radius * (1 + .117 * Math.cos(5 * angle + t.z));
      return [t.x + r * Math.cos(angle), grade + h + .007, t.z + r * Math.sin(angle)];
    };
    for (let i = 0; i < 12; ++i) p.tri('soil', [t.x, grade + h + .023, t.z], rim(i + 1), rim(i));
    trees.grow(t, grade + h + .013, false);
  }
}

export function bundTrees(_lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[]) {
  const p = new Plot(material, font, ...anchor, 'Bund tree gardens');
  heritageFinish(p.paint('granite', 0xa6a19a, .028, .811, .034), 'granite');
  p.paint('joints', 0x6e6b65, .013, .961, .021);
  avenueFinish(p.paint('iron', 0x4d504b, .51, .598, .025), 'iron');
  p.paint('studs', 0x8c8777, .63, .573, .031);
  avenueFinish(p.paint('soil', 0x33291f, .015, .962, .009), 'soil');
  avenueFinish(p.paint('turf', 0x637f3f, .01, .94, .021), 'grass');
  avenueFinish(p.paint('stakes', 0x463d33, .019, .811, .026), 'ridge');
  p.paint('ties', 0x373530, .072, .847, .023);
  const sections = treeSites(roads).map(site => {
    // Separate the dense crowns at the two large plazas. Their bounding
    // volumes can be culled independently from a street-level camera.
    const treePlot = new Plot(material, font, ...anchor, 'Bund trees ' + site.name);
    const trees = new AvenueTrees(treePlot, p);
    for (const pit of site.grates) grate(p, trees, pit);
    for (const bed of site.borders) garden(p, trees, bed);
    return trees.finish();
  });
  const group = p.finish();
  for (const part of sections) group.add(...part.children);
  return group;
}
