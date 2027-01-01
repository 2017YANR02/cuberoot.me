import type { Font } from 'three/addons/loaders/FontLoader.js';
import { upper } from './space-shanghai-banks31-dongjiadu-sino-facade';
import {
  eaves, entryDepth, entryWidth, first, mansions, soffit, threshold, type Mansion,
} from './space-shanghai-banks31-dongjiadu-sino-plan';
import { cornice, finish, lantern, limestone, lowWindow, pier, type Paint, type Site } from './space-shanghai-banks31-dongjiadu-sino-stone';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { block, front, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

function porch(k: Site, m: Paint, f: Face, w: number, font: Font) {
  const r = entryWidth / 2, d = entryDepth, y = first - .437;
  box(m.base, 0, threshold - .188, d / 2, entryWidth, .376, d, f);
  for (const s of both) {
    top(m.bronze, r * s - .061, r * s + .061, .059, d - .098, threshold + .005, f);
    top(m.gold, r * s - .033, r * s + .033, .082, d - .094, threshold + .011, f);
    const x = (r - .304) * s;
    for (const z of [.042, d - .484])
      pier(m, turn(f, 0, z - .269, 0), x, threshold, soffit, .492, .546, true);
    box(m.light, x, 2.134, .054, .642, 3.833, .697, f);
    lantern(m, f, x, 2.057, d - .172);
    for (const t of both) {
      const u = (1.147 + t * .998) * s;
      box(m.bronze, u, 1.805, .103, .086, 3.383, .176, f);
    }
    box(m.gold, s * .135, 1.464, .234, .046, .931, .048, f);
    for (const h of [1.059, 1.871]) box(m.gold, s * .135, h, .194, .049, .041, .133, f);
    panel(m.dark, x, 1.455, .416, .259, .436, f);
    panel(m.glass, x, 1.501, .444, .199, .162, f);
    const mid = .5 * (r + w / 2);
    lowWindow(m, turn(f, mid * s, 0, 0), w / 2 - r - 1.327, .562, 2.917, 3);
    pier(m, f, (w / 2 - .394) * s, .116, first, .75, .501, true);
  }
  sheet(m.shop, f, threshold, soffit, -r + .153, r - .153, .077, 0, 0, 5, 1);
  box(m.bronze, 0, 2.894, .148, w * .361, .093, .284, f);
  box(m.bronze, 0, soffit + .171, d / 2, entryWidth + .594, .342, d, f);
  box(m.gold, 0, soffit + .333, d / 2, entryWidth + .639, .083, d + .142, f);
  box(m.light, 0, y - .035, d / 2, entryWidth + .748, .381, d + .268, f);
  box(m.slate, 0, y + .217, d / 2, entryWidth + .971, .159, d + .409, f);
  panel(m.bronze, 0, y - .058, d + .157, 2.748, .274, f);
  for (const [word, u, width] of [['ONE', -.77, .544], ['SINO', -.097, .677], ['PARK', .681, .702]] as const)
    inscription(k, f, font, word, [u, y - .057, d + .176], width, .145, m.gold);
  for (let j = -1; j <= 1; j++) {
    box(m.gold, j * .694, soffit - .053, 1.886, .113, .098, 2.997, f);
    box(m.lamp, j * .694, soffit - .099, 1.886, .065, .039, 2.687, f);
  }
}

function plinth(k: Site, m: Paint, f: Face, w: number, t: Mansion, i: number, font: Font) {
  if (t.flank.includes(i)) return;
  if (t.cores.includes(i)) {
    porch(k, m, f, w, font);
    return;
  }
  if (w < 3.832) {
    if (w > 2.241) panel(m.vent, 0, 2.413, .041, 1.096, 1.455, f);
    return;
  }
  const n = Math.max(1, Math.round(w / 4.209));
  for (let j = 0; j <= n; j++) {
    const x = (j / n - .5) * w;
    pier(m, f, x, .083, first - .041, j % 3 === 0 ? .781 : .547, .392, true);
    if (j === n) continue;
    const g = turn(f, x + w / n / 2, 0, 0);
    const service = i !== t.south && n <= 2 && j === 0;
    if (service) {
      box(m.dark, 0, 1.533, .048, 1.931, 2.892, .119, g);
      panel(m.vent, 0, 1.572, .126, 1.718, 2.742, g);
      box(m.bronze, 0, 1.577, .156, .064, 2.814, .091, g);
      box(m.slate, 0, 3.106, .153, 2.333, .236, .468, g);
    } else {
      lowWindow(m, g, w / n - 1.231, .756, 2.787, 3);
      panel(m.slate, 0, .447, .167, w / n - 1.326, .263, g);
    }
    if (i === t.south && j % 4 === 1) lantern(m, f, x, 2.347, .461, true);
  }
}

function lift(m: Paint, f: Face, w: number, roof: number) {
  const r = Math.min(6.372, w * .329), d = 5.321;
  box(m.sand, 0, roof + 2.078, -d, r * 2, 4.276, 6.343, f);
  box(m.light, 0, roof + 4.239, -d, r * 2 + .291, .233, 6.715, f);
  box(m.slate, 0, roof + 4.379, -d, r * 2 + .553, .163, 6.878, f);
  box(m.base, 0, roof + 4.562, -d, r * 2 + .121, .226, 6.546, f);
  for (const s of both) {
    const g = turn(f, 0, -d + s * 3.191, s === 1 ? 0 : Math.PI);
    for (let j = -2; j <= 2; j++) {
      const u = r * .35 * j;
      box(m.light, u, roof + 2.271, -.034, .241, 3.767, .393, g);
      if (j < 2) panel(m.vent, u + r * .175, roof + 2.622, .047, r * .271, 1.816, g);
    }
    box(m.light, 0, roof + 3.955, .036, r * 2 + .234, .191, .507, g);
    const q = turn(f, r * .519 * s, -d, 0);
    box(m.slate, 0, roof + 4.851, 0, 2.286, .434, 2.925, q);
    panel(m.vent, 0, roof + 4.923, 1.488, 2.119, .229, q);
    for (let j = -2; j <= 2; j++)
      top(m.vent, -.94, .94, j * .496 - .201, j * .496 + .202, roof + 5.097, q);
  }
  const vents = turn(f, 0, -11.827, 0);
  box(m.slate, 0, roof + .642, 0, r * 2 - 1.517, 1.143, 3.907, vents);
  for (let j = -1; j <= 1; j++) {
    const u = (r * 2 - 1.629) * j / 3;
    box(m.dark, u, roof + 1.359, 0, r * .547, .269, 3.617, vents);
    for (const s of both) {
      const z = s * .888;
      post(m.vent, u, roof + 1.567, z, .754, .216, 12, .732, vents);
      post(m.dark, u, roof + 1.689, z, .602, .042, 12, .594, vents);
      for (let i = -2; i <= 2; i++) {
        const a = i * .187, v = Math.sqrt(.421 - a * a);
        box(m.slate, u + a, roof + 1.733, z, .049, .046, v * 2, vents);
      }
    }
  }
  for (const s of both) {
    const g = turn(f, s * (r + .443), -d - 1.428, s * Math.PI / 2);
    box(m.light, 0, roof + 1.519, .381, 3.051, 2.982, 1.831, g);
    box(m.base, 0, roof + 2.951, .381, 3.286, .222, 2.108, g);
    box(m.dark, 0, roof + 1.296, 1.338, 1.619, 2.342, .168, g);
    panel(m.vent, 0, roof + 1.761, 1.444, 1.422, 1.071, g);
    for (const t of both) {
      const u = s * (r - .199 + t * .121), end = -12.743 - .297 * t;
      m.slate.chain([f(u, roof + 1.891, -8.486), f(u, roof + .463, -8.486),
        f(u, roof + .463, end), f(u * .637, roof + .463, end)], .131, 5);
    }
    for (let j = 0; j <= 7; j++)
      box(m.slate, s * (r + .047), roof + 1.124 + .313 * j, -d + 1.524, .173, .041, .621, f);
  }
}

function crown(m: Paint, f: Face, y: number, w: number, twin: boolean) {
  const span = twin ? w * .389 : w * .618;
  for (const s of twin ? both : [0]) {
    const g = turn(f, s * w * .266, 0, 0);
    box(m.sand, 0, y + 1.263, -.204, span, 2.416, .652, g);
    box(m.slate, 0, y + 2.441, -.199, span + .373, .241, .919, g);
    box(m.light, 0, y + 2.603, -.156, span + .452, .179, 1.152, g);
    for (const t of both) {
      box(m.sand, (span / 2 - .141) * t, y + 1.136, -2.412, .313, 2.434, 4.801, g);
      box(m.light, (span / 2 - .141) * t, y + 2.373, -2.412, .452, .169, 4.872, g);
      for (let j = 0; j < 3; j++) {
        const x = (j + .5) * span * t / 6;
        panel(m.slate, x, y + 1.292, .142, span / 6 - .41, 1.779, g);
        panel(m.sand, x, y + 1.289, .163, span / 6 - .649, 1.592, g);
        box(m.lamp, x, y + .453, .227, .246, .078, .157, g);
      }
    }
    box(m.slate, 0, y + .396, -3.117, span - 2.743, .611, 1.543, g);
    for (let j = 0; j < 6; j++) {
      const step = (span - 3.039) / 6;
      box(m.vent, (j - 2.5) * step, y + .763, -3.117, step - .106, .131, 1.368, g);
    }
  }
}

export const sinoMansions: ShanghaiSite[] = mansions.map(t => ({
  key: t.key, ways: [t.way],
  build(lots, material, font) {
    const k = block('Sino Park ' + t.way, t.centre, lots, material);
    const m = limestone(k, t.floors > 20);
    const plan = k.outline(t.way), h = eaves(t);
    k.g.extrude({ points: plan }, -.408, first + .408, m.base.material);
    k.g.extrude({ points: plan }, first, h - first, m.sand.material);
    k.g.extrude({ points: plan }, h, .136, m.slate.material);
    sides(plan, (a, b, i, w) => {
      const f = front(a, b), door = t.cores.includes(i);
      plinth(k, m, f, w, t, i, font);
      if (!door) box(m.slate, 0, .273, .037, w + .122, .397, .301, f);
      if (w > 3.5) cornice(m, f, w, first, false, .288);
      upper(m, f, w, i, t);
      cornice(m, f, w, h, false, .348);
      box(m.sand, 0, h + .635, -.108, w, 1.174, .259, f);
      box(m.light, 0, h + 1.255, -.109, w + .088, .159, .404, f);
      if (door) lift(m, f, w, h);
      if (i === t.south) crown(m, f, h, w, t.cores.length > 1);
    });
    return finish(k, m);
  },
}));
