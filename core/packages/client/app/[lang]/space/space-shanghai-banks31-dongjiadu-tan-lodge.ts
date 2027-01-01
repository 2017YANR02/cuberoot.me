import { tanPaint } from './space-shanghai-banks31-dongjiadu-tan';
import { lodgeAttic, lodgeEaves, lodgeKey, lodgeWay, ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { Paint } from './space-shanghai-banks31-dongjiadu-tan-windows';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, sides, type Face } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Low duplex block in the central court, looking north from the apartments.
// https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/84/6/sh/houseinfo/000163515700/1400x1050.jpg
const first = 3.946, pitch = (lodgeEaves - first) / 5;
const middle = (first + lodgeEaves) / 2;
const height = lodgeEaves - first;

function skylights(m: Paint, lawn: Members, f: Face) {
  const h = lodgeEaves, cap = lodgeAttic;
  const a = turn(f, 0, -5.681, 0);
  box(m.brick, 0, (h + cap) / 2 - .141, -.542, 7.973, cap - h + .191, 6.562, a);
  box(m.coping, 0, cap - .084, -.542, 8.243, .171, 6.743, a);
  box(m.ceiling, 0, cap + .002, -.542, 7.854, .09, 6.339, a);
  box(m.dark, 0, cap + .064, -.678, 1.774, .091, 3.868, a);
  top(m.glass, -.807, .802, -2.499, 1.125, cap + .122, a);
  for (let i = -2; i <= 2; i++) box(m.metal, 0, cap + .159, -.671 + i * .787, 1.784, .066, .078, a);
  for (let i = -2; i <= 2; i++) box(m.coping, i * .242, (h + cap) / 2, 2.827, .176, cap - h + .311, .344, a);
  for (const s of both) {
    panel(m.grille, s * 2.157, h + 1.194, 2.761, 1.536, 1.31, a);
    top(lawn, 11.927 * s - 7.358, 11.927 * s + 7.358, -4.915, 4.974, h + .161, a);
    for (let i = 0; i < 14; i++) {
      const v = (i - 6.5) * .694;
      box(m.coping, s * (i >= 7 ? 14.361 : 14.685), h + .165, v, .719, .049, .526, a);
      box(m.coping, s * 4.593, h + .141, v, .814, .107, .564, a);
    }
    for (let j = 0; j < 6; j++) {
      const x = s * (10.916 + .736 * j);
      box(m.coping, x, h + .185, -.214, .528, .045, .743, a);
    }
    const court = turn(a, s * 8.605, 2.675, 0);
    for (const v of [-1, 1]) {
      const x = v * 2.945;
      box(m.brick, x, h + 1.077, .208, .354, 2.091, 4.677, court);
      box(m.ceiling, x - v * .193, h + 1.117, .208, .064, 1.966, 4.654, court);
      box(m.coping, x, h + 2.169, .208, .473, .169, 4.946, court);
    }
    box(m.brick, 0, h + 1.066, 2.531, 5.781, 2.074, .287, court);
    box(m.coping, 0, h + 2.18, 2.531, 6.113, .146, .417, court);
    box(m.coping, -s * 1.113, h + 1.073, -1.917, 3.424, 2.066, .272, court);
    box(m.coping, s * 15.121, h + .487, -4.611, 6.475, .917, .317, a);
    const end = turn(a, s * 18.536, -.112, -s * Math.PI * .5);
    box(m.coping, 0, h + .592, -.141, 3.622, 1.021, .343, end);
    for (const v of both)
      box(m.coping, 1.611 * v, h + .628, .658, .328, 1.067, 1.682, end);
    box(m.apron, 0, h + .143, .673, 2.904, .254, 1.362, end);
    for (const x of [11.756, 13.97])
      box(m.coping, s * x, h + .391, 4.719, .291, .762, 1.617, a);
    box(m.coping, s * 12.863, h + .371, 4.083, 2.293, .706, .297, a);
    post(m.ceiling, s * 7.434, h + .386, -3.751, .368, .566, 9, .422, a);
  }
}

function porch(m: Paint, f: Face) {
  sheet(m.door, f, -.053, 3.291, -2.086, 2.082, .071, 0, 0, 4, 1);
  box(m.coping, 0, -.131, .778, 4.703, .428, 1.658, f);
  for (const s of both) {
    box(m.dark, s * 1.025, 1.659, .121, .082, 3.232, .127, f);
    box(m.metal, s * .112, 1.428, .208, .053, .954, .052, f);
    box(m.brick, s * 2.177, 1.931, .198, .314, 3.894, .596, f);
    box(m.coping, s * 2.177, .285, .23, .436, .802, .638, f);
    box(m.light, s * 2.195, 2.497, .531, .123, .687, .164, f);
    m.metal.strut(f(s * 1.966, 3.771, .11), f(s * 1.966, 3.253, 1.935), .049, 6);
  }
  box(m.dark, 0, 3.314, 1.053, 4.74, .171, 2.269, f);
  box(m.coping, 0, 3.419, 1.054, 4.884, .084, 2.391, f);
}

function gallery(m: Paint, f: Face, x: number, w: number, deep: boolean) {
  const radius = w * .5, depth = deep ? 1.363 : .856;
  const a = turn(f, x, 0, 0);
  sheet(m.glass, a, first, lodgeEaves, -radius, radius, .036, 0, 0, 4, 5);
  for (const s of both) {
    box(m.brick, s * (radius + .235), middle, depth * .416, .458, height + .126, depth * .922, a);
    panel(m.dark, s * radius * .526, middle, .088, .065, height, a);
  }
  for (let j = 0; j < 5; j++) {
    const y = first + j * pitch;
    box(m.coping, 0, y - .115, depth * .52, w + .152, .28, depth + .139, a);
    if (j !== 4 || !deep) {
      sheet(m.rail, a, y + .029, y + 1.116, -radius, radius, depth, 0, j, 4, j + 1);
      box(m.dark, 0, y + 1.125, depth, w, .066, .061, a);
      for (const s of both) box(m.dark, s * w / 6, y + .586, depth, .046, 1.116, .068, a);
    } else {
      box(m.coping, 0, y + .291, depth, w + .135, .536, .226, a);
      box(m.coping, 0, y + 2.493, depth, w + .127, 1.245, .213, a);
    }
  }
  box(m.coping, 0, lodgeEaves - .084, depth * .46, w + .734, .237, depth * 1.284, a);
}

function sunroom(m: Paint, f: Face, x: number, w: number) {
  const a = turn(f, x, 0, 0);
  box(m.brick, 0, middle, .319, w + .132, height, .707, a);
  sheet(m.glass, a, first, lodgeEaves, -w / 2, w / 2, .706, 0, 0, 3, 5);
  for (let j = 0; j < 5; j++) {
    const y = first + j * pitch;
    box(m.coping, 0, y + .429, .718, w + .218, .798, .239, a);
    panel(m.dark, 0, y + .888, .839, w + .229, .124, a);
  }
  box(m.coping, 0, lodgeEaves - .083, .344, w + .346, .197, .934, a);
}

function courtFront(m: Paint, f: Face) {
  porch(m, f);
  for (const s of both) {
    gallery(m, f, s * 3.637, 4.741, true);
    gallery(m, f, s * 8.795, 4.123, false);
    gallery(m, f, s * 13.336, 3.291, false);
    sunroom(m, f, s * 17.496, 3.283);
    jamb(m.apron, f, s * 1.084, first, lodgeEaves, .556, 1.311);
    box(m.coping, s * 8.847, lodgeEaves - .032, 1.051, 2.276, 3.418, .291, f);
    box(m.coping, s * 8.792, lodgeEaves + 1.635, .751, 6.211, .223, 1.095, f);
    for (let i = -2; i <= 2; i++) {
      const x = s * 8.847 + i * .352;
      box(m.metal, x, lodgeEaves - .12, 1.239, .073, 3.044, .114, f);
    }
    for (const x of [4.359, 8.791, 13.382, 17.446]) {
      const q = turn(f, s * x, 0, 0);
      box(m.apron, 1.881, 1.681, .157, .418, 3.719, .478, q);
      sheet(m.door, q, .369, 3.318, -1.622, 1.625, .069, 0, 0, 4, 1);
      box(m.coping, 0, .344, .106, 3.408, .156, .336, q);
      box(m.dark, 0, 3.236, .08, 3.413, .186, .382, q);
      for (const v of both) panel(m.dark, v * .611, 1.849, .137, .067, 2.962, q);
    }
  }
  sheet(m.glass, f, first, lodgeEaves, -.859, .861, .259, 0, 0, 3, 5);
  for (let j = 0; j < 10; j++)
    box(m.coping, 0, first + (j + .278) * pitch / 2, 1.01, 1.986, .358, .411, f);
  box(m.coping, 0, lodgeEaves - .224, 1.114, 2.637, .596, .489, f);
  box(m.coping, 0, first - .115, .819, 12.337, .226, 1.722, f);
}

function end(m: Paint, f: Face, w: number) {
  box(m.coping, 0, lodgeEaves - .411, .094, w + .376, .197, .464, f);
  sheet(m.glass, f, .641, lodgeEaves - .589, -1.271, -.167, .069, 0, 0, 2, 6);
  for (let j = 1; j <= 5; j++) box(m.dark, -.698, first + (j - 1) * pitch, .127, 1.188, .241, .129, f);
  for (const x of [-1.317, -.149, 2.246]) box(m.coping, x, 9.464, .092, .157, 19.436, .326, f);
  sheet(m.grille, f, 1.457, 18.352, 2.281, 3.004, .053, 0, 0, 1, 5);
  box(m.coping, 3.046, 9.485, .115, .193, 19.564, .272, f);
}

export const tanLodge: ShanghaiSite = {
  key: lodgeKey, ways: [lodgeWay],
  build(lots, material) {
    const k = block('Shanghai Tan villa', [-281.887, 3581.919], lots, material);
    const m = tanPaint(k, 0xac7861);
    const grass = k.finish('Planted roof', 0x91a84d, .073, .822, .076);
    bedding(grass);
    const lawn = new Members(k.g, grass);
    const p = ring(k.outline(lodgeWay));
    k.g.extrude({ points: p }, -.404, lodgeEaves + .404, m.brick.material);
    k.g.extrude({ points: p }, lodgeEaves - .039, .098, m.coping.material);
    sides(p, (a, b, i, w) => {
      const f = front(a, b);
      if (i === 1) {
        for (const [x, span] of [[-17.044, 6.219], [-8.744, 6.134], [0, 11.58], [8.744, 6.134], [17.044, 6.219]]) {
          const h = Math.abs(x) > 6 && Math.abs(x) < 14 ? 1.583 : Math.abs(x) > 14 ? .921 : .438;
          box(m.coping, x, lodgeEaves + h * .5, -.149, span, h, .332, f);
          box(m.ceiling, x, lodgeEaves + h, -.166, span + .069, .093, .412, f);
        }
      } else {
        box(m.coping, 0, lodgeEaves + .486, -.159, w + .103, .867, .316, f);
        box(m.ceiling, 0, lodgeEaves + .953, -.159, w + .254, .118, .406, f);
      }
      box(m.apron, 0, .119, .104, w + .185, .641, .217, f);
      if (i === 1) {
        courtFront(m, f);
        skylights(m, lawn, f);
      } else if (i === 3) {
        porch(m, f);
        for (const s of both) {
          for (let j = 0; j < 4; j++) {
            const x = s * (4.634 + j * 4.222);
            sunroom(m, f, x, 2.779);
            sheet(m.glass, f, .891, 3.262, x - 1.374, x + 1.365, .083, 0, 0, 3, 1);
          }
        }
        sheet(m.glass, f, first, lodgeEaves, -1.534, 1.534, .072, 0, 0, 4, 5);
      } else end(m, f, w);
    });
    lawn.flush();
    for (const batch of Object.values(m)) batch.flush();
    return k.group();
  },
};
