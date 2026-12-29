import { block, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The planted fork just east of the Huishan lock, within the original lawn.
// https://www.openstreetmap.org/way/870436407
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439105
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439105
// The aerial shows the curved red lane, a low strip along the basin, a
// much denser clump to the south and an opening at the paved intersection.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Hongkou describes front and underside lighting in blue and yellow-green.
// The angular washes below are static approximations. Tree centres, spread,
// heights and lamp spacing are estimated. The lanterns follow huishanEast.
const origin: Point = [1030, 204];
// Ground on the original green is -0.75, 100 mm below block's datum.
const at = (x: number, h: number, z: number): Vec3 => [x - origin[0], h - .1, z - origin[1]];
const turn = Math.PI * 2;
const sample = (n: number) => {
  const t = Math.sin(13.5887 * n + .451) * 14541.61;
  return t - Math.floor(t);
};

// Leave the existing west crowns, the park seeds and the eastern tree
// seats in place. The last line of Huishan's west grove ends at x=1010.
// Each tuple is a survey-plane position, crown height and radial spread.
type Tree = [x: number, z: number, height: number, spread: number];
const grove: Tree[] = [
  [1014.05, 197.81, 9.84, 3.62], [1016.68, 191.35, 7.66, 2.34], [1025.03, 196.44, 8.07, 3.44],
  [1033.85, 192.54, 7.24, 2.77], [1040.31, 197.52, 9.98, 3.37], [1046.11, 204.12, 8.07, 2.89],
  [1050.61, 208.93, 6.78, 2.42], [1046.97, 182.65, 8.84, 3.83], [1049.85, 191.17, 11.2, 3.64],
  [1019.13, 210.79, 8.43, 3.29], [1025.31, 206.62, 10.82, 3.81], [1031.85, 206.35, 11.67, 3.51],
  [1038.75, 209.91, 9.43, 3.84], [1018.37, 217.46, 6.78, 2.67], [1024.37, 216.62, 8.46, 3.56],
  [1031.53, 211.57, 10.03, 3.07], [1036.43, 217.8, 8.69, 3.65], [1043.09, 216.42, 8.03, 3.24],
  [1049.63, 217.51, 6.57, 2.81], [1019.7, 199.28, 7.68, 3.25],
];
// Along the verges of footways 1370139921–23 and cycleways 656626151/153.
// Allow for the 3.2 m wide raised strip west of x=1025 in huishanLandings.
const lamps: Point[] = [
  [1012.12, 202.21], [1020.39, 204.95], [1027.83, 199.33], [1034.76, 202.57],
  [1041.27, 207.11], [1047.79, 212.48], [1047.37, 220.03], [1018.39, 184.12], [1042.87, 190.56],
];

export const bankAB10: ShanghaiSite = {
  // Anchor to the original pavilion. The lot lookup contains buildings only.
  key: 'bankAB10', ways: [], requires: [1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan garden fork', origin, lots, material);
    const batches: Members[] = [];
    const layer = (role: string, colour: number, power: number, metal = .014, rough = .91) => {
      const batch = new Members(g, finish(role, colour, metal, rough, power));
      batches.push(batch);
      return batch;
    };
    const bark = layer('bark', 0x67523e, .089);
    const iron = layer('coated steel', 0x3a4040, .052, .46, .43);
    const bronze = layer('lantern reflections', 0xb58c4d, .386, .11, .76);
    const shade = layer('deep evergreen', 0x265038, .086);
    const leaf = layer('outer foliage', 0x577239, .158);
    const jade = layer('blue green front wash', 0x367668, .78);
    const lime = layer('yellow green uplight', 0x749747, .58);
    for (const m of [shade, leaf, jade, lime]) bedding(m.material);
    const honey = layer('amber return', 0xfbb96e, 1.07, .123, .42);
    const opal = layer('shielded opal lens', 0xffd594, 3.12, .032, .36);

    // Each lobe has a broken profile and its own light direction. Keep
    // upper faces in shadow, with stronger colour on the lower, riverward
    // facets. The smallest lobes share a single ring at their widest point.
    function lobe(x: number, y: number, z: number, r: number, h: number, seed: number,
      uplight: Members, small = false) {
      const n = small ? 5 : 7;
      const phase = seed * 2.39996;
      const low = at(x, y - h, z);
      const high = at(x + r * .22 * Math.sin(seed), y + h, z + r * .15 * Math.cos(seed));
      const ring = (s: number) => Array.from({ length: n }, (_, i) => {
        const a = phase + turn * i / n + s * .156;
        const reach = r * (.804 + .287 * sample(seed + i + s));
        return at(x + reach * Math.cos(a), y + h * (s + .26 * sample(seed - i) - .13),
          z + reach * Math.sin(a) * .94);
      });
      const bottom = ring(small ? 0 : -.37), top = small ? bottom : ring(.374);
      const lamp = y > 3 && y < 6 && lamps.find(([a, b]) => Math.hypot(a - x, b - z) < 3.34);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const bearing = phase + (i + .5) * turn / n;
        const river = Math.sin(bearing - .46);
        const u = sample(seed * 17 + i);
        const outer = river > .06 + u * .62 ? uplight : u > .5 ? leaf : shade;
        const tip = river > .52 && u < .32 ? jade : u > .26 ? leaf : shade;
        const warm = lamp && (lamp[0] - x) * Math.cos(bearing) + (lamp[1] - z) * Math.sin(bearing) > .7;
        (warm ? bronze : river > -.45 ? uplight : shade).triangle(low, bottom[i], bottom[j]);
        if (!small) outer.quad(bottom[i], top[i], top[j], bottom[j]);
        tip.triangle(high, top[j], top[i]);
      }
      // Fold a few short sprays outward from the river side of each
      // canopy. The root of each fold is a vertex on its parent lobe.
      if (y < 3) return;
      const facing = Math.round((2.04 - phase) * n / turn);
      for (let k = 0; k < (small ? 1 : 2); k++) {
        const i = ((facing + k) % n + n) % n;
        const a = phase + turn * i / n, c = Math.cos(a), s = Math.sin(a);
        const root = k ? top[i] : bottom[i];
        const q = (d: number, lift: number, u: number): Vec3 => [
          root[0] + r * (d * c - u * s), root[1] + h * lift, root[2] + r * (d * s + u * c),
        ];
        const t = q(.36, .177 + .253 * sample(a), .12);
        (k ? jade : leaf).triangle(root, t, q(.245, -.041, .298));
        (k ? leaf : uplight).triangle(root, q(.162, .24, -.132), t);
      }
    }

    // Sweep a stack of tapered sections. Adjacent pieces share the ring
    // at each profile change, including the underside of the lamp hoods.
    type Course = [height: number, radius: number, material: Members];
    function post(x: number, z: number, profile: Course[], sides: number, lean?: number) {
      const ring = (h: number, r: number) => Array.from({ length: sides }, (_, i) => {
        const a = turn * (i + .25) / sides;
        return at(x + r * Math.cos(a) + h * (lean ?? 0), h, z + r * Math.sin(a));
      });
      let last = ring(profile[0][0], profile[0][1]);
      for (let j = 1; j < profile.length; j++) {
        const [y, r, m] = profile[j];
        const row = ring(y, r);
        for (let i = 0; i < sides; i++) {
          const k = (i + 1) % sides;
          m.quad(last[i], row[i], row[k], last[k]);
        }
        last = row;
      }
      if (lean === undefined) {
        const apex = at(x, profile[profile.length - 1][0] + .051, z);
        for (let i = 0; i < sides; i++) bronze.triangle(apex, last[(i + 1) % sides], last[i]);
      }
    }

    // A shared four-sided section seals the bend as the twig narrows.
    // The two open ends are embedded in the trunk and the crown.
    function branch(root: Vec3, elbow: Vec3, end: Vec3, c: number, s: number) {
      const ring = ([x, y, z]: Vec3, r: number): Vec3[] => [
        [x + r * s, y, z - r * c], [x, y - r * 1.36, z],
        [x - r * s, y, z + r * c], [x, y + r * 1.36, z],
      ];
      const start = ring(root, .104), bend = ring(elbow, .084), tip = ring(end, .045);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        bark.quad(start[i], bend[i], bend[j], start[j]);
        bark.quad(bend[i], tip[i], tip[j], bend[j]);
      }
    }

    grove.forEach(([x, z, h, span], i) => {
      const lean = (sample(x) - .5) * .107;
      const light = i % 5 === 1 || i % 5 === 3 ? lime : jade;
      const seed = x + z;
      post(x, z, [[-.35, .392, bark], [.39, .22, bark], [h * .44, .153, bark], [h * .82, .073, bark]], 7, lean);
      lobe(x + h * lean * .82, h * .82, z, span * .69, h * .18, seed, light);
      for (let j = 0; j < 6; j++) {
        const a = seed + j * 2.39996, c = Math.cos(a), s = Math.sin(a);
        const level = h * (.605 + .204 * sample(a));
        const reach = span * (.45 + .24 * sample(a + 31));
        const radius = span * (.386 + .177 * sample(a + 52));
        const dx = x + c * reach, dz = z + s * reach;
        const fork = h * (.382 + .023 * j);
        const elbow = at(x + fork * lean + c * reach * .59, fork + .45 * (level - fork), z + s * reach * .51);
        branch(at(x + fork * lean, fork, z), elbow, at(dx, level, dz), c, s);
        const wash = j % 4 === 0 ? (light === lime ? jade : lime) : light;
        const rise = Math.min(level - 3.16, radius * (.82 + sample(a + 3) * .5));
        lobe(dx, level, dz, radius, rise, a, wash);
        lobe(dx + .56 * c * radius, level + rise * (.7 * sample(a + 7) - .35),
          dz + .56 * s * radius, .558 * radius, .68 * rise, a + 19, wash, true);
      }
      // Root sprays sit inside the fork and leave a sight line above them.
      for (let j = 0; j < 3; j++) {
        const a = seed + turn * j / 3;
        lobe(x + .636 * Math.cos(a), .251, z + .636 * Math.sin(a),
          .503 + .21 * sample(a), .34 + .332 * sample(a + 47), a, j ? leaf : light, true);
      }
    });

    // Low mounds border the basin rather than carrying trees across the
    // paved opening. The southern edge steps back before the diagonal path.
    function border(x: number, z: number, count: number, step: number, drift: number) {
      for (let i = 0; i < count; i++) {
        const seed = x + i * 1.21;
        lobe(x + i * step, .239, z + i * drift + Math.sin(i * .73) * .39,
          .72 + .39 * sample(seed), .531 + .291 * sample(seed + 1), seed, i % 4 === 1 ? lime : jade);
      }
    }
    border(1006.63, 182.79, 13, 1.36, -.041);
    border(1016.54, 219.85, 17, 1.437, .024);

    lamps.forEach(([x, z]) => {
      post(x, z, [
        [-.35, .204, iron], [.194, .204, iron], [.258, .124, bronze], [3.303, .085, iron],
        [3.358, .264, bronze], [3.441, .272, honey], [4.094, .272, opal],
        [4.102, .354, honey], [4.179, .354, iron], [4.251, .122, bronze],
      ], 8);
      for (let j = 0; j < 4; j++) {
        const angle = turn * j / 4 + .198;
        const px = x + .269 * Math.cos(angle), pz = z + .269 * Math.sin(angle);
        iron.strut(at(px, 3.384, pz), at(px, 4.141, pz), .043);
      }
    });
    for (const m of batches) m.flush();
    return group();
  },
};
