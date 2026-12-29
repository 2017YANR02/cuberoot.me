import { CylinderGeometry } from 'three';
import { block, localFace, offsetPoint, panel, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// East end of the western green, Huishan lock. Retain OSM's turf, both
// original tree rows and the bankN01 lighting on the lower boughs.
// https://www.openstreetmap.org/way/870436406
// https://www.openstreetmap.org/way/1122156603
// The tall northern group, open lawn and two oblique paths are visible in
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439102
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439102
// MYP's photographs show pale coping and yellow-green hedges above dark
// leaves, slim capped poles and breaks where garden paths reach the quay.
// https://mydesignplus.cn/Work_detail.asp?Comid=650&ID=519
// https://mydesignplus.cn/UploadFile/20209/20200907160718579.jpg
// Hongkou documents front and bottom lighting in blue and yellow-green.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Individual stems, crown sizes, lamps, edging sections and the balance
// between the two washes are estimates, as are the colours assigned to each
// direction and the alignment of the path under the tree crowns.
const anchor: Point = [820, 205];
const at = (x: number, y: number, z: number): Vec3 => [x - anchor[0], y, z - anchor[1]];
const scatter = (seed: number) => {
  const t = Math.sin(seed * 18.315 + .41) * 15381.21;
  return t - Math.floor(t);
};

// Infill between existing stems at Z=199 and 210. Shorter trees follow
// the planted tongue between the paths. Do not fill the lawn at the west.
const grove = [
  // x, z, height, crown radius
  [794.79, 204.66, 9.56, 3.77], [801.97, 205.31, 11.83, 4.27],
  [804.16, 196.52, 8.92, 3.56], [810.31, 193.89, 10.43, 3.98],
  [813.49, 203.39, 12.68, 4.32], [821.49, 192.44, 11.64, 4.34],
  [829.63, 190.38, 9.74, 3.75], [835.74, 191.72, 8.68, 3.37],
  [844.13, 201.26, 11.57, 4.36], [805.74, 212.32, 8.64, 3.21],
  [816.47, 216.48, 7.26, 2.91], [823.12, 215.24, 8.83, 3.28],
  [829.31, 213.64, 7.57, 3.07], [844.41, 217.91, 6.54, 2.46],
];

export const bankAB04: ShanghaiSite = {
  key: 'bankAB04',
  ways: [],
  requires: [1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan east grove', anchor, lots, material);
    const bark = new Members(g, finish('Forked trunks', 0x69533f, .044, .89, .113));
    const shade = new Members(g, bedding(finish('Crown shade', 0x254737, .024, .95, .101)));
    const leaf = new Members(g, bedding(finish('Upper leaves', 0x487035, .031, .93, .164)));
    const jade = new Members(g, bedding(finish('Blue green side light', 0x348979, .025, .92, .779)));
    const fern = new Members(g, bedding(finish('Fern green', 0x638840, .017, .91, .397)));
    const lime = new Members(g, bedding(finish('Yellow green uplight', 0x97ac47, .023, .87, .669)));
    const steel = finish('Dark edging and lamp posts', 0x495253, .48, .43, .12);
    const stone = finish('Grey coping', 0xb4b5a9, .076, .72, .192);
    const opal = finish('Warm opal glass', 0xffd390, .114, .33, 1.94);

    // Use three rings for branches and two for hedges. Keep shade on top
    // on the inland side. Only the lower leaves catch the upturned light.
    function spray([x, y, z]: Vec3, rx: number, ry: number, rz: number, seed: number,
      wash: Members, shrub = false) {
      const count = shrub ? 5 : 7;
      const base: Vec3 = [x, y - ry, z];
      const tip: Vec3 = [x + rx * .17 * Math.sin(seed), y + ry * (shrub ? .81 : 1), z + rz * .138 * Math.cos(seed)];
      const ring = (height: number, radius: number, twist: number) => {
        const row: Vec3[] = [];
        for (let j = 0; j < count; j++) {
          const a = seed + j * Math.PI * 2 / count + twist;
          const r = radius * (.78 + .31 * scatter(a));
          row.push([x + Math.cos(a) * rx * r, y + ry * (height + .22 * (scatter(a + 3) - .5)),
            z + Math.sin(a) * rz * r]);
        }
        return row;
      };
      const low = ring(-.58, .76, -.14), middle = ring(shrub ? .574 : -.04, 1, .18);
      const high = shrub ? middle : ring(.59, .72, -.08);
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count;
        const south = middle[j][2] + middle[k][2] > z * 2 - rz * .3;
        const side = south ? wash : shade;
        const top = shrub ? wash : leaf;
        const bounce = wash === jade ? fern : lime;
        (south ? bounce : shade).triangle(base, low[j], low[k]);
        side.quad(low[j], middle[j], middle[k], low[k]);
        if (!shrub) {
          const upper = wash === jade ? jade : fern;
          (south ? upper : leaf).quad(middle[j], high[j], high[k], middle[k]);
        }
        (south ? top : shade).triangle(tip, high[k], high[j]);
      }
    }

    grove.forEach(([x, z, h, r], index) => {
      const seed = x * 2.13 + z;
      const fork = at(x, h * .335, z);
      // The local grass is at -.10, the city base at -.35.
      const top = h * .394;
      g.add(new CylinderGeometry(h * .014, h * .026, top + .42, 8),
        bark.material, at(x, (top - .42) / 2, z));
      for (let j = 0; j < 9; j++) {
        const t = seed + 2.4 * j + scatter(seed + j) * .26;
        const d = r * (.695 - .076 * j);
        const dx = Math.cos(t) * d, dz = Math.sin(t) * d;
        const y = h * (.52 + .037 * j + .023 * scatter(t + 1));
        const elbow = at(x + dx * .41, y * .78, z + dz * .41);
        const end = at(x + dx, y, z + dz);
        bark.strut(fork, elbow, h * .014, 4);
        bark.strut(elbow, end, h * .009, 4);
        const light = (index + j * 3) % 7;
        const wash = light < 4 ? jade : light === 4 ? lime : fern;
        const size = r * (.426 + .134 * scatter(t));
        spray(end, size, h * (.139 + .045 * scatter(t + 7)), size * .87, t, wash);
      }
    });

    // Two pale paths cross the green, stopping on the surveyed granite
    // aprons. Match the two different bearings at the north and east end
    // of huishanLandings and the sloping edge of the original esplanade.
    // Where the canopies obscure the route, skirt the existing tree pits.
    function path(line: Plan, north: boolean) {
      const edge = (d: number, rise: number) => line.map((_, i) => {
        const [x, z] = offsetPoint(line, i, d);
        if (i > 0 && i < line.length - 1) return at(x, -.037 + rise, z);
        // Cut each end along the apron tangent. Project along the path so
        // even an oblique landing retains the full clear width.
        const other = line[i === 0 ? 1 : i - 1];
        const dx = other[0] - line[i][0], dz = other[1] - line[i][1];
        const trim = rise * 3;
        if (i === 0) {
          const slope = 2.3 / 79.2;
          const t = (234.2 + (x - 798.2) * slope - 11.917 - trim - z) / (dz - slope * dx);
          return at(x + t * dx, .056 + rise, z + t * dz);
        }
        if (north) {
          const slope = 7.24 / 33.75;
          const t = (186.64 + (x - 816.77) * slope - .083 + trim - z) / (dz - slope * dx);
          return at(x + t * dx, .04 + rise, z + t * dz);
        }
        const slope = -2.68 / 30.2;
        const t = (850.52 + (z - 193.88) * slope + .082 - trim - x) / (dx - slope * dz);
        return at(x + t * dx, .04 + rise, z + t * dz);
      });
      spanDeck(g, stone, edge(-.917, 0), edge(.917, 0), .491);
      for (const d of [-.936, .936]) {
        spanDeck(g, steel, edge(d - .034, .014), edge(d + .034, .014), .437);
      }
    }
    path([[805.55, 222.5], [814.22, 213.45], [815.31, 207.30], [819.23, 203.42],
      [826.9, 201.8], [831.9, 201.17], [835.33, 199.36], [836.29, 197.57],
      [839.2, 194.71], [843.9, 192.36]], true);
    path([[830.62, 223.21], [834.47, 219.44], [837.98, 215.88],
      [843.7, 210.55], [849.2, 208.9]], false);

    // A pair of clipped hedges flanks the paths. The inner planting is
    // taller. Leave breaks for both diagonal approaches to the promenade.
    function hedge(a: Point, b: Point, id: number) {
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const f = localFace(a[0] - anchor[0], a[1] - anchor[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      panel(g, f, [run, .86, 1.18], [run / 2, .016, 0], stone);
      panel(g, f, [run + .065, .126, 1.246], [run / 2, .462, 0], stone);
      const count = Math.ceil(run / .74);
      for (let j = 0; j < count; j++) {
        const u = (j + .5) * run / count, t = id * 37 + j * 1.14;
        const h = .503 + .172 * scatter(t);
        spray(f(u, .821, -.282), .628, h, .552, t, scatter(t + 5) > .29 ? lime : fern, true);
        spray(f(u, .593, .282), .596, h * .74, .497, t + 2, scatter(t + 8) > .32 ? leaf : jade, true);
      }
      const bays = Math.ceil(run / 3.35);
      for (let j = 0; j < bays; j++) {
        const u = run * (j + .5) / bays, span = run / bays - .25;
        panel(g, f, [span, .156, .081], [u, .277, .605], steel);
        panel(g, f, [span - .12, .091, .046], [u, .286, .653], opal);
      }
    }
    hedge([791.49, 218.99], [801.84, 219.89], 1);
    hedge([812.03, 220.41], [820.39, 219.43], 2);
    hedge([820.83, 219.29], [829.37, 217.07], 3);
    hedge([830.09, 216.91], [835.72, 214.34], 4);
    hedge([837.88, 210.17], [846.84, 205.86], 5);
    hedge([841.29, 219.52], [846.83, 220.46], 6);

    // Short, shielded park lamps on the garden side of the angled paths.
    // Retain the taller fixtures and the seating along the water's edge.
    for (const [x, z, yaw] of [[807.14, 215.62, .23], [816.38, 202.95, -.72],
      [832.15, 214.32, -.44], [842.56, 206.16, -.46]]) {
      const f = localFace(x - anchor[0], z - anchor[1], yaw);
      panel(g, f, [.42, .627, .417], [0, -.096, 0], stone);
      panel(g, f, [.172, 3.427, .16], [0, 1.812, 0], steel);
      panel(g, f, [.41, .179, .426], [0, 3.431, .057], steel);
      panel(g, f, [.355, .513, .366], [0, 3.739, .055], opal);
      panel(g, f, [.527, .093, .57], [0, 4.018, .053], steel);
    }
    for (const m of [bark, shade, leaf, jade, fern, lime]) m.flush();
    return group();
  },
};
