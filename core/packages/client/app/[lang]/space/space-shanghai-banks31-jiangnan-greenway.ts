import { coping, riversideLane } from './space-shanghai-banks31-dongjiadu-quay';
import { walkwayWidth } from './space-shanghai-banks31-dongjiadu-quay-plan';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { greenwayKey, greenwayPaths, rockBank, sportsAngle, sportsOrigin } from './space-shanghai-banks31-jiangnan-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// The two tongue-shaped slipways left in the quay are real bends in the
// river polygon. Carry the stone coping along their returns, not across
// their mouths. The last segment meets the Lujiabang landing.
const water: Plan = [rockBank, [-238.7, 5429.4], [-237.1, 5434.8], [-243.6, 5445.7],
  [-235.8, 5449.8], [-177.6, 5353.1], [-202.5, 5329.6], [-192.5, 5314.6], [-165.2, 5334.7],
  [-157.8, 5321.9], [-180.9, 5307], [-165.3, 5286.3], [-152, 5296.6], [-145.8, 5301.4],
  [-138.7, 5289.3], [-143.3, 5281.5], [-133.1, 5268.3], [-126.9, 5269], [-78.6, 5186.4],
  [-31.3, 5115], [2.8, 5073.1], [42.7, 5001.2]];

// Public photographs show a separate two-colour running / cycling lane
// behind the football field. Trim only the ends where the line enters
// Miaojiang Road and Waima Road, leaving the full asphalt surface visible.
// https://imagepphcloud.thepaper.cn/pph/image/230/129/264.jpg
function track(k: Landscape, roads: ShanghaiRoad[]) {
  const lane = roads.find(r => r.id === 1032497155)?.points.map(k.project);
  if (!lane) throw new Error('Missing surveyed sports park cycleway');
  const last = lane.length - 1, w = length(lane[last], lane[last - 1]);
  lane[0] = between(lane[0], lane[1], 5.611 / length(lane[0], lane[1]));
  lane[last] = between(lane[last], lane[last - 1], 6.842 / w);
  const charcoal = k.paint('Graphite rubber', 0x46464b, .049, .849, .132, 'tarmac');
  k.strip(charcoal, lane, 4.832, .033);
  k.strip(k.track, lane, 1.939, .044, 1.286);
  for (const d of [-2.351, .338, 2.315]) k.strip(k.paving, lane, .105, .055, d);
  for (const [a, b] of [[[97.91, -69], [115.71, -69]], [[115.73, -69.03], [139.91, -33.17]],
    [[115.69, -68.91], [141.28, -119.79]], [[141.27, -119.82], [139.91, -33.19]],
    [[139.89, -33.13], [140.09, 13.99]], [[140.13, 13.96], [117.91, 42.54]]] as [Point, Point][])
    k.strip(k.paving, [a, b], 2.277, .038);
}

function grove(k: Landscape) {
  const { lawn, fill, alley, shrubs, tree, bench, lamp } = k;
  // Leave the two large bridge footings between z -214 and -152 clear.
  fill(lawn, [[131.34, -215.7], [139.57, -214.72], [140.09, -151.12], [134.14, -151.09]], .015);
  alley([134.57, -208.46], [136.78, -153.68], 8, 5.121);
  fill(lawn, [[115.31, -137.86], [121.83, -133.25], [137.21, -120.06], [115.27, -71.69],
    [100.42, -71.68], [100.42, -106.27], [95.94, -113.36], [90.47, -120.14]], .023);
  fill(lawn, [[119.69, -69.18], [139.37, -109.92], [137.59, -40.88]], .014);
  fill(lawn, [[100.63, -65.91], [115.19, -65.63], [136.76, -32.86], [137.04, 12.59],
    [117.67, 38.53], [102.18, 40.54], [93.07, 44.02], [92.41, 10.11], [100.19, -15.91]], .019);
  alley([104.38, -96.47], [104.98, -75.63], 5, 7.98);
  alley([104.11, -60.76], [104.54, -16.84], 8, 8.71);
  alley([96.47, 5.54], [97.36, 37.11], 6, 8.298);
  shrubs([101.15, -58.51], [101.46, -19.81], 1.846);
  shrubs([94.17, 7.37], [94.83, 39.33], 1.977);
  alley([135.34, -88.66], [135.11, -52.62], 5, 7.124);
  alley([133.92, -29.31], [133.89, 13.46], 6, 6.712);
  shrubs([134.41, -85.41], [131.45, -72.11], 1.991);
  shrubs([126.75, -68.23], [131.68, -56.82], 1.489);
  shrubs([116.24, -87.52], [112.75, -96.04], 2.486);
  shrubs([120.61, -11.74], [123.69, -26.17], 2.081);
  shrubs([131.55, -30.62], [132.44, -21.37], 1.51);
  for (const p of [[113.37, -86.13], [117.28, -95.98], [109.17, -48.92],
    [116.41, -41.92], [122.47, -20.63], [126.91, -15.64], [112.31, -7.86],
    [119.84, 7.89], [115.13, 17.89], [106.71, 32.47]] as Plan) tree(p, 9.21);
  fill(lawn, [[132.71, -139.51], [139.67, -136.91], [139.23, -127.46], [137, -127.91],
    [132.14, -132.91]], .016);
  fill(lawn, [[143.47, -98.16], [146.38, -95.31], [147.88, -32.89], [151.87, 12.18],
    [143.71, 10.91]], .016);
  alley([145.43, -85.29], [145.62, -32.14], 9, 5.221);
  alley([146.13, -29.97], [147.37, 9.12], 6, 5.469);
  shrubs([144.35, -83.74], [144.56, -77.35], .969);
  shrubs([146.42, -70.71], [146.68, -62.77], 1.121);
  shrubs([144.36, -47.12], [144.51, -40.28], 1.237);
  shrubs([147.61, -27.12], [147.38, -20.29], 1.137);
  shrubs([145.67, -.93], [145.42, 6.11], 1.224);
  for (const z of [-88.31, -58.78, -24.94, -9.31]) {
    bench([143.02, z - 1.97], [143.02, z + 1.97]);
    lamp([143.57, z + 2.71], 4.246);
  }
  for (const z of [-90.91, -61.58, -12.23]) {
    k.box(k.steel, 143.011, .427, z, .513, .917, .879);
    k.box(k.steel, 143.011, 1.071, z, .593, .091, .959);
    for (const s of signs) {
      k.box(k.granite, 143.011, .942, z + .387 * s, .518, .242, .073);
      k.box(k.paving, 143.011, .773, z + .413 * s, .243, .061, .094);
    }
  }
  fill(lawn, [[145.04, -205.41], [149.11, -209.17], [149.81, -154.41], [145.69, -133.87]], .015);
  alley([147.09, -202.11], [147.93, -158.64], 6, 4.47);
}

function southernGardens(k: Landscape) {
  const { lawn, fill, paving, granite, lamp, bench, alley, shrubs, strip, tree } = k;
  fill(lawn, [[95.19, 49.18], [119.13, 46.8], [143.3, 22.23], [151.97, 22.48],
    [149.93, 56.31], [145.24, 69.67], [123.61, 69.83], [107.45, 67.25]], .017);
  alley([104.42, 53.19], [129.61, 54.46], 5, 7.273);
  alley([129.42, 48.22], [145.72, 24.7], 6, 8.42);
  alley([136.23, 56.16], [146.49, 36.47], 4, 6.661);
  shrubs([114.23, 64.26], [132.38, 62.67], 2.611);
  shrubs([129.17, 52.21], [142.57, 31.76], 1.869);
  shrubs([103.34, 50.49], [116.61, 50.03], 1.992);

  // The circular terrace is an open viewing platform. Keep its footway
  // arms open instead of filling the mapped ring with a block of shrubs.
  const centre: Point = [144.32, 94.787];
  const circle = (radius: number) => Array.from({ length: 18 }, (_, i): Point => {
    const a = i * Math.PI / 9;
    return [centre[0] + radius * Math.cos(a), centre[1] + radius * Math.sin(a)];
  });
  const ring = circle(4.445);
  fill(granite, ring, .035);
  fill(paving, circle(4.017), .048);
  strip(paving, [[130.12, 94.8], [142.64, 94.924]], 2.32, .042);
  strip(granite, [[130.4, 77.53], [141.42, 77.16], [142.19, 111.61], [130.94, 111.69]], .381, .067);
  fill(lawn, [[131.67, 77.99], [141.03, 77.48], [141.07, 88.48], [138.14, 92.72], [131.92, 92.65]], .031);
  fill(lawn, [[132.12, 97.23], [137.82, 97.22], [140.48, 101.16], [140.67, 110.71],
    [132.43, 110.12]], .028);
  shrubs([133.42, 81.53], [139.48, 81.65], 1.795);
  shrubs([133.58, 106.07], [138.26, 106.37], 1.947);
  fill(lawn, [[116.04, 76.14], [127.03, 77.24], [127.71, 80.87], [119.77, 81.98]], .019);
  fill(lawn, [[115.93, 87.11], [127.18, 86.55], [127.92, 109.12], [121.17, 123.26], [115.13, 134.12]], .021);
  alley([119.49, 88.76], [119.19, 117.53], 5, 7.235);
  shrubs([116.37, 91.44], [116.06, 120.61], 2.092);
  fill(lawn, [[115.26, 139.12], [120.11, 139.79], [121.73, 162.16], [132.63, 184.27],
    [142.56, 193.32], [145.27, 216.17], [114.14, 215.84], [109.27, 184.91], [109.76, 172.76],
    [115.05, 160.2]], .014);
  alley([116.79, 154.34], [125.92, 185.85], 6, 7.497);
  alley([116.32, 182.72], [119.27, 210.97], 5, 7.811);
  alley([133.31, 191.41], [134.28, 216.17], 4, 6.515);
  for (const x of [139.81, 142.37]) tree([x, 205.83 + 4.68 * (x - 140)], 6.26);
  fill(lawn, [[114.21, 223.49], [123.41, 220.89], [139.27, 232.16], [134.52, 261.62],
    [118.41, 260.87]], .012);
  alley([121.18, 224.94], [123.38, 259.29], 6, 7.462);
  alley([132.1, 234.38], [130.03, 254.46], 4, 7.817);
  shrubs([135.57, 234.83], [132.59, 256.14], 2.072);
  for (const z of [188.22, 206.46, 226.36, 247.52, 263.21]) {
    bench([160.76, z - 1.886], [160.94, z + 1.823]);
    lamp([159.43, z + 2.764], 4.16);
  }
}

function stairCanopy(k: Landscape) {
  // Crescent of white sheet metal over the stair just south of Nanpu.
  const { box, steel, paving, granite, light } = k;
  const roof = (i: number, edge: number, h = 0): Vec3 => {
    const t = i / 8 - 1;
    return [144.94 + .46 * t + edge * (.51 + 3.222 * (1 - t * t)), 3.961 - .284 * t * t + h, -221.49 + 9.11 * t];
  };
  for (let i = 0; i < 16; i++) {
    paving.quad(roof(i, 0), roof(i + 1, 0), roof(i + 1, 1), roof(i, 1));
    steel.quad(roof(i, 0, -.116), roof(i, 1, -.116), roof(i + 1, 1, -.116), roof(i + 1, 0, -.116));
    steel.strut(roof(i, 1, -.059), roof(i + 1, 1, -.059), .129);
    steel.strut(roof(i, 0, -.056), roof(i + 1, 0, -.056), .135);
    if (i % 3 === 1) light.strut(roof(i, .21, -.145), roof(i, .83, -.145), .067);
  }
  for (const s of signs) {
    const z = -221.49 + 3.544 * s;
    box(granite, 146.48, .199, z, .748, .591, .746);
    box(steel, 146.48, 2.21, z, .198, 3.39, .216);
    steel.strut([146.48, 2.213, z], roof(8 + s * 7, .46, -.077), .14);
  }
}

export const greenway: ShanghaiSite = {
  key: greenwayKey, ways: [], requires: [1287055056, 1287055057],
  build(lots, material, _font, roads) {
    const route = greenwayPaths(roads);
    if (!route) throw new Error('Check the walking path south of Nanpu');
    const plantingLimits: ShanghaiRoad[] = roads.map(r => r.id === 1032497155 ? { ...r, width: 4.832 } : r);
    plantingLimits.push({ kind: 'footway', bridge: false, points: route, width: walkwayWidth });
    const k = landscape('Nanpu Sports Park Promenade', sportsOrigin, sportsAngle, lots, material, plantingLimits);
    const path = route.map(k.project), shore = water.map(k.project);
    const { paving, granite, pad, strip } = k;
    pad(granite, [...shore, [96.44, -214.34], [91.13, -152.3], [66.23, -142.71], [80.76, -108.74],
      [92.151, -99.07], [91.51, -8.622], [82.451, -2.46], [82.457, 60.322],
      [100.83, 79.72], [100.64, 128.78], [79.64, 137.39], [97.64, 169.13],
      [111.51, 206.24], [114.72, 276.12], [146.95, 292.18]], -.057);
    coping(k, shore);
    for (const [a, b] of [[4, 6], [7, 11], [17, 22]]) strip(paving, shore.slice(a, b), 2.418, .055, 1.969);
    riversideLane(k, path);
    strip(paving, [path[8], [138.72, 15.72]], 3.819, .078);
    const ochre = k.paint('Ochre pavement', 0xd1a672, .027, .807, .17, 'tarmac');
    strip(ochre, path.slice(-2), 3.616, .123);
    track(k, roads);
    grove(k);
    southernGardens(k);
    stairCanopy(k);
    return k.build();
  },
};
