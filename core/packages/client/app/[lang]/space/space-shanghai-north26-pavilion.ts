import { between, block, panel } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { anchor } from './space-shanghai-magnolia-mall-plan';
import { magnoliaPavilionGrid } from './space-shanghai-magnolia-mall-roofs';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Grid = ReturnType<typeof magnoliaPavilionGrid>;

// Keep the dated marks on the existing south-facing sign. Its flat front
// sits clear of the folded shading fins, so it needs a case and supports.
// Section depth and fixing sizes are estimates based on the host clearances.
function casing({ badge }: Grid, frame: Members, trim: Members) {
  const { face, y, inner, outer, field } = badge;
  const p = (i: number, radius: number, depth: number) =>
    face(radius * Math.cos(i * Math.PI / 16), y + radius * Math.sin(i * Math.PI / 16), depth);
  for (let i = 0; i < 32; i++) {
    const wall = (metal: Members, r: number, d: number, R: number, D: number) =>
      metal.quad(p(i, r, d), p(i+1, r, d), p(i+1, R, D), p(i, R, D));
    frame.triangle(face(0, y, .048), p(i+1, 1.966, .048), p(i, 1.966, .048));
    wall(trim, 1.966, .048, 1.996, .076);
    wall(frame, 1.996, .076, 1.996, .269);
    wall(trim, 1.996, .269, outer, .299);
    wall(frame, outer, .299, outer, .37);
    wall(frame, inner, .37, inner, .31);
    wall(trim, field, .31, field, .374);
  }
}

function brackets(g: CityGeometry, { badge, section, centre, elevation, shadeIntervals }: Grid,
  frame: Members, trim: Members) {
  const { face, y } = badge;
  for (const side of [-1, 1]) {
    const back = (h: number) => face(side * .648, h, -.005);
    panel(g, face, [.106, 3.186, .13], [side * .648, y+.16, -.005], frame.material);
    for (const row of [5, 6]) {
      const t = row / shadeIntervals, h = elevation(t) - .25;
      const edge = section(t, .04);
      // The curved nose crosses the right half of the sign. Select the
      // two different chords on either side of that seam.
      const root = side < 0 ? between(edge[0], edge[1], .22) : between(edge[0], edge[edge.length-2], .036);
      const [x, z] = between(root, centre, .003);
      const foot: Vec3 = [x, h, z], head = back(h);
      const collar = (u: number): Vec3 => [x + u*(head[0]-x), h, z + u*(head[2]-z)];
      frame.strut(foot, head, .094, 4, .115);
      g.beam(foot, collar(.18), .172, trim.material, .2);
      g.beam(collar(.87), head, .131, trim.material, .145);
      frame.strut(collar(.21), back(h-.673), .059, 4, .072);
    }
  }
}

// SOM describes a three-dimensional aluminium sunshade with a lighter
// profile at the crown. Keep the original folded panels and glazing.
// https://global.ctbuh.org/resources/papers/1860-Chua_2014_CitiesoftheFuture.pdf
function shades({ section, centre, elevation, shadeIntervals, glassCourses }: Grid,
  frame: Members, trim: Members) {
  const panes = Array.from({ length: glassCourses+1 }, (_, i) => section(i / glassCourses));
  for (let j = 1; j <= shadeIntervals; j++) {
    const t = j / shadeIntervals, y = elevation(t);
    // The glass is lofted along six straight chords in elevation. Land
    // each stay on the steel mullion, not the analytic curve between floors.
    // A 930 mm drop keeps every socket at least 185 mm from a course joint.
    const seat = y - .93;
    const station = (seat - elevation(0)) / (elevation(1) - elevation(0)) * glassCourses;
    const row = Math.floor(station);
    const profiles = section(t, .04).map(([x,z], i) => {
      const dx = x - centre[0], dz = z - centre[1], radius = Math.hypot(dx, dz);
      const at = (d: number, drop: number): Vec3 => [x + d * dx / radius, y - drop, z + d * dz / radius];
      if (i % 2 === 0) {
        const [a,b] = between(panes[row][i], panes[row+1][i], station-row);
        frame.strut([a, seat, b], at(-.106, .353), .061, 4, .085);
      }
      const lip = .032 + (.054 + .016 * dz / radius) * (1 - t);
      return [at(-.029, .416), at(.017, .464 + lip), at(.042, .435), at(-.011, .39)];
    });
    for (let i = 1; i < profiles.length; i++) {
      const a = profiles[i-1], b = profiles[i];
      frame.quad(a[0], a[1], b[1], b[0]);
      trim.quad(a[1], a[2], b[2], b[1]);
      trim.quad(a[2], a[3], b[3], b[2]);
    }
  }
}

export const pavilion26: ShanghaiSite = {
  key: 'magnoliaPavilionFittings26', ways: [], requires: [1318376929, 1318376930],
  build(lots, material) {
    const { g, group, finish } = block('Sinar Mas pavilion fittings', anchor, lots, material);
    const frame = new Members(g, finish('Graphite metalwork', 0x43494b, .37, .39, .097));
    const trim = new Members(g, finish('Silver hems', 0xb2bbbe, .48, .33, .158));
    const grid = magnoliaPavilionGrid();
    casing(grid, frame, trim);
    brackets(g, grid, frame, trim);
    shades(grid, frame, trim);
    frame.flush();
    trim.flush();
    return group();
  },
};
