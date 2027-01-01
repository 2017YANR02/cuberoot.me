import { length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { ground } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { stackFrame, stackPlinth } from './space-shanghai-banks31-jiangnan-power-base';

// Take dimensions from the same host edges as powerArtKit. An extra
// apron must meet the existing compound, including its rear return,
// without covering the south gallery doors or the three walk bridges.
function connectAprons(k: Landscape) {
  const { slope, plan, fill, strip, paving, granite, steel } = k;
  const hall = plan(298132744), court = plan(835404105);
  const width = length(hall[0], hall[5]) / 2 + 9.498, depth = length(hall[0], hall[1]) / 2;
  const back = -depth - 8.641, front = depth + 28.554;
  const [a, b, c, d] = court;
  const west = b[0] + (a[0] - b[0]) * (back + depth + .002) / (a[1] + depth + .002);
  const east = c[0] + (d[0] - c[0]) * (back + depth + .002) / (d[1] + depth + .002);
  slope(granite, [[west, back], a, d, [east, back]], ground + .001, 1.781);
  const path: Plan = [[east, back], [width, back], [width, depth], [74.2, front],
    [-74.2, front], [-width, depth], [-width, back], [west, back]];
  slope(paving, path, ground - .026, 2.711);
  // A continuous slot drain below the chamfer and a darker stone border.
  // The outer band follows the same offset, including its four corners.
  strip(steel, path, .188, -.007, 2.884);
  strip(granite, path, .618, -.018, 3.302);
  // Close the two differences in apron height where the ramps meet.
  for (const [x, s] of [[east, 1], [west, -1]]) {
    fill(granite, [[x, back], [x + s * 2.439, back], [x + s * 2.439, back - 2.701],
      [x, back - 2.701]], -.032);
    const u = s * 1.781;
    const seam = (t: number, h: number): [number, number, number] => [x + u * t, h, back - 2.711 * t];
    if (s > 0) granite.triangle(seam(0, .21), [x + u, -.039, back], seam(1, -.038));
    else granite.triangle(seam(0, .21), seam(1, -.038), [x + u, -.039, back]);
  }
  // The existing forecourt is slightly raised. The surrounding paving
  // is below road grade, so the OSM roads remain visually continuous.
  k.pad(paving, [[-91.9, -75], [84.45, -77.29], [86.01, 8.3], [73.1, 106.04], [65.8, 129.84],
    [-85.21, 105.54]], -.052);
  fill(granite, [[-90.38, -74.37], [81.65, -76.41], [80.68, -46.47], [-87.47, -44.9]], -.043);
}

function streetTrees(k: Landscape) {
  const { fill, strip, tree, alley, shrubs, bench, box, lamp, steel, granite, paving, lawn, light } = k;
  // Retain the open plaza between the museum and Dingbo. Two diagonal
  // return strips and a narrow line of trees mark the far side of it.
  fill(granite, [[-85.3, 71.11], [77.17, 71.11], [72.46, 104.39], [-79.77, 81.31]], -.036);
  strip(paving, [[-84.9, 87.41], [68.15, 112.68]], 3.34, -.019);
  strip(steel, [[-85.16, 85.22], [68.04, 110.39]], .197, .014);
  fill(lawn, [[-76.38, 91.64], [-57.58, 94.5], [-59.58, 99.8], [-67.69, 100.27], [-76.34, 98.26]], .035);
  fill(lawn, [[-44.27, 96.52], [9.25, 105.75], [7.52, 113.69], [-44.3, 105.7]], .052);
  alley([-74.64, 94.01], [-59.36, 96.83], 3, 6.8);
  alley([-42.46, 100.48], [7.52, 110.34], 7, 7.103);
  shrubs([-40.12, 102.77], [6.23, 110.69], 1.843);
  for (let i = 0; i < 7; i++) {
    const x = -48.36 + i * 11.671;
    bench([x, 93.28 + i * 1.783], [x + 3.97, 93.947 + i * 1.783]);
  }
  fill(lawn, [[34.45, 109.93], [64.49, 114.64], [60.37, 125.83], [33.46, 122.18]], .017);
  alley([34.63, 115.79], [63.83, 120.13], 4, 7.79);
  strip(paving, [[-77.86, 80.91], [-47.31, 68.92]], 3.421, .004);
  strip(paving, [[72.3, 91.88], [43.41, 72.91]], 4.355, .006);
  for (const x of [-67, -49.77, -31.97, -14.57, 18.76, 36.01, 54.2, 69.62]) {
    box(granite, x, .282, 68.94, .607, .668, .556);
    box(light, x, .518, 68.94, .644, .086, .614);
  }
  // The tree belt on the Miaojiang Road elevation is segmented at the
  // crossings. Keep a clear view of the stacked exhibition openings.
  fill(lawn, [[79.1, -37.34], [84.71, -36.96], [85.13, 9.19], [80.41, 33.99], [78.73, 32.91]], .025);
  alley([81.85, -36.76], [82.44, 8.53], 6, 7.6);
  alley([82.24, 13.16], [79.83, 29.79], 3, 6.41);
  shrubs([81.14, -36.03], [82.31, 4.07], 1.69);
  for (const z of [-40.51, -15.41, 8.41, 36.1, 56.1, 83.81])
    lamp([z < 31 ? 79.31 : 76.32 - (z - 32) * .117, z], 5.93);
  // Fill the service alley against the old pavilion. The open passage
  // down its axis is kept clear of the two planted kerbs.
  fill(lawn, [[-91.42, -43.17], [-86.38, -43.15], [-86.31, 56.29], [-90.77, 56.28]], .044);
  alley([-87.71, -41.41], [-87.71, 54.61], 13, 7.17);
  strip(granite, [[-80.23, -66.83], [-80.18, 65.87]], 6.114, -.027);
  for (let z = -57; z < 53; z += 21.7) lamp([-84.48, z], 5.334);
  // Short tree runs on Huayuangang Road. The driveway on the east end
  // is the principal near-ground line of sight to the insertion.
  fill(lawn, [[-74.68, -74.57], [-59.56, -74.65], [-59.59, -49.68], [-75.08, -49.59]], .04);
  alley([-69.5, -74.41], [-69.6, -50.75], 4, 8.09);
  alley([-62.27, -74.24], [-62.29, -51.63], 4, 6.931);
  fill(lawn, [[-47.43, -75.19], [-10.62, -75.76], [-10.65, -73.56], [-47.49, -72.86]], .026);
  alley([-47.41, -74.11], [-10.63, -74.52], 5, 6.7);
  strip(lawn, [[16.9, -75.11], [43.28, -75.5]], 2.269, .033);
  alley([16.72, -75.25], [43.2, -75.46], 4, 5.9);
  tree([82.16, -68.21], 6.58);
  tree([82.65, -54.15], 7.39);
  for (const x of [-53.3, -12.13, 12.29, 45.98]) lamp([x, -74.976], 5.93);
  // Hand-set drives and edge marker stones between the plinth and road.
  for (const z of [-47.44, -51.46, -55.485, -59.51]) {
    strip(paving, [[51.3, z], [60.3, z]], .154, -.008);
    box(granite, 60.89, .051, z - 2.012, .251, .188, 1.524);
  }
  for (const z of [-51.46, -59.51, -67.56]) {
    box(steel, 63.71, .362, z, .268, .847, .262);
    box(light, 63.71, .682, z, .311, .093, .302);
  }
}

export const powerCourt: ShanghaiSite = {
  key: 'bansongPowerCourt', ways: [], requires: [298132743, 298132744, 835404105],
  build(lots, material, _font, roads) {
    const angle = Math.atan2(5607.4 - 5540.9, -421.8 + 532.8);
    const k = landscape('Bansongyuan Power Station Court', [-495.15, 5603.95], angle, lots, material, roads);
    const points = k.plan(298132743);
    const centre = points.reduce<Point>((p, v) => [p[0] + v[0] / points.length, p[1] + v[1] / points.length], [0, 0]);
    const concrete = k.paint('Exposed concrete', 0xb9b4aa, .055, .802, .123, 'dash');
    const alloy = k.paint('Galvanised steel', 0x969894, .416, .476, .098);
    stackFrame(k, centre, alloy);
    stackPlinth(k, centre, concrete, alloy);
    connectAprons(k);
    streetTrees(k);
    return k.build();
  },
};
