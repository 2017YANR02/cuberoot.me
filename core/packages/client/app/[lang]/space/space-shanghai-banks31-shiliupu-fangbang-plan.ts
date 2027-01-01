import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Corner = [Point, Point, Point, Point];
type Module = [bays: number, eave: number, rise: number, shop: 'wood' | 'rail' | 'stucco' | 'pier' | 'screen', seed: number];

export type FangbangHouse = {
  ring: Corner;
  bays: number;
  eave: number;
  rise: number;
  shop: Module[3];
  seed: number;
  left: boolean;
  right: boolean;
};

export type FangbangPlot = { key: string; pin: Point; houses: FangbangHouse[] };

// Winding starts at the shopfront, on either side of the road. A small
// party joint avoids coincident faces when one shop has a higher eave.
function terrace([a, b, c, d]: Corner, exposed: 'a' | 'b' | 'both', ...parts: Module[]): FangbangHouse[] {
  const n = parts.reduce((v, m) => v + m[0], 0);
  const gap = .066 / Math.hypot(b[0] - a[0], b[1] - a[1]);
  function mix(p: Point, q: Point, t: number): Point {
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
  }
  let used = 0;
  return parts.map(([bays, eave, rise, shop, seed], i) => {
    const first = i === 0, last = i === parts.length - 1;
    const left = first && exposed !== 'b', right = last && exposed !== 'a';
    const from = used / n + (first ? 0 : gap);
    used += bays;
    const to = used / n - (last ? 0 : gap);
    const ring: Corner = [mix(a, b, from), mix(a, b, to), mix(d, c, to), mix(d, c, from)];
    return { ring, bays, eave, rise, shop, seed, left, right };
  });
}

export const fangbangPlots: FangbangPlot[] = [
  { key: 'shiliupuBaodaiNorth', pin: [-650.61, 2904.65], houses: [
    ...terrace([
      [-635.54, 2904.01], [-664.77, 2910.76], [-665.186, 2905.171], [-636.933, 2898.648],
    ], 'a',
      [3, 4.023, 1.173, 'screen', 2], [2, 4.089, 1.216, 'screen', 7], [3, 4.066, 1.146, 'screen', 3]),
  ] },
  { key: 'shiliupuBaodaiSouth', pin: [-647.06, 2921.34], houses: [
    ...terrace([
      [-662.26, 2919.58], [-632.8, 2912.78], [-629.21, 2922.48], [-663.98, 2930.51],
    ], 'both',
      [3, 7.313, 1.812, 'rail', 1], [2, 7.018, 2.096, 'stucco', 9], [3, 7.314, 1.665, 'wood', 10]),
  ] },
  { key: 'shiliupuFangbangNorth', pin: [-687.37, 2904.33], houses: [
    ...terrace([
      [-664.94, 2910.78], [-686.15, 2909.21], [-686.29, 2903.643], [-665.356, 2905.191],
    ], 'b',
      [3, 4.096, 1.139, 'screen', 4], [3, 4.042, 1.237, 'screen', 8]),
    ...terrace([
      [-691.9, 2908.26], [-706.17, 2905.15], [-705.98, 2894.69], [-692.16, 2897.7],
    ], 'both',
      [2, 7.248, 1.826, 'wood', 2], [2, 10.242, 1.518, 'pier', 4]),
  ] },
  { key: 'shiliupuFangbangSouth', pin: [-689.31, 2922.59], houses: [
    ...terrace([
      [-687.43, 2918.3], [-668.07, 2919.73], [-669.67, 2929.9], [-688.19, 2928.53],
    ], 'both',
      [2, 7.093, 1.752, 'wood', 4], [3, 7.203, 1.984, 'wood', 7]),
    ...terrace([
      [-708.06, 2914.11], [-690.32, 2917.98], [-692.5, 2928], [-710.25, 2924.14],
    ], 'both',
      [3, 7.241, 1.826, 'stucco', 9], [2, 7.163, 1.668, 'rail', 5]),
  ] },
  { key: 'shiliupuFangbangAcross', pin: [-727.56, 2914.58], houses: [
    ...terrace([
      [-726.51, 2911.09], [-710.19, 2913.66], [-711.17, 2919.87], [-727.49, 2917.29],
    ], 'both',
      [2, 7.029, 1.221, 'wood', 8], [2, 7.162, 1.182, 'stucco', 5]),
    ...terrace([
      [-742.73, 2907.59], [-727.88, 2910.82], [-729.83, 2919.79], [-744.68, 2916.56],
    ], 'b',
      [2, 7.34, 1.417, 'wood', 6], [2, 7.11, 1.816, 'rail', 9]),
  ] },
  { key: 'shiliupuFangbangDanfeng', pin: [-757.49, 2890.38], houses: [
    ...terrace([
      [-744.8, 2897.75], [-769.94, 2892.19], [-770.18, 2883.01], [-745.03, 2888.56],
    ], 'both',
      [2, 7.284, 1.893, 'stucco', 7], [2, 7.293, 1.552, 'rail', 5], [3, 7.187, 1.446, 'wood', 2]),
  ] },
  { key: 'shiliupuFangbangSipailou', pin: [-757.91, 2909.49], houses: [
    ...terrace([
      [-770.98, 2901.35], [-742.89, 2907.55], [-745.1, 2917.57], [-772.66, 2911.48],
    ], 'a',
      [3, 7.198, 1.576, 'wood', 3], [2, 10.613, 0, 'pier', 4], [3, 7.252, 1.463, 'stucco', 8]),
  ] },
];

// These rows are missing from the building layer. Only install a new
// footprint while its corresponding mesh is present. No way is retired.
export function bindFangbangGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const { key, houses } of fangbangPlots) {
    if (!keys.has(key)) continue;
    const prefix = 'fangbang-' + key + '-';
    if (ground.some(p => p.id === prefix + 0)) continue;
    houses.forEach(({ ring, eave, rise }, i) => {
      const points: Plan = [...ring, ring[0]];
      ground.push({ kind: 'building', id: prefix + i, points, height: eave + rise - .65, minHeight: -1.074 });
    });
  }
}
