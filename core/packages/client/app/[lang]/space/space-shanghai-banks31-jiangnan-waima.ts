import { coping, riversideLane } from './space-shanghai-banks31-dongjiadu-quay';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { ferryAxis, waimaKey, waimaPaths } from './space-shanghai-banks31-jiangnan-plan';

// Ways 1117841026, 1117838847 and 1117841027 are already sloping
// pedestrian bridges. Use the same 4.5% fall to the nearest ground
// connection as shanghaiRoadElevations. The original walking line,
// underpass and any existing concrete girders remain in the city.
function deckTrim(k: Landscape, deck: Plan, landing: number) {
  const { g, steel, paving, granite, light, box } = k;
  const metres = [0];
  for (let i = 1; i < deck.length; i++) metres.push(metres[i - 1] + length(deck[i - 1], deck[i]));
  const y = metres.map(s => .01 + .045 * Math.min(s, Math.abs(s - metres[landing]), metres[metres.length - 1] - s));
  const widths = deck.map((_, i) => i >= 5 && i <= 7 ? 1.096 : 2.541);
  const side = (n: number) => {
    const edges = k.parallel(deck, n);
    return edges.map(([x, z], i): Vec3 => [deck[i][0] + (x - deck[i][0]) * widths[i], y[i] + .032,
      deck[i][1] + (z - deck[i][1]) * widths[i]]);
  };
  const left = side(1), right = side(-1);
  // At the two ferry gates the original pedestrian link is very low.
  // Keep every extra surface above its soffit.
  spanDeck(g, paving.material, left, right, .027);

  function rail(line: Vec3[], first: number, last: number) {
    for (let i = first + 1; i <= last; i++) {
      const a = line[i - 1], b = line[i];
      const point = (t: number, h: number): Vec3 => [
        a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t,
      ];
      const span = length(deck[i - 1], deck[i]), n = Math.ceil(span / 3.294);
      if (i !== 7) steel.strut(point(0, -.059), point(1, -.059), .157, 4, .196);
      for (const h of [.453, 1.16]) steel.strut(point(0, h), point(1, h), h > 1 ? .098 : .052);
      for (let j = 0; j < n; j++) {
        steel.strut(point(j / n, 0), point(j / n, 1.173), .085);
        if (span > 10 && j % 4 === 1) {
          const [x, h, z] = point(j / n, .96);
          box(light, x, h, z, .118, .236, .119);
        }
      }
    }
  }
  rail(right, 0, deck.length - 1);
  // Let the side stair from Waima Road meet the inner edge of the walk.
  rail(left, 0, landing - 1);
  rail(left, landing + 1, deck.length - 1);

  for (let i = 1; i < deck.length; i++) {
    const step = Math.ceil(length(deck[i - 1], deck[i]) / 9.27);
    for (let j = 0; j < step; j++) {
      const t = (j + .5) / step;
      const h = y[i - 1] + t * (y[i] - y[i - 1]);
      if (h < .323) continue;
      const p = between(deck[i - 1], deck[i], t);
      if (!k.clear(p, 1.287) || (p[0] > -3 && p[0] < 15)) continue;
      k.foundation(granite, p[0], h - .029, p[1], .628, .684);
      box(granite, p[0], h - .211, p[1], .788, .273, 1.641);
    }
  }
}

function verge(k: Landscape) {
  const { fill, lawn, alley, shrubs, bench, lamp, strip, paving } = k;
  fill(lawn, [[-123.41, -14.15], [-108.97, -11.73], [-56.59, -9.96], [-44.93, -10.92],
    [-31.52, -16.92], [-19.22, -23.36], [-16.79, -21.16], [-19.62, -11.97], [-28.57, -9.44],
    [-43.24, -2.74], [-59.36, .64], [-77.76, -3.53], [-88.39, -3.68], [-103.44, .17],
    [-117.44, 3.14], [-124.72, -1.76]], .027);
  alley([-118.99, -5.77], [-93.92, -6.91], 5, 6.79);
  alley([-74.53, -6.69], [-52.62, -6.89], 4, 5.748);
  shrubs([-107.47, -8.13], [-57.46, -7.72], 1.697);
  alley([-45.54, -7.21], [-27.81, -15.34], 4, 6.617);
  shrubs([-47.18, -8.23], [-25.72, -18.73], 1.628);
  fill(lawn, [[54.96, -9.82], [64.23, -7.979], [104.21, -5.578], [149.83, -8.94],
    [179.9, -11.41], [179.9, -4.63], [163.31, 1.343], [148.37, 2.21],
    [132.81, -2.096], [121.91, -3.279], [112.33, -2.22], [100.77, .843],
    [88.81, 3.885], [77.32, 3.143], [67.45, .131], [59.32, -4.022]], .03);
  alley([63.24, -4.19], [99.63, -2.01], 6, 6.465);
  shrubs([68.59, -4.812], [96.48, -2.63], 1.532);
  alley([141.54, -4.24], [174.92, -6.62], 5, 6.091);
  shrubs([145.45, -5.56], [177.16, -7.21], 1.678);
  for (const u of [69.92, 79.69, 146.39, 159.13]) {
    bench([u, -.39], [u + 3.368, -.397]);
    lamp([u - .861, -.34], 4.268);
  }
  strip(paving, [[48.46, -2.627], [35.65, -21.436]], 3.51, .066);
}

export const waima: ShanghaiSite = {
  key: waimaKey, ways: [], requires: [700246824, 700256601],
  build(lots, material, _font, roads) {
    const route = waimaPaths(roads);
    if (!route) throw new Error('Missing Lujiabang ferry approach or bridge');
    const [[a, b], [x, z]] = ferryAxis;
    const k = landscape('Waima Ferry Riverwalk', [x, z], Math.atan2(b - z, a - x), lots, material, roads);
    const { project, pad, strip, parallel, paving, steel, granite } = k;
    const wet = ([[42.7, 5001.2], [36.4, 4997], [48.4, 4973], [51, 4958.7], [55, 4949.8],
      [70.7, 4930], [81.9, 4896.7], [90.9, 4878.2], [92.7, 4875.3], [93.9, 4873.4],
      [97.1, 4868], [98.4, 4865.8], [99.7, 4863.7], [113, 4843.2], [127.3, 4847.8],
      [202.4, 4719]] as Plan).map(project);
    const road = route.streetEdge.map(project);
    pad(granite, [...wet, ...parallel(road, 3.368).reverse()], -.055);
    pad(paving, [...wet, ...parallel(road, -3.69).reverse()], -.024);
    const eastKerb = parallel(road, -3.54);
    for (const p of [eastKerb.slice(3, 10), eastKerb.slice(15)])
      strip(paving, p, .714, .033, -.375);
    const south: Plan = [...wet.slice(0, 7), [-21.04, 1.54]];
    const north: Plan = [[32.39, .697], ...wet.slice(13)];
    for (const path of [south, north]) {
      coping(k, path);
      strip(paving, path, 1.368, .058, 1.235);
      strip(steel, path, .156, .071, 1.804);
    }
    riversideLane(k, route.north.map(project));
    deckTrim(k, route.deck.map(project), route.crossing);
    verge(k);
    // Dress the feet of the gangways but never place a rail across them.
    const joint: Point = [32.39, .697];
    for (const side of signs) {
      const [u, v] = side < 0 ? south[south.length - 1] : joint;
      k.foundation(granite, u, .158, v - .779, .619, 2.29);
    }
    return k.build();
  },
};
