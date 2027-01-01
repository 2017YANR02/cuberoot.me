import { DoubleSide } from 'three';
import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { Members } from './space-shanghai-tower-members';
import { topiary } from './space-shanghai-banks31-shiliupu-dongye-gate';
import { axis, pin, site, terrace, way } from './space-shanghai-banks31-shiliupu-shiba-kit';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

const deck = terrace + .172;

function gardenSeat(k: Street, f: Face, oak: Members, wine: Members) {
  const { dark } = k;
  dark.strut(f(0, deck), f(0, deck + 2.948), .088, 7);
  const p = (i: number) => {
    const a = Math.PI * i / 4 + Math.PI / 8;
    return f(1.988 * Math.cos(a), deck + 2.329, 1.986 * Math.sin(a));
  };
  for (let j = 0; j < 8; j++) {
    wine.triangle(p(j + 1), p(j), f(0, deck + 2.961));
    dark.strut(f(0, deck + 2.897), p(j), .037);
  }
  for (const s of [-1, 1]) {
    box(f, dark, s * .441, deck + .348, 0, .053, .721, .767);
    box(f, oak, 0, deck + .733, s * .228, 1.401, .063, .457);
  }
  for (const angle of [.051, 1.538, 3.064, 4.772]) {
    const seat = shift(shift(f, 0, 0, angle), 0, 1.105);
    for (const x of [-.227, .227]) for (const z of [-.211, .211])
      dark.strut(seat(x, deck, z), seat(x * .847, deck + .469, z * .877), .042);
    box(seat, oak, 0, deck + .474, 0, .539, .081, .497);
    for (const s of [-1, 1])
      dark.strut(seat(s * .229, deck + .479, .179), seat(s * .239, deck + .987, .326), .044);
    for (let i = 0; i < 3; i++)
      box(seat, oak, 0, deck + .742 + .108 * i, .268 + .033 * i, .497, .095, .061);
  }
}

function privacy(f: Face, width: number, oak: Members) {
  const n = Math.round(width / 1.644);
  box(f, oak, 0, deck + .371, 0, width, .752, .127);
  for (let j = 0; j <= n; j++) {
    const x = width * (j / n - .5);
    box(f, oak, x, deck + 1.038, 0, .129, 2.16, .129);
    if (j) {
      const w = width / n;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const run = 3 - Math.abs(2 - i);
        const a = (i - 2) * w / 3;
        const left = Math.max(0, a), right = Math.min(w, a + w);
        const y0 = deck + .756 + (2 - Math.min(i, 2)) * .397;
        oak.strut(f(x - w + (s > 0 ? left : w - left), y0, .022 * s),
          f(x - w + (s > 0 ? right : w - right), y0 + run * .397, .022 * s), .052);
      }
    }
  }
  box(f, oak, 0, deck + 1.989, 0, width, .072, .083);
}

function pergola(k: Street, f: Face, oak: Members) {
  for (const x of [-4, 0, 4]) for (const z of [-2.191, 2.191]) {
    box(f, oak, x, deck + 1.393, z, .198, 2.934, .198);
    box(f, k.dark, x, deck + .141, z, .241, .341, .239);
  }
  for (const z of [-2.193, 2.193]) box(f, oak, 0, deck + 2.725, z, 8.679, .241, .184);
  for (let j = -6; j <= 6; j++)
    box(f, oak, j * .692, deck + 2.932, 0, .153, .212, 5.455);
  for (const x of [-1.999, 1.999]) {
    box(f, k.pier, x, deck + 2.812, 0, 3.926, .064, 4.108);
    for (const s of [-1, 1]) {
      box(f, k.dark, x, deck + .475, s * 1.021, 2.558, .459, .657);
      box(f, oak, x, deck + .339, s * 1.327, 2.591, .733, .193);
    }
    box(f, oak, x, deck + .438, 0, 1.867, .12, .795);
    box(f, k.dark, x, deck + .197, 0, .783, .428, .43);
  }
}

function flower(f: Face, x: number, z: number, h: number, stem: Members, rose: Members) {
  stem.strut(f(x, deck + .241, z), f(x, deck + h, z), .027);
  for (let i = 0; i < 6; i++) {
    const g = shift(f, x, z, i * 1.0472);
    const a = deck + h + .037 * Math.cos(2 * i);
    rose.quad(g(0, deck + h), g(.059, a + .065, .071), g(0, a + .079, .128), g(-.059, a + .059, .072));
    const y = a - .17 - .066 * i;
    stem.quad(g(0, y), g(.071, y + .106, .147), g(0, y + .077, .287), g(-.071, y + .106, .147));
  }
}

function succulent(f: Face, x: number, z: number, h: number, stem: Members, ochre: Members) {
  const p = (j: number, r: number, y: number) => {
    const a = Math.PI * j / 6;
    return f(x + r * Math.cos(a), deck + y, z + r * Math.sin(a));
  };
  for (let i = 0; i < 12; i++) {
    const a = i % 2 ? .121 : .152, b = .273 - a;
    const top = h - .161;
    stem.quad(p(i, a, .231), p(i, a, top), p(i + 1, b, top), p(i + 1, b, .231));
    stem.triangle(p(i, a, top), f(x, deck + h, z), p(i + 1, b, top));
    if (i % 2 === 0) ochre.strut(p(i, a, .318), p(i, a, top), .012);
  }
}

function beds(k: Street, oak: Members, wine: Members) {
  const { f, hedge, pier } = k;
  const grass = k.add(k.finish('Green roof', 0x687e38, .026, .798, .044));
  const stem = k.add(k.finish('Cactus', 0x355637, .021, .744, .096));
  const rose = k.add(k.finish('Pink blossom', 0xcd4186, .018, .718, .109));
  rose.material.side = stem.material.side = DoubleSide;
  for (const [x, z, w, d] of [[27.687, -14.596, 16.874, 10.029], [7.566, -5.141, 7.986, 4.853],
    [15.879, -18.162, 4.292, 3.476], [22.368, -4.151, 9.275, 3.268]]) {
    box(f, oak, x, deck + .114, z, w, .257, d);
    box(f, grass, x, deck + .239, z, w - .156, .091, d - .166);
    for (let j = 0; j < Math.floor(w / 1.126); j++) {
      const u = x - w / 2 + .672 + j * 1.126;
      box(f, oak, u, deck + .299, z, .054, .069, d - .065);
      for (let m = 1; m < Math.floor(d); m++) {
        const v = z - d / 2 + m, tuft = Math.cos(u + m * 4.624);
        if (tuft < -.498 || u + .79 > x + w / 2) continue;
        const root = shift(f, u + .566, v + .298, tuft);
        for (let i = 0; i < 5; i++) {
          const leaf = shift(root, 0, 0, i * 1.259);
          const h = deck + .395 + .044 * i;
          hedge.quad(leaf(0, deck + .264), leaf(.128, h, .193), leaf(0, h - .035, .396), leaf(-.128, h, .193));
        }
      }
      if (j % 3 === 0) {
        const v = z - d / 3;
        topiary(f, hedge, u, deck + .614, v, .545);
        for (const s of [-1, 0, 1]) {
          const h = 1.021 + .228 * Math.cos(u * .725 + s);
          flower(f, u + s * .346, v + .328, h, stem, s ? rose : wine);
        }
      }
    }
    for (let i = 1; i < Math.ceil(d); i++)
      box(f, oak, x, deck + .321, z - d / 2 + d * i / Math.ceil(d), w, .067, .057);
  }
  for (let j = 0; j < 10; j++) {
    const x = 20.343 + j * .732;
    succulent(f, x, -4.026 + .583 * Math.sin(x * 4.097), 1.222 + .46 * Math.cos(x * 6.221), stem, pier);
    succulent(f, x + .312, -3.794 + .583 * Math.sin(x * 4.097), .843 + .277 * Math.sin(x), stem, pier);
  }
  const gravel: Plan = [[3.526, -9.231], [14.59, -9.781], [18.496, -15.27], [19.109, -11.177],
    [17.161, -8.293], [35.935, -9.196], [35.794, -7.139], [20.395, -7.998], [4.267, -7.856]];
  k.slab(gravel.map(([u, d]) => planPoint(f, u, d)), deck - .022, .092, pier);
  for (let i = 0; i < 13; i++) {
    const x = 4.867 + i * .803, z = -8.647 + .249 * Math.cos(i * 2.123);
    const disc = Array.from({ length: 9 }, (_, j) => {
      const a = 2 * Math.PI * j / 9;
      return planPoint(f, x + .251 * Math.cos(a), z + .251 * Math.sin(a));
    });
    k.slab(disc, deck + .051, .064, oak);
  }
}

export const shibaTerrace = street(site, 'shiliupuShibaTerrace', [way], pin, k => {
  const { f } = k;
  const oak = k.add(exteriorFinish(k.finish('Oak slats', 0x7f4532, .044, .691, .071), 'timber'));
  const wine = k.add(k.finish('Wine canvas', 0xa0254c, .013, .742, .09));
  wine.material.side = DoubleSide;
  box(f, oak, 19.442, terrace + .064, -11.295, 34.825, .178, 18.601);
  for (let i = 0; i < 44; i++)
    box(f, oak, 19.421, deck - .022, -20.393 + i * .423, 34.741, .052, .402);
  privacy(shift(f, 19.389, -20.463), 34.293, oak);
  privacy(shift(f, 2.191, -11.353, Math.PI / 2), 18.273, oak);
  privacy(shift(f, 19.389, -2.211), 34.293, oak);
  pergola(k, shift(f, 8.095, -15.179), oak);
  gardenSeat(k, shift(f, 14.685, -5.617, .447), oak, wine);
  beds(k, oak, wine);
}, axis);
