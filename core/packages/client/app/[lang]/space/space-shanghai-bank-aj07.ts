import { block, front, localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// CCTN site plan and entrance photographs: the east shop wing has two
// interrupted rows of planting, a curved corner and a paved approach.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://www.openstreetmap.org/relation/14895239
// https://www.openstreetmap.org/way/55969366
// https://www.openstreetmap.org/way/1363028143
const centre: Point = [-3060, 8929];
const angle = (degrees: number) => degrees * Math.PI / 180;
const paving = -.16;
const road = localFace(0, 0, Math.atan2(-1, -.631));
const along = (s: number, d: number): Face => (u, y, v = 0) => road(u - s, y, d + v);
const ray = (a: number, r: number): Point => [r * Math.cos(a), r * Math.sin(a)];
const edge = (a: number): Point => ray(a, Math.min(
  89.7 / (Math.cos(a) - .631 * Math.sin(a)),
  Math.sin(a) + .3705 * Math.cos(a) > 0 ? 81.4 / (Math.sin(a) + .3705 * Math.cos(a)) : Infinity,
));

export const bankAJ07: ShanghaiSite = {
  key: 'bankAJ07', ways: [], requires: ['relation/14895239'],
  build(lots, material) {
    const { g, finish, group } = block('Junkang east garden', centre, lots, material);
    const stone = new Members(g, exteriorFinish(finish('Plaza granite', 0xb8b3a5, .045, .83, .064), 'court'));
    const edgeStone = new Members(g, finish('Sandblasted seat walls', 0xd5cdbd, .045, .72, .081));
    const grey = new Members(g, finish('Flamed inserts', 0x807e78, .051, .89, .055));
    const bronze = new Members(g, finish('Stems and posts', 0x473e34, .12, .77, .041));
    const timber = new Members(g, finish('Slatted seats', 0xad7550, .055, .72, .083));
    const shade = new Members(g, bedding(finish('Underplanting', 0x305736, .015, .92, .039)));
    const green = new Members(g, bedding(finish('New growth', 0x74933f, .015, .9, .052)));
    const leaves = new Members(g, plantMaterial(finish('Fine shoots', 0xaec786, .015, .88, .037)));
    const lamp = new Members(g, finish('Warm garden lights', 0xffdfae, .061, .28, 2.21));
    const slab = (m: Members, points: Plan, base: number, top: number) =>
      g.extrude({ points }, base, top - base, m.material);

    // Follow the setbacks of the two roads, rounding only the outer
    // street corner. The circular inner edge belongs to the common court.
    const shoulder: Point = [89.7 + .631 * 32, 32];
    const bend: Point = [(89.7 + .631 * 81.4) / (1 + .631 * .3705), 0];
    bend[1] = 81.4 - .3705 * bend[0];
    const returnEnd: Point = [104, 81.4 - .3705 * 104];
    const arc: Plan = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10, s = 1 - t;
      return [s * s * shoulder[0] + 2 * s * t * bend[0] + t * t * returnEnd[0],
        s * s * shoulder[1] + 2 * s * t * bend[1] + t * t * returnEnd[1]];
    });
    const court: Plan = [edge(angle(-48)), ...arc, edge(angle(36))];
    for (let i = 0; i <= 42; i++) court.push(ray(angle(36 - 2 * i), 34));
    slab(stone, court, -.433, paving);
    // The floor of each shop sits 41 cm over the public pavement. Both
    // of the approaches meet the original stone sill below the canopies.
    function steps(f: Face, u: number) {
      for (let j = 0; j < 3; j++) {
        const y = .245 - j * .135, d = j ? 1.386 + j * .413 : .824;
        box(edgeStone, f, u, (y - .204) / 2, d, 6.052 + .344 * j, y + .204, j ? .419 : 1.54);
        if (j) box(grey, f, u, y + .007, d + .115, 5.819, .018, .032);
      }
      for (const dir of [-1, 1]) {
        box(grey, f, u + 3.48 * dir, .118, 1.251, .257, .552, 2.385);
        box(lamp, f, u + 3.48 * dir, .166, 2.45, .166, .063, .023);
      }
    }
    const corner: Point = [75.75, 29.2], store: Point = [45.8, -13.2];
    steps(front(store, corner), -.27 * Math.hypot(29.95, 42.4));
    steps(front(corner, [53.52, 36.76]), 0);

    // Narrow bands in the stone mark the garden walk. Keep a continuous
    // cross-route opposite the two shop fronts, free of tree pits.
    for (const d of [63.8, 67.7]) {
      box(grey, road, -34, -.162, d, 99, .027, .293);
      box(edgeStone, road, -34, -.154, d - .212, 99, .022, .068);
    }
    for (const s of [14.72, 17.85, 51.45, 55.02]) {
      const start = s > 50 ? 50.13 : 54.64;
      box(grey, road, -s, -.152, (start + 74.7) / 2, .181, .015, 74.7 - start);
    }
    // Two heights of foliage surround the slender forked trunks. Small
    // projecting twigs use the Shanghai park cutout atlas.
    function tree(f: Face, x: number, seed: number) {
      const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const h = 6.74 + random() * 3.49, r = 1.82 + random() * .866, turn = random() * 6.28;
      const at = (t: number, y: number, d: number) => f(x + r * d * Math.cos(t), h * y, r * d * Math.sin(t));
      const fork = at(turn, .314, .112);
      bronze.strut(f(x, .039), fork, h * .032, 6);
      for (let i = 0; i < 5; i++) {
        const a = turn + i * 2.397, z = .59 + i * .074, reach = .586 - i * .111;
        const end = at(a, z, reach), heel = at(a, z - .186, reach * .68);
        bronze.strut(fork, end, .091, 4);
        const crown = at(a, z + .159, reach);
        const rim: Vec3[] = [], shoulder: Vec3[] = [];
        for (let j = 0; j < 5; j++) {
          const t = a + j * Math.PI * .4, d = r * (.442 + random() * .187);
          rim.push([end[0] + d * Math.cos(t), end[1] + r * (random() - .5) * .39, end[2] + d * Math.sin(t)]);
          shoulder.push([end[0] + d * .776 * Math.cos(t + .181), end[1] + h * (.068 + random() * .066),
            end[2] + d * .776 * Math.sin(t + .181)]);
        }
        for (let j = 0; j < 5; j++) {
          const p = rim[j], q = rim[(j + 1) % 5];
          shade.triangle(heel, p, q);
          const u = shoulder[j], v = shoulder[(j + 1) % 5];
          (i > 2 && j % 3 === 0 ? green : shade).quad(p, u, v, q);
          (i > 2 || random() < .184 ? green : shade).triangle(crown, v, u);
          const twig = (v: Vec3, k: number): Vec3 => [v[0] + (v[0] - end[0]) * k,
            v[1] + (k + .21) * r, v[2] + (v[2] - end[2]) * k];
          leaves.quad(twig(p, -.436), twig(p, .318), twig(q, .318), twig(q, -.436), .002, .995, .445, .005);
        }
      }
    }

    function planted(s: number, d: number, width: number, depth: number, count: number, seat = false) {
      const f = along(s, d);
      const island = (margin: number): Plan => {
        const w = width * .5 - margin, h = depth * .5 - margin, radius = Math.min(h * .84, 2.28);
        const ring: Plan = [];
        for (let i = 0; i < 4; i++) {
          const x = i < 2 ? w - radius : -w + radius;
          const z = i === 1 || i === 2 ? h - radius : radius - h;
          for (let j = 0; j <= 4; j++) {
            const t = (i - 1 + j / 4) * Math.PI / 2;
            ring.push(planPoint(f, x + radius * Math.cos(t), z + radius * Math.sin(t)));
          }
        }
        return ring;
      };
      slab(edgeStone, island(0), -.194, seat ? .235 : .016);
      slab(shade, island(.235), seat ? .227 : .01, seat ? .292 : .125);
      const accents = Math.floor(width / 1.36);
      for (let j = 0; j < accents; j++) {
        const x = (j - (accents - 1) / 2) * 1.212, z = .56 * Math.cos(j * 1.84);
        const top = f(x, (seat ? .601 : .438) + .121 * Math.sin(s + j * 2.41), z);
        const base = (k: number) => f(x + .962 * Math.cos(k * Math.PI / 3), seat ? .27 : .091,
          z + .792 * Math.sin(k * Math.PI / 3));
        for (let k = 0; k < 6; k++) (k > 3 || j % 3 === 1 ? shade : green).triangle(top, base(k + 1), base(k));
      }
      for (let i = 0; i < count; i++) tree(f, ((i + .5) / count - .5) * width, 17823 * s + 45782 * d + i * 13467);
      if (!seat) return;
      const dir = d > 66 ? -1 : 1;
      for (const u of [-1.565, 1.565]) box(bronze, f, u, .091, dir * depth / 2, .154, .472, .755);
      for (let k = 0; k < 4; k++) box(timber, f, 0, .334, dir * (depth / 2 - .147 + k * .137), 4.218, .087, .114);
      box(lamp, f, 0, .194, dir * (depth / 2 + .052), 3.194, .042, .063);
    }
    // Outer street row, inner garden row and southern return. Keep the
    // wider breaks aligned with the pedestrian routes on the site plan.
    planted(-7.2, 71.43, 18.6, 4.55, 3);
    planted(7.91, 71.43, 7.32, 4.57, 1, true);
    planted(29.13, 71.43, 18.45, 4.67, 3);
    planted(44.3, 71.43, 8.7, 4.57, 1, true);
    planted(66.4, 71.43, 18.72, 4.67, 3);
    planted(81.2, 71.43, 7.91, 4.67, 1);
    planted(-4.81, 59.42, 15.67, 5.426, 3, true);
    planted(7.72, 59.42, 6.4, 4.55, 1);
    planted(30.95, 59.42, 18.137, 5.318, 3, true);
    planted(45.35, 59.42, 6.382, 4.53, 1);
    planted(68.43, 59.42, 16.95, 5.426, 3, true);
    planted(81.64, 53.93, 8.28, 5.64, 1);
    planted(75.76, 34.96, 8.17, 4.83, 1);
    for (const s of [-13, 5, 23.47, 42.98, 61.31, 80.74]) {
      const f = along(s, 68.22);
      drum(bronze, f, 0, 0, -.175, 3.794, .086, .061, 6);
      box(bronze, f, 0, 3.813, -.392, .169, .109, .938);
      box(lamp, f, 0, 3.743, -.496, .138, .046, .646);
    }
    for (const m of [stone, edgeStone, grey, bronze, timber, shade, green, leaves, lamp]) m.flush();
    return group();
  },
};
