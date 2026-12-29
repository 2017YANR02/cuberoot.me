import { between, block, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The two west corners of Yaohua Rd at Yaolong Rd. The long tree belt
// follows the north kerb, then stops at the works gate. A thinner row
// runs behind the south pavement outside the site cabins and parking.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439045
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439046
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439046
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214330/439046
// OSM contributors, ODbL. Carriageway edges from ways 47380144,
// 72061899, 72061883, 55969366 and 72061895. No road or lot replacement.
const anchor: Point = [-2842, 9310];
const at = (x: number, y: number, z = 0): Vec3 => [x - anchor[0], y, z - anchor[1]];
const tau = Math.PI * 2;
const north: Plan = [
  [-2898.25,9294.14],[-2875.3,9284.04],[-2855.9,9276.09],[-2847.48,9271.94],
  [-2842.74,9267.37],[-2840.72,9262.56],
];
const south: Plan = [[-2898.63,9340.25],[-2863.85,9324.23],[-2833.08,9309.55],[-2827.02,9307.58]];
const west: Plan = [[-2845.74,9220.91],[-2839.82,9238.42],[-2836.99,9250.24]];
const field: Plan = [[-2799.43,9220.84],[-2794.35,9237.74],[-2790.56,9245.14]];
const works: Plan = [[-2818.73,9307.85],[-2816.62,9319.46],[-2812.19,9341.34],[-2809.41,9353.49]];
const tail: Plan = [[-2807.01,9363.73],[-2804.39,9380.87],[-2801.51,9397.81]];

export const bankAI06: ShanghaiSite = {
  key: 'bankAI06', ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Yaolong Road west verge', anchor, lots, material);
    const m = {
      dark: new Members(g, bedding(finish('Holly and shaded branches', 0x204736, .007, .94, .013))),
      green: new Members(g, bedding(finish('Broadleaf crown', 0x48713d, .006, .91, .018))),
      sun: new Members(g, bedding(finish('Young spring tips', 0x84994e, .01, .91, .027))),
      spray: new Members(g, plantMaterial(finish('Leaf sprays', 0xcce0a7, .008, .89, .019))),
      bark: new Members(g, finish('Trunks', 0x665040, .012, .85, .023)),
      bed: new Members(g, bedding(finish('Low planting', 0x344e27, .005, .95, .023))),
      granite: new Members(g, exteriorFinish(finish('Stone edging', 0x9b998a, .04, .72, .023), 'terrace')),
      steel: new Members(g, finish('Fence and posts', 0x3c4748, .47, .42, .021)),
      lamp: new Members(g, finish('Warm path lights', 0xffd99c, .08, .39, 2.19)),
    };
    let seed = 72061883;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const signed = () => 2 * random() - 1;

    // Each crown is built from overlapping lobes. Vary the upper and lower
    // silhouettes independently, leaving a gap above the understorey.
    function lobe(batch: Members, x: number, z: number, y: number, r: number, h: number, n: number) {
      const angle = tau * random();
      const tip = at(x + r * signed() * .27, y + h, z + r * signed() * .27);
      const foot = at(x, y - h, z);
      const upper: Vec3[] = [], lower: Vec3[] = [];
      for (let i = 0; i < n; i++) {
        const a = angle + (i + .13 * signed()) * tau / n;
        const dx = r * Math.cos(a), dz = r * Math.sin(a);
        const radius = .81 + .175 * signed(), inset = .71 + .168 * signed();
        lower.push(at(x + dx * radius, y - h * (.29 + signed() * .18), z + dz * radius));
        upper.push(at(x + dx * inset - dz * .31, y + h * (.47 + signed() * .19), z + dz * inset + dx * .31));
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        batch.triangle(foot, lower[i], lower[j]);
        batch.quad(lower[i], upper[i], upper[j], lower[j]);
        batch.triangle(tip, upper[j], upper[i]);
      }
    }
    function tree(x: number, z: number, height: number, radius: number, slender: boolean) {
      const a = random() * tau, fork = at(x + .18 * signed(), height * .37, z + .17 * signed());
      m.bark.strut(at(x, -.68, z), fork, height * .042, 5);
      const top = random() < .26 ? m.sun : m.green;
      for (let j = 0; j < 3; j++) {
        const t = a + 2.38 * j;
        const d = radius * (j ? .48 + .06 * signed() : .132);
        const u = x + Math.cos(t) * d, v = z + Math.sin(t) * d;
        const y = height * (.772 - .079 * j + signed() * .034);
        m.bark.strut(fork, at(u, y, v), height * (j ? .015 : .022), 4);
        lobe(j === 0 ? top : j === 1 ? m.green : m.dark, u, v, y,
          radius * (j ? .662 : .833), height * (slender ? .262 : .223), j ? 5 : 6);
      }
      // City atlas cards soften the outline without covering the gaps
      // under the trees through which the corner lamps are visible.
      for (let i = 0; i < 8; i++) {
        const t = a + i * 2.398, dx = Math.cos(t), dz = Math.sin(t), phase = random();
        const y = height * (.575 + .275 * phase), d = radius * (.79 - .219 * phase);
        const leaf = (s: number, h: number) => at(x + dx * (d + h * radius * .22) - dz * radius * s * .38,
          y + h * height * .173, z + dz * (d + h * radius * .22) + dx * radius * s * .38);
        m.spray.quad(leaf(-1,-1), leaf(-1,1), leaf(1,1), leaf(1,-1), .002,.995,.444,.005);
      }
    }

    // Lamp heads have an opaque upper hood and a recessed emitting face.
    // Their shorter stems sit on the road-side edge of the planting beds.
    function light([x,z]: Point, dx: number, dz: number, side: number) {
      const h = 3.071 + .22 * signed(), u = x - dz * .52 * side, v = z + dx * .52 * side;
      box(m.granite, at, x,.078,z, .39,.32,.39);
      m.steel.strut(at(x,-.19,z), at(x,h,z), .114, 5);
      m.steel.strut(at(x,h-.37,z), at(u,h+.054,v), .103, 4);
      box(m.steel, at, u,h+.068,v,.736,.126,.581);
      box(m.lamp, at, u,h-.122,v,.654,.264,.515);
    }

    function verge(path: Plan, width: number, count: number, radius: number, h: number, side: number) {
      const half = width / 2;
      let run = 0;
      const lengths = path.map((p,i) => i ? length(p,path[i-1]) : 0);
      const total = lengths.reduce((a,b) => a + b, 0);
      const point = (i: number, d: number, height: number) => {
        const [x,z] = offsetPoint(path,i,d);
        return at(x,height,z);
      };
      for (let i = 1; i < path.length; i++) {
        const a = path[i-1], b = path[i], span = lengths[i];
        const dx = (b[0] - a[0]) / span, dz = (b[1] - a[1]) / span;
        const local = (t: number, off: number): Point => {
          const [x,z] = between(a,b,t);
          return [x - dz * off, z + dx * off];
        };
        const p = (d: number, y: number) => point(i-1,d,y);
        const q = (d: number, y: number) => point(i,d,y);
        m.bed.quad(p(half,.065),q(half,.065),q(-half,.065),p(-half,.065));
        for (const s of [-1, 1]) {
          const outer = s * half, inner = s * (half - .183);
          const l = Math.min(outer,inner), r = Math.max(outer,inner);
          m.granite.quad(p(r,.143),q(r,.143),q(l,.143),p(l,.143));
          const near = s === 1 ? p : q, far = s === 1 ? q : p;
          m.granite.quad(near(outer,.143), near(outer,-.564), far(outer,-.564), far(outer,.143));
          m.granite.quad(near(inner,.065), near(inner,.143), far(inner,.143), far(inner,.065));
        }
        const shrubs = Math.ceil(span / 2.14);
        for (let j = 0; j < shrubs; j++) {
          const [x,z] = local((j + .5) / shrubs, signed() * half * .53);
          const size = .61 + random() * .61;
          lobe(j % 4 ? m.dark : m.green, x,z,.308 * size,1.17 * size,.624 * size,4);
        }
        for (let j = 0; j < count; j++) {
          const along = (j + .5) * total / count - run;
          if (along < 0 || along >= span) continue;
          const [x,z] = local((along + signed() * Math.min(.55,along,span-along)) / span, signed() * half * .51);
          // Pull crowns clear of the southern footway and the nearest
          // cabin at the works gate. The service yard stays unobstructed.
          const inset = path === south && x > -2860 && x < -2835 ? .53 : 0;
          const shift = path === works && z < 9323 ? .54 : 0;
          tree(x + shift,z + inset,h * (.87 + .23 * random()), radius * (.88 + .14 * random()), width < 4);
        }
        for (let dist = 5.56; dist < total - 1.8; dist += 21.7) {
          if (dist < run || dist >= run + span) continue;
          light(local((dist-run)/span, side * (half - .437)), dx,dz,side);
        }
        run += span;
      }
      for (const i of [0,path.length - 1]) {
        const d = i ? half : -half;
        m.granite.quad(point(i,d,.143),point(i,d,-.564),point(i,-d,-.564),point(i,-d,.143));
      }
    }
    verge(north, 7.15, 12, 3.59, 9.88, 1);
    verge(west, 4.92, 6, 3.16, 9.31, -1);
    verge(field, 3.74, 4, 2.53, 7.67, 1);
    verge(south, 4.39, 12, 3.02, 8.92, -1);
    verge(works, 3.48, 8, 2.723, 8.72, -1);
    verge(tail, 2.96, 4, 2.29, 6.71, -1);
    // A second line of smaller crowns stands in the wider northern bend.
    // Keep the turning apron between the two western verges clear.
    for (const [x,z] of [[-2888.44,9287.63],[-2872.09,9285.47],[-2859.74,9275.63]]) {
      tree(x,z,6.176 + random() * 1.66,2.653,false);
    }
    // Two short rails on the compound side. The gaps leave access to
    // the temporary parking apron and do not bridge its driveway.
    for (const path of [works,tail]) {
      for (let i = 1; i < path.length; i++) {
        const a = offsetPoint(path,i-1,1.982), b = offsetPoint(path,i,1.982);
        for (const y of [.594,1.132]) {
          m.steel.strut(at(a[0],y,a[1]), at(b[0],y,b[1]), .069, 4);
        }
        const n = Math.ceil(length(a,b) / 4.38);
        for (let j = 0; j < n + Number(i === path.length - 1); j++) {
          const [x,z] = between(a,b,j/n);
          m.steel.strut(at(x,-.621,z), at(x,1.16,z), .091, 4);
        }
      }
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
