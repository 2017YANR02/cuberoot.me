import { block, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaolong Road runs between the office site and an open tract south of
// Youcheng Road. The first view is across the junction from the SK plaza.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214325/439046
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439045
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439046
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214327/439046
// https://m.thepaper.cn/newsDetail_forward_20726287
// OSM road centrelines 55969366, 72061895, 169120741. The commercial
// forecourt, fountain, walks and trees northeast of the junction belong
// to qiantanSk. Do not extend a second plantation over that corner.
const anchor: Point = [-2845, 9135];
const west: Point = [-2858.7, 9131.6], east: Point = [-2844.4, 9126.5];
const world: Face = (x, y, z = 0) => [x - anchor[0], y, z - anchor[1]];
const tau = 2 * Math.PI;

// Stationing starts at the centre of the intersection. Positive distance
// is always out towards the sidewalk. Box faces need a right-handed frame.
function verge(a: Point, b: Point, hand: 1 | -1) {
  const span = length(a, b), dx = (b[0] - a[0]) / span, dz = (b[1] - a[1]) / span;
  const at: Face = (t, y, d = 0) => world(a[0] + dx * t - hand * dz * d, y, a[1] + dz * t + hand * dx * d);
  const f: Face = (t, y, d = 0) => at(t * hand, y, d);
  const slab = (batch: Members, from: number, to: number, l: number, r: number, y: number, h: number) =>
    box(batch, f, hand * (from + to) / 2, y, (l + r) / 2, to - from, h, r - l);
  return { at, slab };
}
type Edge = ReturnType<typeof verge>;
const southWest = verge(west, [-2813.1, 9274.4], 1);
const southEast = verge(east, [-2800.5, 9265.3], -1);
const northWest = verge(west, [-2885.5, 9065.1], -1);
const field = verge(east, [-2778.1, 9102.1], 1);
const office = verge(west, [-2902.3, 9147.8], -1);

export const bankAI07: ShanghaiSite = {
  key: 'bankAI07',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Yaolong Road at Youcheng Road', anchor, lots, material);
    const m = {
      shade: new Members(g, bedding(finish('Evergreen understory', 0x234532, .012, .96, .016))),
      green: new Members(g, bedding(finish('Street tree canopies', 0x4c7639, .012, .91, .024))),
      lime: new Members(g, bedding(finish('New leaves', 0x849d4b, .011, .88, .028))),
      twig: new Members(g, plantMaterial(finish('Outer branches', 0xcada9f, .004, .92, .021))),
      bed: new Members(g, bedding(finish('Lawn and grass verge', 0x586b39, .016, .95, .022))),
      bark: new Members(g, finish('Weathered bark', 0x6c5b46, .028, .88, .018)),
      silver: new Members(g, exteriorFinish(finish('Granite kerbs', 0xaba89e, .046, .71, .073), 'terrace')),
      iron: new Members(g, finish('Dark posts', 0x393d3c, .38, .57, .036)),
      lamp: new Members(g, finish('Warm path lamps', 0xffdeaa, .117, .32, 2.014)),
    };
    let seed = 169120741;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const offset = () => rand() * 2 - 1;
    const roots = new Members(g, m.shade.material);

    // Keep one normal field per lobe so the overlapping crowns stay
    // rounded even with low triangle counts on the opposite river bank.
    type Bud = { at: Vec3; r: number; h: number; count: number };
    const buds = new Map<Members, Bud[]>([[m.shade, []], [m.green, []], [m.lime, []]]);
    function tuft(batch: Members, at: Vec3, r: number, h: number, n: number) {
      const [x, y, z] = at, phase = tau * rand();
      const root: Vec3 = [x - r * .14, y - h, z];
      const tip: Vec3 = [x + r * offset() * .27, y + h, z + r * offset() * .21];
      const ring = (i: number, high: boolean): Vec3 => {
        const a = phase + tau * (i + (high ? .37 : 0) + offset() * .09) / n;
        const radius = r * ((high ? .778 : .879) + offset() * .127);
        return [x + Math.cos(a) * radius, y + h * ((high ? .45 : -.32) + offset() * .179),
          z + Math.sin(a) * radius];
      };
      const lower = Array.from({ length: n }, (_, i) => ring(i, false));
      const upper = Array.from({ length: n }, (_, i) => ring(i, true));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        batch.triangle(root, lower[i], lower[j]);
        batch.quad(lower[i], upper[i], upper[j], lower[j]);
        batch.triangle(tip, upper[j], upper[i]);
      }
      buds.get(batch)!.push({ at, r, h, count: 12 * n });
    }

    function canopy(edge: Edge, t: number, d: number, h: number, radius: number) {
      const { at } = edge;
      const phase = tau * rand(), lean = offset() * .327;
      const fork = at(t + lean * .59, h * .338, d);
      m.bark.strut(at(t, -.31, d), fork, h * .037, 6);
      const green = rand() > .24 ? m.green : m.lime;
      for (let b = 0; b < 3; b++) {
        const a = phase + 2.098 * b, shift = radius * (b ? .54 : .11);
        const top = at(t + lean + Math.cos(a) * shift, h * (.726 - .072 * b + .033 * offset()),
          d + Math.sin(a) * shift);
        m.bark.strut(fork, top, h * (b ? .015 : .026));
        tuft(!b ? green : b === 1 ? m.shade : m.green, top,
          radius * (b ? .653 + .068 * offset() : .887), h * (b ? .221 : .286), b ? 6 : 7);
      }
      // Loose sprays use the project branch atlas at the canopy edge.
      for (let j = 0; j < 13; j++) {
        const a = phase + 2.401 * j, u = Math.cos(a), v = Math.sin(a), f = rand();
        const reach = (.798 - .318 * f) * radius, width = radius * (.247 + .12 * rand());
        const tip = (l: number, k: number) => at(t + lean + u * (reach + .28 * radius * k) - v * width * l,
          h * (.553 + f * .254 + k * .154), d + v * (reach + .28 * radius * k) + u * width * l);
        m.twig.quad(tip(-1, -1), tip(-1, 1), tip(1, 1), tip(1, -1), .002, .995, .445, .005);
      }
    }

    function lamp({ at, slab }: Edge, t: number, d: number, tall: boolean) {
      const h = tall ? 4.68 : .824;
      slab(m.iron, t - .159, t + .159, d - .159, d + .159, .154, .414);
      slab(m.iron, t - .087, t + .087, d - .087, d + .087, h / 2, h);
      if (tall) {
        const tip = at(t, h + .202, d - 1.142);
        m.iron.strut(at(t, h - .377, d), tip, .092);
        slab(m.iron, t - .193, t + .193, d - 1.927, d - .861, h + .191, .13);
        slab(m.lamp, t - .145, t + .145, d - 1.84, d - .941, h + .102, .082);
      } else {
        slab(m.lamp, t - .131, t + .131, d - .131, d + .131, h + .082, .164);
        slab(m.iron, t - .16, t + .16, d - .16, d + .16, h + .204, .082);
      }
    }

    // Set the inner edge back from the 14 m one-way carriageways. Trees
    // occupy the verge between the kerb and a continuous clear walking band.
    function avenue(edge: Edge, start: number, stop: number, count: number, side: number) {
      const { slab, at } = edge, pitch = (stop - start) / count;
      slab(m.bed, start, stop, 8.79, 14.167, -.025, .358);
      slab(m.silver, start - .267, stop + .141, 8.581, 8.831, -.012, .446);
      slab(m.silver, start, stop, 14.171, 16.977, -.094, .348);
      slab(m.silver, start, stop, 14.057, 14.207, -.027, .384);
      for (const cap of [start, stop]) {
        slab(m.silver, cap - .092, cap + .092, 8.83, 14.067, -.034, .467);
      }
      for (let i = 0; i < count; i++) {
        const t = start + (i + .5) * pitch;
        const size = .924 + .176 * rand();
        const u = t + .519 * offset(), v = 11.45 + .224 * offset();
        canopy(edge, u, v, (side === 0 ? 7.03 : 8.48) * size, (side === 0 ? 2.19 : 2.785) * size);
        const pad = Array.from({ length: 6 }, (_, n) => {
          const a = n * tau / 6 + i * 2.31;
          return at(u + size * 2.431 * Math.cos(a), .164, v + size * 1.756 * Math.sin(a));
        });
        if (edge !== southWest) pad.reverse();
        for (let n = 2; n < 6; n++) roots.triangle(pad[0], pad[n], pad[n - 1]);
        for (const j of [-1, 1]) {
          const h = .34 + .293 * rand();
          const pos = at(t + pitch * j * .241, .128 + h * .694, (j > 0 ? 12.57 : 10.236) + .288 * offset());
          tuft(rand() < .67 ? m.shade : m.green, pos, 1.314 + .366 * rand(), h, 5);
        }
        if (i % 4 === 0) lamp(edge, t - .364 * pitch, 9.983, true);
        if (i % 3 === 1) lamp(edge, t + .416 * pitch, 13.728, false);
      }
    }
    avenue(northWest, 12.4, 64.9, 8, 0);
    avenue(southWest, 13.12, 86.25, 11, 1);
    avenue(southEast, 14.7, 98.74, 13, 2);

    // The shaded corner opposite the office has a parallel low planting
    // bed on Youcheng Road. The two arms end before the zebra crossings.
    function corner(edge: Edge, start: number, stop: number, count: number) {
      const { slab, at } = edge;
      slab(m.silver, start, stop, 4.691, 7.377, -.08, .331);
      slab(m.bed, start, stop, 7.424, 11.473, -.055, .349);
      slab(m.silver, start, stop, 7.357, 7.523, -.072, .476);
      for (let i = 0; i < count; i++) {
        const t = start + (stop - start) * (i + .5) / count;
        canopy(edge, t + .27 * offset(), 9.43, 5.52 + 1.65 * rand(), 1.89 + .632 * rand());
        tuft(i % 2 ? m.lime : m.shade, at(t - 1.251, .51, 8.617), 1.11, .557, 5);
        if (!(i % 3)) lamp(edge, t + 1.97, 7.91, false);
      }
    }
    corner(field, 20.67, 57.63, 5);
    corner(office, 20.66, 37.344, 3);

    // Round each return inside its own quadrant, leaving the crossing
    // clear. The two edges curve at different radii into the side street.
    function turn(avenueEdge: Edge, streetEdge: Edge, start: number, finishAt: number, control: number) {
      const arc = (outer: boolean) => {
        const d = outer ? 16.977 : 14.171;
        const a = avenueEdge.at(start, 0, d);
        const b = avenueEdge.at(control + (outer ? 2.69 : 0), 0, d);
        const c = streetEdge.at(finishAt, 0, outer ? 7.377 : 4.691);
        return Array.from({ length: 7 }, (_, i): Point => {
          const t = i / 6, s = 1 - t;
          const position = (j: number) => s * s * a[j] + 2 * s * t * b[j] + t * t * c[j];
          return [position(0), position(2)];
        });
      };
      g.extrude({ points: [...arc(false), ...arc(true).reverse()] }, -.196, .281, m.silver.material);
    }
    turn(southWest, office, 13.12, 20.66, 5.46);
    turn(southEast, field, 14.7, 20.67, 3.99);

    // Narrow boundary along the fallow lot. No fabricated buildings,
    // paths or trees in its interior. Access remains open at the north end.
    const fence = southEast.at;
    for (let i = 0; i <= 21; i++) {
      const t = 25.16 + i * 3.365;
      m.iron.strut(fence(t, -.22, 17.594), fence(t, 1.378, 17.594), .082);
      if (i % 3 === 1) {
        tuft(m.shade, fence(t + .367, .667, 18.73), 1.299, .869, 6);
        tuft(m.lime, fence(t + 1.572, .432, 18.626), 1.017, .554, 5);
      }
    }
    for (const y of [.264, .988, 1.324]) {
      m.iron.strut(fence(25.16, y, 17.594), fence(95.825, y, 17.594), .08);
    }
    for (const batch of Object.values(m)) {
      const list = buds.get(batch);
      if (!list) { batch.flush(); continue; }
      batch.flush(geo => {
        const { position, normal } = geo.attributes;
        let i = 0;
        for (const { at: [x, y, z], r, h, count } of list) {
          for (let j = 0; j < count; j++, i++) {
            const dx = (position.getX(i) - x) / r + .19 * normal.getX(i);
            const dy = (position.getY(i) - y) / h + .19 * normal.getY(i);
            const dz = (position.getZ(i) - z) / r + .19 * normal.getZ(i);
            const inv = 1 / Math.hypot(dx, dy, dz);
            normal.setXYZ(i, dx * inv, dy * inv, dz * inv);
          }
        }
      });
    }
    roots.flush();
    return group();
  },
};
