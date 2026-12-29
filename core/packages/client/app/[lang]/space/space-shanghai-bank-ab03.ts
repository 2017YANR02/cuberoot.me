import { CatmullRomCurve3, CylinderGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-marina-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// River-facing fittings on Huishan's west landing, OSM way 71118583.
// The designers' river views show the white guide piles, dark rubbing
// edge, saucer lamps and yellow pavement warning stripe. See also the
// interruptions and gangway positions in Esri tiles 439098 through 439101.
// https://mydesignplus.cn/Work_detail.asp?Comid=650&ID=519
// https://mydesignplus.cn/UploadFile/20209/20200907160715026.jpg
// https://mydesignplus.cn/UploadFile/20209/20200907160716737.jpg
// https://mydesignplus.cn/UploadFile/20209/20200907160716992.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439099
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439101
// https://www.openstreetmap.org/way/71118583
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Berth furnishings, individual line leads, fixture dimensions and warm
// reflections on the pile faces are estimates. Water is the city surface.
const origin: Point = [685, 238];
const west = 660.05345655;
const z = (x: number) => x < 602.2 ? 241 - (x - 602.2) * 4.8 / 55.4
  : x < 704 ? 241 - (x - 602.2) * 3.53 / 101.8 : 237.47 - (x - 704) * 3.27 / 94.2;
const f: Face = (x, y, d = 0) => [x - origin[0], y, z(x) + d - origin[1]];
const floor = (x: number) => .645 + .06 * Math.min(1, Math.max(0, (x - west) / (704 - west)));

export const bankAB03: ShanghaiSite = {
  key: 'bankAB03', ways: [], requires: [1322937146, 1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan west berth fittings', origin, lots, material);
    const rubber = new Members(g, finish('Marine rubber', 0x232d34, .086, .768, .045));
    const collar = new Members(g, finish('Guide collars', 0x546166, .472, .443, .111));
    const steel = new Members(g, finish('Aluminium shields', 0xadb9bd, .613, .36, .228));
    const cord = new Members(g, finish('Braided pendants', 0xb8a98d, .033, .865, .235));
    const yellow = new Members(g, finish('Yellow safety paint', 0xe1b22d, .022, .71, .255));
    const wash = new Members(g, finish('Amber backwash', 0xd6a069, .238, .578, .89));
    const lens = new Members(g, finish('Warm footlights', 0xffc279, .074, .342, 2.32));
    const opal = new Members(g, finish('Opal diffusers', 0xffe0af, .065, .329, 2.73));

    // Face strips wrap only the riverward facets of the existing octagonal
    // guide piles. Leave their white cap, upper lens and free sleeve intact.
    for (const x of [615.57, 627, 638.48, 649.9, 661.38, 672.71, 684.15, 695.54, 707.02,
      723.92, 735.33, 780.71]) {
      const d = 1.31;
      const p = (j: number, y: number): Vec3 => {
        const angle = j * Math.PI / 4, r = .295 - (y + .514) * .009 / 3.241;
        const [u, , v] = f(x, y, d);
        return [u + r * Math.sin(angle), y, v + r * Math.cos(angle)];
      };
      for (const j of [-2, -1, 0, 1]) {
        const m = j === -1 ? wash : j === 0 ? steel : collar;
        m.quad(p(j, 1.007), p(j + 1, 1.007), p(j + 1, 2.36), p(j, 2.36));
      }
      for (const h of [1.011, 2.352]) {
        g.add(new CylinderGeometry(.307, .309, .073, 8), collar.material, f(x, h, d));
      }
      // The aluminium ridge and a short prismatic marker sit on the
      // centre fold. The sides keep the original enamel visible inland.
      steel.strut(f(x, 1.022, d + .291), f(x, 2.342, d + .287), .071, 4, .109);
      box(opal, [.152, .313, .089], [x, 2.069, d + .308], f);
      box(wash, [.17, .554, .067], [x, 1.547, d + .314], f);
    }

    // Keep the 3.2 m timber floats, their existing cleats and their dark
    // longitudinal rub rails. Hang a horizontal fender by its two eyes,
    // directly from a selected pair of horns. No lines cross the gangways.
    const fender = (x: number, half: number) => {
      const d = 4.059, h = .286;
      const [cx, , cz] = f(x, h, d);
      const a = Math.atan2(z(x + 1) - z(x - 1), 2), c = Math.cos(a), s = Math.sin(a);
      const axis = (u: number, y: number, off: number): Vec3 => [cx + c * u - s * off, y, cz + s * u + c * off];
      rubber.strut(axis(-half, h, 0), axis(half, h, 0), .446, 10);
      for (const side of [-1, 1]) {
        const end = half * side;
        collar.strut(axis(end - .137 * side, h, 0), axis(end - .079 * side, h, 0), .463, 10);
        // Reduced end boss and a closed bevel return into the rubber.
        const ring = (k: number, u: number, r: number) => {
          const a = side * Math.PI * k / 5;
          return axis(u, h + r * Math.sin(a), r * Math.cos(a));
        };
        for (let j = 0; j < 10; j++) {
          const tip = end + side * .081;
          rubber.quad(ring(j, end, .223), ring(j, tip, .118),
            ring(j + 1, tip, .118), ring(j + 1, end, .223));
          rubber.triangle(axis(tip, h, 0), ring(j + 1, tip, .118), ring(j, tip, .118));
        }
        const eye = axis(end + side * .047, .467, 0);
        const shackle = new TorusGeometry(.069, .016, 3, 7, Math.PI * 1.43);
        shackle.rotateZ(-Math.PI * .215).rotateY(Math.PI / 2 - a);
        g.add(shackle, steel.material, eye);
        // The line takes a turn over the horn, drops to the outer timber
        // edge, then passes through the shackle and tucks below its boss.
        const line = [
          f(x + .11 * side, .511, 3.478), f(x + .178 * side, .561, 3.539),
          f(x + .184 * side, .64, 3.477), f(x + .157 * side, .562, 3.41),
          f(x + .19 * side, .483, 3.513), f(x + .347 * side, .453, 3.739),
          axis(end + side * .088, .45, -.19), axis(end + side * .106, .482, -.06),
          axis(end + side * .043, .489, 0), axis(end + side * .027, .431, .041),
        ];
        const path = new CatmullRomCurve3(line.map(point => new Vector3(...point)));
        g.add(new TubeGeometry(path, 10, .021, 4), cord.material);
      }
    };

    // Shield the toe lamps between cleats, leaving the roller and mooring
    // hardware in shade. The warm return is on the edge of the dock itself.
    const toe = (a: number, b: number, bright: boolean) => {
      const top = (u: number) => f(u, .466, 3.861);
      const bottom = (u: number) => f(u, .205, 3.906);
      wash.quad(bottom(a), bottom(b), top(b), top(a));
      collar.quad(top(a), top(b), f(b, .223, 3.853), f(a, .223, 3.853));
      rubber.strut(f(a, .445, 3.798), f(b, .445, 3.798), .122, 4, .083);
      (bright ? opal : lens).strut(f(a + .044, .416, 3.884), f(b - .044, .416, 3.884), .085, 4, .159);
    };
    for (const [a, b] of [[609.28, 711.13], [721.29, 740.57], [775.38, 789.98]]) {
      const count = Math.round((b - a) / 5.1), w = (b - a) / count;
      for (let i = 0; i < count; i++) {
        const x = a + (i + .5) * w, hung = i % 2 === 0 || i === count - 1;
        const clear = hung ? .82 : .39;
        toe(x - w / 2 + .121, x - clear, i % 3 === 0);
        toe(x + clear, x + w / 2 - .121, i % 3 === 2);
        if (hung) fender(x, .512 + .054 * (i % 3));
      }
    }

    // The photographed yellow pavement stripe turns with the three bank
    // tangents. Interrupt it at each of the three original bollard pads.
    for (const [a, b] of [[580.08, 602.2], [602.2, west], [west, 704], [704, 718.68],
      [719.42, 745.58], [746.31, 772.49], [773.26, 789.92]]) {
      const stripe = (x: number) => f(x, floor(x) - .001, -.648);
      yellow.strut(stripe(a + .017), stripe(b - .017), .119, 4, .026);
    }

    // Pick up the existing guard shoes. The folded downward light shields
    // attach to the low bar, a metre below the retained handrail lamps.
    // Stop at the two service platforms instead of spanning the openings.
    const bay = (a: number, b: number, n: number, row: number) => {
      const pitch = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const l = a + pitch * (i + .154), r = a + pitch * (i + .846);
        if (l < 580.04 || r > 789.95 || (r > 593.6 && l < 596.5) || (r > 751.61 && l < 756.83)) continue;
        const y = row === 0 ? .89 : row === 1 ? floor((l + r) / 2) + .136 : .865;
        const h = row === 0 ? .97 : row === 1 ? .925 : .904;
        const a0 = f(l, y - .026, .008), a1 = f(r, y - .026, .008);
        const b0 = f(l, h + .08, .086), b1 = f(r, h + .08, .086);
        wash.quad(a0, a1, b1, b0);
        steel.quad(b0, b1, f(r, y - .017, -.016), f(l, y - .017, -.016));
        collar.strut(f(l - .012, h + .08, .056), f(r + .012, h + .08, .056), .107, 4, .036);
        const glow = i % 4 === 1 ? opal : lens;
        glow.strut(f(l + .051, h, .078), f(r - .051, h, .078), .079, 4, .129);
      }
    };
    bay(546.8, 602.2, 21, 0);
    bay(602.2, west, 22, 0);
    bay(west, 704, 20, 1);
    bay(704, 798.2, 41, 2);

    // Existing split saucers in bundMarina and the three lamps on the
    // sloping connector. Mount a louvred diffuser under each original head.
    const hood = ([u, y, v]: Vec3) => {
      g.add(new CylinderGeometry(.268, .142, .379, 10), opal.material, [u, y - .177, v]);
      g.add(new CylinderGeometry(.173, .171, .076, 10), collar.material, [u, y - .376, v]);
      for (const side of [-1, 1]) {
        const q = u + side * .102;
        steel.strut([q, y - .379, v], [q + side * .168, y + .036, v], .045);
      }
      for (const h of [.125, .241]) {
        const r = .278 - h * .311;
        g.add(new CylinderGeometry(r, r, .033, 10), steel.material, [u, y - h, v]);
      }
      box(wash, [.127, 1.63, .081], [u, y - 1.169, v + .081]);
    };
    const garden = localFace(524.27 - origin[0], 201.39 - origin[1], Math.atan2(-3.8, 40.7));
    for (const [a, b, c, d, n] of [[18.304, 46.3121, 73.9103, 46.683, 21],
      [73.9103, 46.683, 131.7, 50.061, 22]]) {
      for (let i = 1; i < n; i += 5) {
        const p = garden(a + (c - a) * i / n, 4.849, b + (d - b) * i / n - .314);
        if (p[0] + origin[0] > 580.5) hood(p);
      }
    }
    for (const x of [666.2, 679.61, 693.12]) hood(f(x, floor(x) + 4.452, -4.92));
    for (const m of [rubber, collar, steel, cord, yellow, wash, lens, opal]) m.flush();
    return group();
  },
};
