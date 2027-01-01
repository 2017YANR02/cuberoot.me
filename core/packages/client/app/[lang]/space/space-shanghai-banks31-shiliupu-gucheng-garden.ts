import { offsetPoint, planPoint, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { plantMaterial } from './space-shanghai-planting';
import { arcPlan } from './space-shanghai-banks31-shiliupu-gucheng-arc';
import { danfengAxis, danfengKey, danfengWay } from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { landscape, ring, strip } from './space-shanghai-banks31-shiliupu-gucheng-planting';
import { street } from './space-shanghai-banks31-shiliupu-street-kit';

type Park = ReturnType<typeof landscape>;

function roundPlaza(k: Park) {
  const [x, d] = [-79.286, -79.319];
  k.island(ring(x, d, 17.659, 52), .027);
  k.island(ring(x, d, 15.381, 52), .038, k.roof);
  k.island(ring(x, d, 14.956, 52), .049);
  k.island(ring(x, d, 2.834, 32), .057, k.roof);
  k.island(ring(x, d, 2.587, 32), .074, k.pier);
  const length = 11.232;
  for (let i = 0; i < 16; i++) {
    const g = shift(k.f, x, d, Math.PI * i / 8);
    box(g, k.roof, 8.941, .049, 0, length, .017, .032);
  }
  // Keep the south gap in the seating for the ramp and the diagonal
  // from the main park gate. The bamboo stands behind the low wall.
  for (const [a, b, r] of [[2.71, 2.71, 24], [3.03, 3.105, 24], [3.41, 3.41, 24],
    [3.785, 3.785, 24], [4.087, 4.112, 22]]) {
    const u = x + Math.cos(a) * 16.482, v = d + Math.sin(a) * 16.482;
    k.seat(u, v, a + Math.PI * .5);
    k.treeAt(x + Math.cos(b) * r, d + Math.sin(b) * r, 7.481, 1.821, 3);
  }
  k.lamp(-62.375, -89.83, 1.641, 12);
  k.lamp(-91.336, -65.752, 2.732, 5.492);
  k.island(strip([[-90.539, -68.843], arcPlan[0]], 3.646), .009, k.roof);
}

function groves(k: Park) {
  for (const side of [-1, 1]) {
    for (const start of [5, 31, 53]) {
      const p = Array.from({ length: 8 }, (_, j) =>
        offsetPoint(arcPlan, start + j * 2, side * (5.389 + .683 * Math.cos(j * .847 + start))));
      k.island(strip(p, 2.461), .514 + .063 * side, k.hedge);
    }
  }
  k.treeAt(...offsetPoint(arcPlan, 2, 5.378), 11.109, 4.171, 8);
  k.treeAt(...offsetPoint(arcPlan, 3, -5.751), 9.734, 3.527, 2);
  for (const i of [7, 14, 21, 28, 35, 42, 49, 56, 64]) {
    const s = Math.cos(i * .712), h = 10.869 + s * 1.634;
    const p = offsetPoint(arcPlan, i, 6.413 + s * .57);
    k.treeAt(...p, h, h * .368, i % 2 === 1 ? 8 : 2);
    if (i === 35 || i === 56) continue;
    const q = offsetPoint(arcPlan, i + 3, -6.713 + s * .291);
    k.treeAt(...q, 10.782 + s, 3.617 - .414 * s);
  }
  for (const [u, d, h, r, species] of [
    [-27.364, -31.713, 8.165, 3.626, 2], [-12.746, -43.753, 11.142, 4.412, 5],
    [32.632, -13.418, 15.171, 5.768, 8], [38.874, -5.465, 10.816, 3.754, 4],
    [36.91, 16.92, 12.034, 3.886, 2], [29.973, 23.086, 8.971, 3.757, 2],
    [19.651, 27.471, 11.116, 4.318, 8], [11.086, 25.468, 8.614, 2.914, 2],
    [10.648, 11.857, 8.915, 2.607, 2], [3.837, 9.152, 7.879, 2.337, 2],
    [5.553, -16.561, 9.612, 2.868, 2], [11.062, -37.476, 11.517, 4.471, 4],
    [26.376, -27.842, 13.316, 4.434, 8], [20.558, -58.419, 9.819, 3.484, 2],
  ]) k.treeAt(u, d, h, r, species);
}

function photinia(k: Park) {
  // The glossy new leaves nearest the bent path in the café photograph
  // are copper above the older dark green hedge. Keep the two growths
  // uneven in height so the viewer can see the pond between the tips.
  const shoots = k.add(plantMaterial(k.finish('Pond photinia', 0xb05049, .011, .785, .017)));
  const mature = k.add(k.leaves);
  const p = shift(k.f, 12.28, -17.114, -1.158);
  for (let i = 0; i < 45; i++) {
    const u = (i - 22) * .319 + .183 * Math.sin(i * 8.634);
    const v = .561 * Math.cos(1.638 * i), y = .841 + .098 * Math.sin(i * 2.256);
    const g = shift(p, u, v, i * 8.165);
    const m = i % 3 ? shoots : mature;
    for (let j = 0; j < 4; j++) {
      const h = shift(g, 0, 0, j * 1.526);
      const end = y + .132 * Math.sin(i * 5.814 + j);
      const a = h(-.234, .31), b = h(-.337, end - .075, .382);
      const c = h(.337, end, .517), d = h(.234, .31);
      m.quad(a, b, c, d, .002, .995, .445, .005);
    }
  }
  for (let j = 0; j < 28; j++) {
    const g = shift(k.f, 26.241 + 2.214 * Math.cos(j), -12.18 + 1.372 * Math.cos(j + .145), 2.412 * j);
    const h = 1.869 + .671 * Math.sin(j * 7.563);
    mature.quad(g(-.493, .046), g(-.594, h, .692), g(.594, h - .083, .741), g(.493, .049),
      .002, .995, .445, .005);
  }
}

function pond(k: Park) {
  // Dress the banks of 694630321. The water surface and the open
  // channel below the long café window remain part of the city.
  const edge: Point[] = [[9.248, -.584], [12.414, -9.827], [16.78, -22.56], [20.44, -21.69],
    [23.3, -15.33], [23.08, -12.32], [27.99, -9.82], [31.89, -1.22]];
  k.island(strip(edge, .287), .31, k.roof);
  k.slab(strip(edge, .346).map(([x, z]) => planPoint(k.f, x, z)), .274, .085, k.paving);
  // Only the tops of the scattered stones break the water. The far
  // bank is recessed beneath branches rather than edged with boulders.
  for (const [i, r] of [
    [23.437, -11.466, .422, .248], [23.048, -11.126, .353, .279],
    [22.63, -10.745, .291, .217], [21.095, -9.352, .483, .268],
    [17.784, -7.296, .326, .218], [15.732, -4.213, .426, .271],
    [16.18, -4.612, .263, .226], [13.784, -2.382, .444, .283],
    [25.883, -11.209, .837, .537], [26.594, -10.722, .492, .411],
  ].entries()) k.stone(r[0], r[1], r[2], r[3], i + 11);
  photinia(k);
  k.island(strip([[6.399, -4.416], [9.466, -10.811], [15.531, -24.672],
    [18.914, -31.731], [20.766, -35.63]], 1.714), .527, k.hedge);
  k.island(strip([[23.478, -22.727], [28.967, -15.426], [34.017, -4.272], [35.136, 3.323]], 2.284),
    .697, k.hedge);
  k.island(strip([[-3.37, 7.29], [-1.16, -.15], [5.28, -8.57], [11.59, -23.1],
    [17.95, -36.57], [18.54, -43.26], [16.32, -53.32], [7, -65.21]], 3.149), .039);
  k.island(strip([[-10.631, 3.482], [-3.37, 7.29], [3.23, 12.66], [13.13, 18.36],
    [23.27, 21.18], [32.24, 17.45], [41.01, 8.2], [52.54, 1.4]], 3.178), .027, k.roof);
  k.seat(34.157, 18.975, 2.481);
  k.seat(7.166, -21.328, -1.13);
  k.lamp(7.881, -20.047, -1.17, 5.171);
  k.lamp(22.314, 23.992, 2.936, 5.431);
  k.lamp(36.142, 10.236, -2.463, 5.43);
  // Leave the east gate threshold open. Two bollards and a stone
  // edging separate the path from the reclaimed sections of shoreline.
  for (const p of [[16.73, 18.974], [20.643, 20.082]] as Point[]) {
    k.pavingBlock(k.f, k.dark, p[0], .726, p[1], .216, .237);
    box(k.f, k.warm, p[0], .679, p[1], .224, .062, .247);
  }
}

export const guchengGarden = street(danfengKey, 'shiliupuGuchengGarden', [danfengWay],
  [-895.423, 2568.3], k => {
    const park = landscape(k);
    roundPlaza(park);
    groves(park);
    pond(park);
  }, danfengAxis);
