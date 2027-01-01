import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import { topiary } from './space-shanghai-banks31-shiliupu-dongye-gate';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { axis, schoolKey, schoolPin, schoolWay } from './space-shanghai-banks31-shiliupu-zixia-kit';
import { slide } from './space-shanghai-banks31-shiliupu-zixia-slide';

function shrubs(k: Street, g: Face, red: Members) {
  const ring = (r: number) => Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16, b = 1 + .041 * Math.cos(5 * a);
    return planPoint(g, (6.572 + r) * Math.cos(a) * b, (2.757 + r) * Math.sin(a) * b);
  });
  k.foundation(ring(.16), .395, k.roof);
  k.slab(ring(0), .327, .109, k.hedge);
  for (let i = 0; i < 21; i++) {
    const a = i * 2.399, x = 5.657 * Math.cos(a), d = 1.848 * Math.sin(a);
    const h = .584 + .126 * Math.cos(i * 1.572);
    topiary(g, k.hedge, x, .482, d, h);
    if (i % 4 === 3) {
      topiary(g, k.hedge, x * .607, 1.214, d * .247, 1.238);
      continue;
    }
    for (let j = 0; j < 5; j++) {
      const f = shift(g, 1.068 * x, 1.191 * d, j * 2.391);
      const y = .684 + j * .047 + .118 * Math.sin(a + j * 1.204);
      k.hedge.strut(f(0, .434), f(.163, y, .196), .033);
      red.strut(f(.142, y - .012, .181), f(.165, y + .067, .216), .117, 6);
    }
  }
}

function hedge(k: Street, ring: Plan) {
  k.island(ring, .381, k.roof);
  const [u, d] = ring.reduce(([a, b], [x, z]) => [a + x / ring.length, b + z / ring.length], [0, 0]);
  k.island(ring.map(([x, z]) => [x + .055 * (u - x), z + .081 * (d - z)]), .489, k.hedge);
}

function field(k: Street, mat: Members) {
  const { f, roof } = k;
  k.island([[-9.955, 14.219], [-2.141, 4.379], [3.086, 3.727], [7.631, 4.537],
    [6.087, 15.525], [12.827, 16.861], [13.146, 18.048], [1.139, 19.639],
    [-1.427, 19.71], [-8.746, 16.398]], .241, mat);
  k.island([[-3.164, 6.605], [-.958, 3.663], [2.634, 3.448], [6.438, 4.639],
    [5.913, 7.389], [-.713, 8.717], [-3.182, 8.272]], .296, k.hedge);
  for (let i = 0; i < 19; i++) {
    const d = .716 + i * .803;
    box(f, roof, 23.988, .151, d, 12.901, .021, .029);
  }
  for (let i = 0; i < 11; i++)
    box(f, roof, 18.114 + i * 1.174, .151, 7.928, .028, .021, 14.743);
}

export const zixiaGarden = street(schoolKey, 'shiliupuZixiaGarden', [schoolWay], schoolPin, k => {
  const { f } = k;
  const wood = k.add(k.finish('Oiled cedar', 0xb27d47, .034, .68, .076));
  const orange = k.add(k.finish('Marigold', 0xf5ab24, .081, .571, .182));
  const red = k.add(k.finish('Vermilion', 0xda4e29, .107, .548, .174));
  const mat = k.add(k.finish('Green EPDM', 0x48986e, .026, .836, .067));

  k.island([[-23.8, -6.75], [-14.15, -19.87], [-3.92, -18.751], [35.67, -16.808],
    [37.72, 11.91], [34.58, 15.83], [-1.15, 20.89], [-14, 15.17], [-24.95, 8.22], [-25.01, 2.11]]);
  field(k, mat);
  slide(k, wood, red, orange);
  shrubs(k, shift(f, 12.511, 10.213, -.194), red);
  k.groveTree(9.742, 10.574, 5.956, .622, 1.766);
  k.groveTree(14.213, 9.937, 4.974, 1.799, 1.739);
  hedge(k, [[-13.817, -19.124], [-8.177, -18.636], [-19.681, -4.111], [-22.913, -6.439]]);
  k.groveTree(-16.121, -11.549, 5.881, 1.128);
  hedge(k, [[-9.471, -18.384], [24.647, -16.191], [24.479, -14.246], [-9.623, -15.981]]);
  for (const x of [-3.932, 6.199, 14.318, 21.389])
    k.groveTree(x, -16.575 + .049 * x, 4.577, .497 * x, 1.221);
  hedge(k, [[-8.382, 16.992], [-1.691, 19.957], [14.245, 17.678], [16.048, 18.398], [-1.184, 20.711]]);
  for (const [x, d] of [[-5.118, 18.284], [1.847, 19.583], [10.418, 18.473]]) {
    k.pavingBlock(f, k.hedge, x, .534, d, .658, .556);
    k.groveTree(x, d, 4.661, x * .104, .931);
  }
}, axis);
