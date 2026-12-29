import { block, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huishan east park, inland of the quay. The two planted pockets lie
// between the bend in footway 1370139922 and cycleway 656626151.
// https://www.openstreetmap.org/way/870436407
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439106
// Also checked columns 439106–439107, rows 214189–214190 for the clearings.
// MYP / East China Architectural Design: planted banks, disc lights and lawn edges (32, 25, 14).
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// Hongkou's blue and yellow-green front and under-canopy light scheme:
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Positions of individual trunks and fixtures, species, heights, tint and
// output are estimated. Retain both rows from huishanEast / huishanEsplanade
// and the existing tree seats and quay lamps from bankN07.
const trees: [x: number, z: number, height: number, spread: number][] = [
  [1059.7,182.1,11.7,3.8], [1064,189.3,10.4,3.5], [1059.1,196.6,12.4,3.8], [1062.7,205.6,9.4,3.8],
  [1104.3,199.1,11.8,4.1], [1110.8,184.7,11.4,3.7], [1116.3,199.4,10.4,3.6], [1122.1,201.1,9.2,3.2],
  [1148.1,204.2,10.8,3.6], [1154.7,195.75,11.9,3.8], [1155.1,205.7,9.4,3.8],
  [1069,218.8,7.3,3.5], [1075,220,9.1,3.8], [1081.9,222.7,9.8,4.1], [1089.4,219.8,8.2,3.68],
  [1096,221.6,8.3,4.1], [1104,220.5,9.4,3.9], [1112.8,219.8,7.9,3.6],
  [1122.55,226.4,7.9,2.9], [1130.75,222.8,8.3,3.2], [1137.5,225.4,8.1,3.3],
  [1143,219.5,8.9,3.5], [1149,221.9,10.1,4.1], [1155.5,219.3,8.1,3.6],
];
const lamps: Plan = [
  [1059.4,214.4], [1072.5,221.5], [1084.6,225.3], [1097.6,225.3],
  [1110.4,223.45], [1120.5,223.4], [1137.4,222.4], [1144.8,221.6],
];
const anchor: Point = [1110,205];
const at = (x: number, y: number, z: number): Vec3 => [x - anchor[0], y, z - anchor[1]];
const tau = 2 * Math.PI;
const noise = (t: number) => {
  const v = Math.sin(17.91 * t + 3.217) * 3478.136;
  return v - Math.floor(v);
};

// A green polygon is not a building lot. Use the same pavilion dependency
// as huishanEsplanade and keep the original park mesh at world y = -.75.
export const bankAB06: ShanghaiSite = {
  key: 'bankAB06', ways: [], requires: [1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan east park groves', anchor, lots, material);
    const bark = new Members(g, finish('forked trunks', 0x5c4939, .025, .91, .123));
    const shade = new Members(g, finish('shadow leaves', 0x224638, .015, .93, .118));
    const leaf = new Members(g, finish('outer foliage', 0x4d703d, .013, .94, .295));
    const jade = new Members(g, finish('blue green wash', 0x29594b, .012, .89, 1.53));
    const lime = new Members(g, finish('yellow green wash', 0x618041, .012, .92, .962));
    const steel = new Members(g, finish('dark lamp housings', 0x465256, .42, .46, .085));
    const stone = new Members(g, finish('pale stone edges', 0xababa0, .052, .76, .139));
    const warm = new Members(g, finish('opal diffusers', 0xffe7bc, .08, .33, 3.67));
    const amber = new Members(g, finish('lawn edge lamps', 0xffc77f, .095, .34, 2.16));

    // Crownlets share the real supporting forks. The upper facets stay
    // in shade while the lower and riverward faces catch the two washes.
    function crown(c: Vec3, radius: number, rise: number, seed: number, low = false) {
      const n = low ? 5 : 7;
      const [x,y,z] = c, start = seed * 1.733;
      const tip: Vec3 = [x + .11 * radius, y + rise, z - .081 * radius];
      const bottom: Vec3 = [x, y - rise, z];
      const ring = (high: boolean): Vec3[] => Array.from({ length: n }, (_, j) => {
        const a = start + j * tau / n + (high ? .194 : 0);
        const r = radius * (.732 + .354 * noise(seed + j + (high ? .341 : .594)));
        const dy = (high ? .452 : -.441) + .271 * (noise(seed - j) - .5);
        return [x + r * Math.cos(a), y + dy * rise, z + r * .912 * Math.sin(a)];
      });
      const lower = ring(false), upper = ring(true);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n, a = start + (j + .5) * tau / n;
        const facing = .827 * Math.sin(a) - .562 * Math.cos(a);
        const wash = noise(seed * .863) < .53 ? jade : lime;
        const upperFace = facing > .31 && noise(seed + j) < .54 ? wash : facing > .072 ? leaf : shade;
        const lowerFace = facing > .07 ? wash : facing > -.31 ? leaf : shade;
        (low || noise(seed + j * 1.81) < .31 ? leaf : shade).triangle(tip, upper[k], upper[j]);
        if (j % 2) {
          upperFace.triangle(lower[j], upper[j], upper[k]);
          lowerFace.triangle(lower[j], upper[k], lower[k]);
        } else {
          upperFace.triangle(upper[j], upper[k], lower[k]);
          lowerFace.triangle(lower[j], upper[j], lower[k]);
        }
        (facing < -.65 ? leaf : wash).triangle(bottom, lower[j], lower[k]);
      }
    }

    // Joined, tapered sections for stems and the thin, overhanging lamp
    // heads. Base courses extend through the grass into the ground slab.
    const ring = (c: Vec3, r: number, n: number): Vec3[] => Array.from({ length: n }, (_, j) => {
      const a = tau * j / n;
      return [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)];
    });
    function band(bottom: Vec3[], top: Vec3[], m: Members, litSide = false) {
      for (let j = 0; j < bottom.length; j++) {
        const k = (j + 1) % bottom.length;
        (litSide && (j === 2 || j === 3) ? amber : m).quad(bottom[j], top[j], top[k], bottom[k]);
      }
    }
    function cap(top: Vec3[], centre: Vec3, m: Members) {
      top.forEach((p, i) => m.triangle(centre, top[(i + 1) % top.length], p));
    }
    trees.forEach(([x,z,h,r], i) => {
      const fork = at(x + .19 * Math.sin(x), h * .365, z + .162 * Math.cos(z));
      const heart = at(x - .21 * Math.sin(z), .747 * h, z - .23 * Math.cos(x));
      const mid = ring(fork, .139, 6);
      band(ring(at(x,-.442,z), .226, 6), mid, bark);
      band(mid, ring(heart,.062,6), bark);
      crown(heart, r * .697, h * .246, i * 7.37);
      for (let j = 0; j < 4; j++) {
        const q = 9.08 * i + j * 2.623;
        const a = i * .61 + j * tau / 4 + noise(q) * .497;
        const b = a + .49, reach = r * (.443 + .204 * noise(q + 3));
        const centre = at(x + reach * Math.cos(a), h * (.677 + .069 * noise(q - 1)), z + reach * Math.sin(a));
        const end = at(x + r * .812 * Math.cos(b), h * (.639 + .079 * noise(q - 4)), z + r * .812 * Math.sin(b));
        const joint: Vec3 = [.5 * (centre[0] + fork[0]), .5 * (centre[1] + fork[1]), .5 * (centre[2] + fork[2])];
        bark.strut(fork, centre, .113, 5);
        bark.strut(joint, end, .075);
        crown(centre, .544 * r, .202 * h, q + .34);
        crown(end, .331 * r, .132 * h, q + .79);
      }
      // Aim from the river side of the trunk. Stay inside the planting,
      // particularly near the short path across the western fork.
      const spot = (y: number) => at(x - .396, y, z + .473);
      const bezel = ring(spot(.032), .171, 6);
      band(ring(spot(-.426), .162, 6), bezel, steel);
      cap(bezel, spot(.063), i % 3 === 1 ? lime : jade);
    });

    // Small, offset understory masses on either side of the open grass.
    for (const [x,z,dx,dz,n] of [
      [1076.4,219.37,1.36,.025,10], [1091.7,223.3,1.48,-.106,10],
      [1117.7,227.9,1.42,-.401,10], [1132.7,224.24,1.36,.611,8],
      [1147.6,219.46,1.33,.19,8],
    ]) {
      for (let j = 0; j < n; j++) {
        const s = x + j * 18.25, h = .48 + noise(s) * .442;
        const base = at(x + dx * j, .185 * h, z + dz * j + .142 * Math.sin(s));
        crown(base, .838 + noise(s + .78) * .364, h, s, true);
      }
    }

    for (const [x,z] of lamps) {
      const centre = (h: number) => at(x,h,z);
      let last = ring(centre(-.446), .203, 9);
      function section(h: number, r: number, m: Members, litSide = false) {
        const next = ring(centre(h), r, 9);
        band(last, next, m, litSide);
        last = next;
      }
      section(.098, .195, stone);
      section(.169, .102, steel);
      section(2.138, .084, stone);
      section(3.932, .062, steel, true);
      section(3.954, .131, steel);
      section(4.071, .554, warm);
      section(4.241, .559, warm);
      section(4.305, .571, steel);
      cap(last, centre(4.343), steel);
    }

    // The illuminated lips occupy the grass side of the 2 m path.
    // Stop each run well short of the junction at x = 1129.7.
    function verge(path: Plan) {
      const row = (setback: number, level: number): Vec3[] => path.map((_, j) => {
        const [x,z] = offsetPoint(path, j, -setback);
        return at(x, level, z);
      });
      const front = row(1.258,-.422), toe = row(1.258,.047);
      const lens = row(1.258,.146), lip = row(1.246,.219);
      const rear = row(1.582,.219), base = row(1.582,-.422);
      const span = (a: Vec3[], b: Vec3[], m: Members) => {
        for (let j = 1; j < a.length; j++) m.quad(a[j - 1], a[j], b[j], b[j - 1]);
      };
      span(front,toe,steel);
      span(toe,lens,amber);
      span(lens,lip,stone);
      span(lip,rear,stone);
      span(rear,base,steel);
      for (const j of [0, path.length - 1]) {
        const rim = [front[j], toe[j], lens[j], lip[j], rear[j]];
        if (j) rim.reverse();
        for (let i = 1; i < rim.length; i++) stone.triangle(base[j], rim[i - 1], rim[i]);
      }
    }
    verge([[1065.3,221.425],[1071.6,223.6],[1082.2,227.5],[1097.1,227.8],[1110.3,225.8],[1120.4,221.1]]);
    verge([[1140.1,221.187],[1144.1,223.6],[1152.4,228.6],[1155.8,229.589]]);
    for (const batch of [bark,shade,leaf,jade,lime,steel,stone,warm,amber]) batch.flush();
    return group();
  },
};
