import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { digit } from './space-shanghai-banks31-laobaidu-glyphs';
import { windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { both, type RainKit } from './space-shanghai-banks31-laobaidu-zhang-rain-kit';
import { zhangRain } from './space-shanghai-banks31-laobaidu-zhang-rain-plan';
import { planPoint, type Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

const { w, d, fence, lodge, parterres, car } = zhangRain;
const east = -Math.PI / 2;

function wall(k: RainKit, f: Face, n: number, length: number, sharedEnd: boolean) {
  const { box, ivory, charcoal, paint, aluminium, lamp } = k;
  const step = length / n;
  box(paint, f, 0, -.353, 0, length, .938, .281);
  box(ivory, f, 0, .576, 0, length, .101, .327);
  for (const y of [.756, 1.521, 1.715])
    box(charcoal, f, 0, y, 0, length, .052, .059);
  for (let i = 0; i <= n; i++) {
    const x = i * step - length / 2;
    if (!sharedEnd || i < n) {
      box(ivory, f, x, .019, 0, .329, 1.921, .348);
      box(aluminium, f, x, 1.906, 0, .414, .118, .427);
      box(lamp, f, x, 2.018, 0, .284, .125, .291);
      box(charcoal, f, x, 2.138, 0, .342, .057, .342);
    }
    if (!i) continue;
    const spacing = Math.ceil(step / .166);
    for (let j = 1; j < spacing - 1; j++) {
      const u = x - (j + .5) * step / spacing;
      box(charcoal, f, u, .658, 0, .036, 1.099, .04);
    }
  }
}

function gatehouse(k: RainKit) {
  const { at, frame, box, paint, charcoal, ivory, aluminium, lamp } = k;
  const [l, b, r, t] = lodge, x = (l + r) / 2, z = (b + t) / 2;
  const h = 4.718;
  box(paint, frame, x, -.363, z, r - l, h + .352, t - b);
  box(charcoal, frame, x, -.351, z, r - l + .119, .852, t - b + .119);
  box(ivory, frame, x, h - .327, z, r - l + .316, .521, t - b + .316);
  box(aluminium, frame, x, h + .179, z, r - l - .347, .057, t - b - .335);
  for (const s of both) {
    const f = at(s < 0 ? l : r, z, east * s);
    windowBay(k, f, 0, 1.442, 4.743, 1.311, 5, s + 3, charcoal, true);
    box(ivory, f, 0, 2.954, .372, 5.366, .171, .894);
    box(aluminium, f, 0, 2.931, .711, 5.443, .073, .189);
  }
  const f = at(x, b, Math.PI);
  for (const x of [-3.213, -.634, 3.629]) windowBay(k, f, x, 1.152, x < 0 ? 2.291 : 1.581, 1.664,
    3, 9 + x, charcoal, true);
  box(charcoal, f, 1.686, .034, .084, 1.544, 2.908, .236);
  sheet(k.pane, f, .584, 2.681, 1.041, 2.329, .216, 1, 0, 2, 1);
  box(aluminium, f, 2.322, .899, .261, .055, .711, .075);
  box(ivory, f, 0, 3.009, .562, r - l - .082, .226, 1.277);
  for (const u of [-2.198, 1.574]) box(lamp, f, u, 2.941, .713, .908, .086, .21);
}

export function rainCourt(k: RainKit) {
  const { box, at, frame, site, paving, hedge, paint, skylight, road, aluminium } = k;
  const apron = [[-2.665, -3.162], [49.684, -3.162], [49.684, 52.024], [26.064, 52.024],
    [26.064, 43.285], [4.397, 42.516], [-2.665, 38.835]];
  site.g.extrude({ points: apron.map(([u, v]) => planPoint(frame, u, v)) }, -.369, .389, road.material);
  box(paving, frame, w / 2, -.106, d / 2, w + 1.716, .177, d + 1.917);
  box(road, frame, 50.359, -.376, 39.837, 2.181, .41, 11.614);
  for (const [i, [a, b, x, z]] of fence.entries()) {
    const len = Math.hypot(x - a, z - b);
    wall(k, at((a + x) / 2, (b + z) / 2, a === x ? east : 0), Math.ceil(len / 4.631), len, i === 3);
    if (i === 0) {
      const f = at(x, z, east);
      box(k.ivory, f, 0, .571, .139, .911, .853, .212);
      box(skylight, f, 0, .619, .257, .804, .742, .059);
      [9, 9, 2].forEach((v, j) => digit(k.ivory, f, v, (j - 1) * .198, .986, .317, .288));
    }
  }
  for (const [l, b, r, t] of parterres) {
    const x = (l + r) / 2, z = (b + t) / 2, u = r - l, v = t - b, n = Math.ceil(Math.max(u, v) / 1.226);
    box(paint, frame, x, .015, z, u, .329, v);
    for (let j = 0; j < n; j++) {
      const o = (j + .5) / n - .5;
      box(hedge, frame, x + (u > v ? u * o : 0), .331, z + (v > u ? v * o : 0),
        u > v ? u / n - .02 : u - .316, .754 + .113 * Math.sin(j * 5.551), v > u ? v / n - .02 : v - .316);
    }
  }
  for (const z of [7.332, 27.014]) {
    box(paving, frame, 42.115, .014, z, 3.911, .086, 12.818);
    for (let i = -2; i <= 2; i++) {
      const v = z + i * 2.476;
      box(skylight, frame, 42.216, .099, v, 2.943, .063, 2.224);
      for (const s of both) box(aluminium, frame, 42.211, .157, v + s * 1.127, 3.096, .067, .139);
    }
  }
  gatehouse(k);
  const align = (u: number, v: number, a = 0) => at(car.x + v, car.z - u, east + a);
  carRow({ ...k, frame: align(0, 0), at: align, enamel: k.lamp }, [{ ...car, u: 0, v: 0, face: 1 }]);
}
