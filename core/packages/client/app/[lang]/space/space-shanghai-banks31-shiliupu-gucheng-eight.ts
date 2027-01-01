import { box, shift } from './space-shanghai-bund-bfc-kit';
import { bedding } from './space-shanghai-garden';
import { landscape, ring, strip } from './space-shanghai-banks31-shiliupu-gucheng-planting';
import { serviceAxis, serviceKey, serviceWay } from './space-shanghai-banks31-shiliupu-gucheng-washroom';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import { street } from './space-shanghai-banks31-shiliupu-street-kit';

type Park = ReturnType<typeof landscape>;

function eight(k: Park) {
  const { f, dark, pier, warm } = k;
  const g = shift(f, -12.384, 18.653, -.083);
  const blue = k.add(k.finish('Park enamel', 0x29537a, .148, .509, .14));
  // An entry marker beside the retained walk. The continuous outside
  // fence seen in earlier photographs was removed in 2025.
  k.pavingBlock(g, dark, 0, 2.189, 0, .149, .165);
  box(g, dark, 0, 1.303, 0, 1.094, .867, .139);
  box(g, pier, 0, 1.303, .081, 1.048, .829, .06);
  handLetter(blue, g, '古', -.342, 1.552, .123, .182);
  k.sign(g, blue, '城公园', .126, 1.552, .123, .697, .162);
  for (const y of [1.053, 1.149, 1.245, 1.338]) {
    box(g, blue, -.017, y, .136, .756 + Math.sin(y * 35.53) * .121, .018, .037);
  }
  for (let i = 0; i < 20; i++) {
    const p = (j: number, r: number, d: number) =>
      g(r * Math.cos(j * Math.PI / 10), 2.018 + r * Math.sin(j * Math.PI / 10), d);
    blue.triangle(g(0, 2.018, .097), p(i, .262, .097), p(i + 1, .262, .097));
    dark.triangle(g(0, 2.018, -.094), p(i + 1, .276, -.094), p(i, .276, -.094));
    pier.quad(p(i, .28, .086), p(i, .28, -.095), p(i + 1, .28, -.095), p(i + 1, .28, .086));
    pier.quad(p(i, .255, .102), p(i, .28, .102), p(i + 1, .28, .102), p(i + 1, .255, .102));
  }
  k.sign(g, warm, '8', 0, 2.017, .118, .221, .338);
}

function vegetation(k: Park) {
  const lawn = k.add(bedding(k.finish('Gate lawn', 0x648348, .014, .91, .026)));
  k.island([[-11.977, 7.433], [-11.826, 21.428], [-.064, 22.674], [13.417, 22.122],
    [16.453, 12.639], [13.76, 5.397], [3.774, 4.916]], -.026, lawn);
  k.island([[6.804, -26.764], [17.666, -22.305], [16.397, 4.479], [8.324, 6.744],
    [5.488, 3.948], [5.876, -9.022]], -.033, lawn);
  k.island([[-5.086, -24.081], [-4.493, .069], [-8.128, 2.478], [-12.442, -.538],
    [-18.7, -25.371]], -.027, lawn);
  for (let j = 0; j < 15; j++) {
    const u = -3.327 - Math.sin(2.392 * j) * .84, d = .929 + Math.floor(j / 3) * .462;
    k.island(ring(u, d, .597 + .137 * Math.cos(4.25 * j), 7, .715), .652 + Math.sin(j * 3.431) * .244, k.hedge);
  }
  for (const [u, d, h, radius] of [[-3.961, 3.063, 11.337, 3.497], [-6.866, 8.789, 11.427, 4.814],
    [8.892, 1.842, 10.916, 3.684], [-10.426, 14.268, 10.872, 4.882], [7.746, 13.38, 10.323, 5.227],
    [1.906, 20.334, 9.621, 3.97], [11.425, 7.113, 11.692, 3.821], [-10.39, -4.191, 9.764, 3.955],
    [-13.155, -17.237, 10.79, 4.392], [11.717, -11.223, 12.638, 4.399]]) {
    k.treeAt(u, d, h, radius, h < 10 ? 8 : 2);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      k.treeAt(s * (9.727 + Math.sin(j * 6.907 + s) * 1.821), -.839 - j * 2.574,
        8.871 + 1.831 * Math.sin(j * 1.73), 1.754, 3);
    }
  }
}

export const gateEight = street(serviceKey, 'shiliupuGuchengEight', [serviceWay],
  [-1032.65, 2501.75], kit => {
    const k = landscape(kit);
    k.island([[-4.588, .067], [5.337, .067], [5.431, 4.139], [4.229, 5.37],
      [-2.189, 5.191], [-2.597, 2.582], [-4.394, 1.857]], -.007);
    k.island(strip([[-14.041, 2.617], [-7.72, 4.879], [-3.763, 5.277], [-.468, 3.816]], 2.575), .003);
    k.island(strip([[-15.382, 23.879], [-14.627, 14.811], [-14.033, 2.62], [-16.289, -2.91]], 2.261), -.009);
    eight(k);
    k.seat(-5.857, 7.315, Math.PI + .037);
    k.seat(3.061, 8.22, Math.PI - .172);
    vegetation(k);
  }, serviceAxis);
