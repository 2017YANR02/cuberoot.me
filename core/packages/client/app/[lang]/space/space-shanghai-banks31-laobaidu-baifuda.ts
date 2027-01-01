import { baifudaGate } from './space-shanghai-banks31-laobaidu-baifuda-gate';
import { at, both, frame, palette, type Kit } from './space-shanghai-banks31-laobaidu-baifuda-kit';
import { baifuda } from './space-shanghai-banks31-laobaidu-baifuda-plan';
import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Lane 1650 No. 1. Five bays on the taller part of the south facade,
// a lower shoulder either side and an open cover above the lift shaft.
// https://sh.centanet.com/xiaoqu/xq-peaswwwrps/
// https://m.fang.com/xiaoqu/sh/1210008790/0.html
// https://www.taiwu.com/ershoufang/TWS2026102100102.html
const first = 3.638, pitch = 2.928;
const storey = (n: number) => first + (n - 1) * pitch;
const roof = storey(21);
const north = -6.381, south = 13.658;
const middle = -4.411;
const west = -15.84, east = 15.037;
const back = at(0, north, Math.PI);
const front = at(middle, south);
const wing = at(9.674, 9.826);
const eastEnd = at(18.628, -6.478, -Math.PI / 2);
const eastWall = at(east, 1.842, -Math.PI / 2);
const westEnd = at(west, -2.253, Math.PI / 2);
const westWall = at(-13.101, 7.729, Math.PI / 2);
const bays = [-6.668, -3.392, .071, 3.296, 6.628] as const;
const corners: Plan = [[-15.852, -6.346], [-15.83, 1.842], [-13.1, 1.835], [-13.101, 13.658],
  [4.28, 13.658], [4.332, 9.825], [15.037, 9.866], [15.059, 6.938], [15.013, -3.174],
  [18.647, -3.151], [18.607, -9.826], [10.616, -9.775], [10.636, -6.437]];

function mass(k: Kit) {
  const { box, stone, paint, aluminium, ivory } = k;
  function range(l: number, r: number, a: number, b: number, floors: number) {
    const x = (l + r) / 2, v = (a + b) / 2, h = storey(floors), w = r - l, d = b - a;
    box(stone, frame, x, -.372, v, w + .034, .731, d + .046);
    box(paint, frame, x, .347, v, w, h - .054, d);
    box(ivory, frame, x, h + .231, v, w + .189, .141, d + .183);
    box(aluminium, frame, x, h + .368, v, w - .168, .082, d - .161);
  }
  range(-13.101, 4.282, north, south, 20);
  range(west, -13.084, north + .037, 1.837, 18);
  range(4.269, east, north + .01, 9.826, 19);
  range(10.626, 18.628, -9.816, -3.157, 19);
  box(paint, frame, middle + .063, storey(20) + .331, 3.421, 11.528, pitch - .163, 18.827);
  box(ivory, frame, middle + .063, roof + .157, 3.421, 11.791, .291, 19.076);
  box(aluminium, frame, middle + .063, roof + .438, 3.421, 11.479, .119, 18.824);
  // Back projection over the entrance and the two deep service slots.
  for (const s of both) {
    const x = -2.193 + s * 4.519;
    box(paint, frame, x, first, north - .342, 1.188, storey(20) - first, .729);
    box(aluminium, frame, x - s * .829, first, north - .118, .457, storey(20) - first, .271);
  }
  for (const x of [-5.106, 1.491]) {
    box(paint, front, x, .308, .113, .202, storey(20) + .317, .238);
    box(aluminium, front, x, .152, .265, .11, storey(20) + .427, .123);
  }
}

function guard(k: Kit, f: Face, x: number, y: number, w: number, h: number) {
  const { box, ivory, aluminium } = k;
  box(ivory, f, x, y, .137, w, .102, .313);
  const n = Math.ceil(w / .204);
  for (let i = 0; i <= n; i++) {
    const u = x + w * (i / n - .5);
    sheet(aluminium, f, y + .073, y + h, u - .019, u + .019, .342);
  }
  for (const a of [y + h / 2, y + h])
    sheet(aluminium, f, a, a + .052, x - w / 2, x + w / 2, .352);
}

function southTier(k: Kit, j: number) {
  const { ivory, charcoal, box, aluminium } = k;
  const y = storey(j), top = j === 20;
  const f = top ? at(middle, 12.835) : front;
  for (const [i, x] of bays.entries()) {
    if (top && Math.abs(x) > 5) continue;
    const w = i === 1 || i === 3 ? 2.713 : 1.743, y0 = y + .947;
    const seed = 5 * j + i;
    windowBay(k, f, x, y0, w, 1.597, i % 2 === 1 ? 3 : 2, seed, seed % 4 ? charcoal : ivory, seed % 7 === 1);
    if (i === 1 || i === 3) {
      if (seed % 3 === 1) guard(k, f, x, y + .927, w + .174, .769);
      else if (seed % 4 === 2) {
        for (const s of both)
          aluminium.strut(f(x + s * .978, y + 1.067, .081), f(x + s * .978, y + 1.114, .744), .046);
        box(aluminium, f, x, y + 1.089, .624, w, .044, .039);
      }
    }
    if (j === 1) cage(k, f, x, y0 - .061, w + .194, 1.786);
  }
  for (const [i, x] of [-5.602, -2.256, .497, 4.047, 5.767].entries()) {
    if (top && Math.abs(x) > 5) continue;
    if ((j + i) % 6 !== 3) cooler(k, f, x, y + .124, j + i, 1.038);
  }
  // At this level the east shoulder shares a party wall with no. 1658.
  if (j >= 4 && j <= 18) {
    for (const s of both) {
      const x = 2.686 * s;
      windowBay(k, wing, x, y + .926, s < 0 ? 1.964 : 2.508, 1.566, s < 0 ? 2 : 3, 9 * j + s, charcoal);
      if (s > 0) guard(k, wing, x, y + .873, 2.641, .981);
      if ((j + s) % 3) cooler(k, wing, x - .627 * s, y + .054, j + s);
    }
  }
}

function northTier(k: Kit, j: number) {
  const { dark, ivory, charcoal, aluminium } = k;
  const y = storey(j), top = j === 20;
  const f = top ? at(0, -5.989, Math.PI) : back;
  const centres = [-8.664, -5.077, -.069, 3.741, 8.796, 11.612, 14.124];
  for (const [i, x] of centres.entries()) {
    if ((top && (x < -1.624 || x > 9.467)) || (x < -4.28 && j >= 19) || (x > 13 && j >= 18)) continue;
    const w = i === 6 || i === 0 ? 1.664 : 1.257;
    windowBay(k, f, x, y + .904, w, 1.473, 2, 12 * j + i, dark);
    if (i === 0 || i === 6) cooler(k, f, x - .289, y + .067, j + i, .939);
  }
  if (j <= 19) {
    for (const s of both) {
      const x = -2.193 + s * 4.519;
      const pier = at(x, north - .707, Math.PI);
      windowBay(k, pier, 0, y + .969, .667, 1.389, 1, j + s, charcoal);
      sheet(aluminium, back, y, y + .054, -x - .597, -x + .594, .737);
    }
  }
  if (j <= 18) {
    const f = at(14.611, -9.816, Math.PI);
    for (const x of [-1.972, 1.938]) windowBay(k, f, x, y + .839, 1.664, 1.565, 2, j * 3, j % 6 ? dark : ivory);
  }
}

function ends(k: Kit, j: number) {
  const { dark, ivory, aluminium, box } = k;
  const y = storey(j);
  if (j < 19) {
    for (const [i, f] of [eastEnd, eastWall].entries()) {
      const x = i ? .878 : 1.567, seed = j * 11 + i;
      windowBay(k, f, x, y + .906, 2.647, 1.531, 4, seed, seed % 9 === 2 ? ivory : dark);
      if (j < 3 || j % 8 === 2) guard(k, f, x, y + .817, 2.832, .917);
      if (j % 5 !== 1) cooler(k, f, x - 1.948, y + .794, seed, 1.128);
      if (j % 6 === 1) {
        box(aluminium, f, x, y + .709, .263, 2.702, .095, .551);
        box(ivory, f, x + .697, y + .178, .484, .596, .593, .055);
      }
    }
    const hollow = at(16.821, -3.157);
    cooler(k, hollow, 0, y + .519, 9 * j);
  }
  if (j < 18) {
    windowBay(k, westEnd, -.421, y + .935, 2.251, 1.571, 3, j, dark);
    if (j % 4 !== 3) cooler(k, westEnd, 1.449, y + 1.081, 5 * j);
    const f = at(-14.437, 1.838);
    windowBay(k, f, 0, y + .929, 1.359, 1.557, 2, 3 * j, dark);
  }
  if (j < 20) {
    for (const s of both) {
      const x = 3.037 * s;
      windowBay(k, westWall, x, y + .901, 2.087, 1.549, 3, 7 * j + s, dark);
      if ((j + s) % 3) cooler(k, westWall, x + s * 1.677, y + .694, 3 * j + s);
    }
  }
}

function base(k: Kit) {
  const { box, stone, dark, charcoal, ivory, pane, aluminium, lamp } = k;
  for (const f of [eastEnd, eastWall, westWall, westEnd]) {
    windowBay(k, f, f === eastEnd ? 1.544 : .289, .841, 2.619, 1.928, 4, 31, dark, true);
    cage(k, f, f === eastEnd ? 1.544 : .289, .796, 2.789, 2.115);
  }
  windowBay(k, at(14.609, -9.817, Math.PI), .032, .957, 3.213, 1.867, 3, 2, dark);
  for (const [i, x] of bays.entries()) {
    windowBay(k, front, x, .963, 2.336, 1.918, 3, 4 + i, aluminium);
    cage(k, front, x, .895, 2.461, 2.036);
  }
  for (const x of [-8.061, -4.421, 6.526, 9.478, 12.521]) windowBay(k, back, x, 1.025, 2.129, 1.893, 3, 11, dark, true);
  const [u, v, w, d] = baifuda.door;
  const f = at(u, north, Math.PI);
  box(stone, frame, u, -.373, v, w, .568, d);
  box(aluminium, frame, u, 3.189, v, w + .286, .493, d + .377);
  box(ivory, frame, u, 3.633, v, w + .478, .189, d + .519);
  box(charcoal, f, 0, .154, .081, 4.236, 3.039, .179);
  sheet(pane, f, .241, 3.099, -2.037, 2.037, .204, 0, 0, 4, 1);
  for (const s of both) {
    box(stone, f, s * 2.341, .024, 1.126, .421, 3.272, 1.632);
    box(dark, f, s * 1.013, .227, .281, .137, 2.971, .149);
    box(ivory, f, s * .048, .241, .253, .094, 2.964, .103);
    box(aluminium, f, s * .156, .938, .391, .046, 1.064, .042);
    box(lamp, f, s * 1.659, 3.124, 1.011, .428, .091, .602);
  }
  box(dark, f, 0, 2.571, .274, 4.198, .126, .159);
  box(dark, f, 0, 3.218, 2.174, 3.039, .432, .112);
  [1, 6, 5, 0].forEach((n, i) => digit(ivory, f, n, -.794 + i * .211, 3.434, 2.258, .271));
  glyph(ivory, f, '弄', .129, 3.434, 2.261, .273);
  digit(ivory, f, 1, .422, 3.434, 2.261, .279);
  k.label(ivory, f, '号', .816, 3.434, 2.261, .282, .279);
  for (const x of [-7.189, 7.194]) aluminium.strut(front(x, .553, .165), front(x, storey(20), .165), .117, 6);
  aluminium.strut(eastEnd(.143, .418, .174), eastEnd(.143, storey(19), .174), .101, 6);
}

function skyline(k: Kit) {
  const { stone, aluminium, ivory, box, paint, charcoal } = k;
  // Light projecting canopy at the roof of the northern circulation core.
  for (const u of [-8.541, -5.697, -2.853, -.009]) for (const v of [-5.804, -3.053])
    box(paint, frame, u, roof + .429, v, .431, 2.339, .438);
  box(ivory, frame, -4.263, roof + 2.714, -4.445, 10.029, .274, 4.083);
  box(charcoal, frame, -4.263, roof + 2.979, -4.445, 10.217, .186, 4.224);
  box(paint, frame, -3.141, roof + .509, .154, 5.784, 1.944, 4.274);
  box(ivory, frame, -3.141, roof + 2.431, .154, 5.991, .233, 4.457);
  const f = at(-3.141, 2.298);
  for (const s of both) {
    sheet(charcoal, f, roof + .864, roof + 2.163, s * 1.381 - .748, s * 1.381 + .748, .045);
    for (let j = 0; j < 7; j++) {
      const y = roof + .968 + j * .159;
      sheet(aluminium, f, y, y + .062, s * 1.381 - .721, s * 1.381 + .721, .067);
    }
  }
  for (const x of [-8.677, -6.512, -4.347, -2.182, -.017])
    box(stone, frame, x, roof + .447, 7.314, .291, .917, 1.238);
  aluminium.strut(frame(-9.016, roof + 1.388, 7.316), frame(.481, roof + 1.388, 7.316), .118, 6);
  for (const [u, v, floor, w] of [[-14.457, -1.376, 18, 2.266], [8.363, 7.786, 19, 4.137],
    [12.787, -6.393, 19, 3.416], [-1.031, 11.202, 21, 2.773]]) {
    const h = storey(floor);
    box(paint, frame, u, h + .343, v, w, 1.408, 1.866);
    box(ivory, frame, u, h + 1.741, v, w + .272, .226, 2.104);
    for (let j = -1; j <= 1; j++) box(charcoal, frame, u + j * w * .294, h + .886, v + .959, w * .203, .642, .088);
  }
}

export const laobaiduBaifuda: ShanghaiSite = {
  key: baifuda.key, ways: [baifuda.tower],
  build(lots, material, font) {
    const site = block('Baifuda Lane 1650 No 1', baifuda.origin, lots, material);
    const plan = site.outline(baifuda.tower);
    if (plan.length !== corners.length || corners.some(([x, z], i) => length(plan[i], planPoint(frame, x, z)) > .11))
      throw Error('Recheck the stepped Baifuda tower');
    const k = palette(site, font);
    mass(k);
    base(k);
    for (let j = 1; j <= 20; j++) {
      southTier(k, j);
      northTier(k, j);
      ends(k, j);
    }
    skyline(k);
    baifudaGate(k);
    return k.done();
  },
};
