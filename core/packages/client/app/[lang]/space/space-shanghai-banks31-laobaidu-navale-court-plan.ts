import { navale, rowPoint } from './space-shanghai-banks31-laobaidu-navale-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Bounds = [west: number, south: number, east: number, north: number];
const key = 'laobaiduNavaleCourt';

// Align the flared entrance with the 4 m drive, not the foot of the
// triangular canopy. Pin its feet and the glazed booth to the two sides.
const drive: Point[] = [[50.91, -27.423], [47.98, 2.4], [45.79, 10.04], [40.62, 17.2],
  [33.46, 22.08], [28.09, 28.23], [25.18, 38.21], [24.47, 50.59]];
const gate: Bounds = [53.48, -14.29, 56.601, -7.784];
const archFoot: Point[] = [[33.32, -14.45], [36.644, -14.45], [37.388, -11.317], [34.139, -13.673]];
const badge: Bounds = [31.512, -15.972, 39.134, -15.13];
const cover: Bounds = [.728, -11.734, 21.372, -6.758];
const fence: Point[] = [[-12.17, -13.991], [-5.087, -13.991], [-.467, -13.991],
  [8.151, -13.991], [16.77, -13.991], [25.389, -13.991], [34.008, -13.991]];
const opening = 1;
const west: Point[] = [[-12.17, -13.991], [-15.328, 1.227], [-23.079, 26.271],
  [-31.743, 54.937], [-24.851, 56.935]];
const hedge: Bounds[] = [
  [-11.27, -13.511, -5.667, -5.164], [.191, -13.661, 30.123, -12.336],
  [23.743, -11.637, 34.521, -7.213], [33.306, -5.983, 41.788, -2.192],
];
const trees: Point[] = [
  [-9.107, -15.478], [2.833, -16.47], [10.783, -15.845], [18.112, -16.015], [25.787, -15.693],
  [30.191, -8.595], [38.279, -4.472], [27.714, -3.367], [6.497, -3.664],
  [-9.682, -4.873], [-11.783, 1.543], [-12.881, 9.332], [-16.312, 16.141],
  [-18.274, 22.565], [-19.515, 28.906], [-22.187, 35.542], [-23.878, 41.186],
  [-17.184, 53.281], [-10.108, 52.847], [-2.482, 54.803],
  [53.185, 4.626], [49.154, 15.543], [44.713, 22.567], [35.665, 29.418], [32.057, 37.285],
];
const blocks: Point[] = [[38.751, 10.549], [36.339, 13.771], [32.915, 16.147], [29.43, 18.595],
  [26.433, 21.424], [23.554, 24.849], [21.638, 28.791], [20.237, 33.343]];
const ends: Point[] = [[43.481, -14.007], [52.643, -14.194]];
export const grounds = { key, drive, gate, archFoot, badge, cover, fence, opening, west, hedge, trees, blocks, ends };

export function navaleCourtGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key) || !keys.has(navale.key) || !ground.some(p => p.id === 'way/' + navale.way)) return;
  function outline(id: string, ring: Point[], height: number) {
    const points = ring.map(p => rowPoint(...p));
    ground.push({ id: key + id, kind: 'building', height, points: [...points, points[0]] });
  }
  function rect(id: string, [l, s, r, n]: Bounds, h: number) {
    outline(id, [[l, s], [l, n], [r, n], [r, s]], h);
  }
  function post(id: string, [x, t]: Point, w: number, h: number) {
    rect(id, [x - w, t - w, x + w, t + w], h);
  }
  outline('Arch', archFoot, 2.189);
  rect('Booth', gate, 5.87);
  rect('Badge', badge, .954);
  rect('Cover', cover, 2.533);
  rect('FenceW', [fence[0][0], -14.212, fence[opening][0], -13.749], 2.674);
  rect('FenceE', [fence[opening + 1][0], -14.212, fence[fence.length - 1][0], -13.749], 2.674);
  for (let i = 1; i < west.length; i++) {
    const [x, t] = west[i - 1], [u, v] = west[i], w = .149 / Math.hypot(u - x, v - t);
    const a = (u - x) * w, b = (v - t) * w;
    outline('West' + i, [[x - b, t + a], [u - b, v + a], [u + b, v - a], [x + b, t - a]], 2.249);
  }
  hedge.forEach((bed, i) => rect('Hedge' + i, bed, .783));
  trees.forEach((p, i) => post('Tree' + i, p, .173, 3.86));
  blocks.forEach((p, i) => post('Block' + i, p, .246, .495));
  ends.forEach((p, i) => post('Barrier' + i, p, .213, 1.319));
}
