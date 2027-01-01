import { court } from './space-shanghai-banks31-laobaidu-zhendong-court';
import { at, both, cage, cooler, frame, palette, windowBay, type Kit } from './space-shanghai-banks31-laobaidu-zhendong-kit';
import { zhendong } from './space-shanghai-banks31-laobaidu-zhendong-plan';
import { block, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Pudong district repair project schedule, 1992, 20 storeys, 190 homes.
// Separate the 19 occupied tiers from the entrance, stairs and service deck.
// https://www.pudong.gov.cn/zwgk/cxjsgl-wfjdzdgz/2024/358/335304/3c6fb9dda4594de299f43a9e8cc82115.pdf
// https://image1.ljcdn.com/hdic-resblock/bd4ac9ac-656b-4a99-b86f-2d4b59cf228f.jpg
// https://m.fang.com/xiaoqu/sh/1210767694/0.html
const first = 4.229, pitch = 2.946, roof = first + pitch * 19;
const mid = .336, width = 24.612, inner = 10.932;
const back = at(0, zhendong.northWall, Math.PI);
const street = at(mid, 11.306);
const corners: Plan = [[-15.597, -9.693], [-15.657, -5.831], [-12.018, -5.754],
  [-11.952, 11.331], [12.672, 11.31], [12.664, -6.183], [15.672, -6.147], [15.712, -9.693]];

function rainPipe(k: Kit, f: Face, x: number, d: number, start = .175) {
  const { aluminium, paint } = k;
  paint.strut(f(x, start, d), f(x, roof + .657, d), .128, 6);
  for (let j = 0; j < 6; j++) {
    const y = first + j * 3 * pitch + .186;
    aluminium.strut(f(x, y, d), f(x, y + .071, d), .176, 6);
  }
}

function elevations(k: Kit) {
  const { box, tile, charcoal, paint, peach, aluminium } = k;
  const plate = (u: number, a: number, b: number, w: number) => {
    box(tile, frame, u, -.367, (a + b) / 2, w, .745, b - a);
    box(paint, frame, u, .318, (a + b) / 2, w, first - .318, b - a);
    box(aluminium, frame, u, first - .217, (a + b) / 2, w + .217, .224, b - a + .197);
  };
  plate(0, zhendong.northWall, -5.899, 31.313);
  plate(mid, -5.906, 11.302, width);
  box(paint, frame, 0, first, -7.794, 31.317, roof - first + .673, 3.798);
  box(paint, frame, mid, first, 2.425, inner * 2, roof - first + .728, 16.931);
  box(peach, frame, mid, first, 10.977, 18.516, roof - first + .967, .658);
  for (const s of both) {
    const wing = mid + s * 11.178;
    box(paint, frame, wing, first, 8.531, 2.256, roof - first + .681, 4.851);
    box(peach, frame, mid + s * 11.587, first, .466, 1.466, roof - first + .268, 3.269);
    const side = at(s * 15.658, -7.791, -s * Math.PI / 2);
    rainPipe(k, side, s * 1.664, .121);
  }
  for (let j = 0; j < 19; j++) {
    const y = first + j * pitch;
    sheet(charcoal, back, y, y + .032, -15.631, 15.633, .042);
    sheet(aluminium, street, y, y + .028, -9.227, 9.227, .044);
  }
}

function landing(k: Kit, j: number) {
  const { peach, jade, paint, ivory, aluminium } = k;
  const f = back, y = first + j * pitch, low = y + .743;
  sheet(peach, f, low - .047, low + 1.698, -3.982, 3.982, .011);
  windowBay(k, f, .103, low, 4.391, 1.626, 5, 4 * j, jade, true);
  for (const s of both) {
    const x = s * 11.228;
    const trim = (j + s) % 4 === 1 ? jade : ivory;
    windowBay(k, f, x, low, 1.826, 1.652, 2, j * 7 + s, trim, j % 5 === 1);
    windowBay(k, f, s * 3.697, low, .627, 1.633, 1, j * 3 + s, jade);
    for (const a of [6.745, 7.719])
      windowBay(k, f, s * a, low, .563, 1.659, 1, j * 5 + Math.round(a) + s, paint);
    if (j < 2) cage(k, f, x, low - .051, 1.947, 1.797);
    if ((j + 2 * s) % 6 !== 3) cooler(k, f, x - s * .334, y + .029, j + s + 2);
    if ((j + s) % 7 === 1) {
      const u = s * 7.752;
      aluminium.quad(f(u - .213, low, .052), f(u + .183, low, .416),
        f(u + .183, low + 1.688, .416), f(u - .213, low + 1.688, .052));
    }
  }
}

// The south photograph has two narrow end columns flanking five long
// enclosed balconies. Paired AC grilles straddle the central mullion.
function southern(k: Kit, j: number) {
  const { box, jade, ivory, aluminium, charcoal, red } = k;
  const y = first + j * pitch, low = y + .849;
  const divisions = [-9.157, -5.488, -2.192, 1.189, 4.677, 9.111];
  for (let b = 0; b < divisions.length - 1; b++) {
    const a = divisions[b], c = divisions[b + 1], w = c - a - .203;
    const x = (a + c) / 2, seed = j * 11 + b;
    const trim = seed % 8 === 2 ? jade : seed % 11 === 1 ? aluminium : ivory;
    const h = seed % 4 ? 1.607 : 1.775;
    windowBay(k, street, x, low, w, h, w < 3.214 ? 3 : 4, seed, trim, seed % 4 === 1);
    if (j === 0 || (j === 1 && b === 3)) cage(k, street, x, low - .153, w + .145, h + .244);
    if (j === 0 && b % 2) {
      const a = x - w / 2;
      for (let i = 0; i < 6; i++) {
        const u = a + w * i / 6;
        for (const s of both)
          aluminium.strut(street(u, low + (s < 0 ? .076 : h), .479),
            street(u + w / 6, low + (s < 0 ? h : .076), .479), .029);
      }
    }
    if (seed % 9 === 2 || seed % 11 === 6) {
      box(aluminium, street, x, low + .918, .628, w - .061, .045, .047);
      for (const s of both) box(charcoal, street, x + s * (w / 2 - .148), low + .871, .349, .052, .053, .634);
      if (seed % 3 === 2) for (let i = 0; i < 3; i++) {
        const u = x + (i - 1) * .697;
        box([ivory, jade, red][(i + b) % 3], street, u, low + .173 + i * .133, .612, .413, .791 - i * .133, .076);
      }
    }
  }
  for (const [i, u] of [-8.591, -2.751, -1.601, 1.748, 8.436].entries())
    cooler(k, street, u, y + .047, i * 5 + j, 1.086);
  for (const s of both) {
    const f = at(mid + s * 10.733, 10.957);
    windowBay(k, f, 0, low + .061, 1.554, 1.561, 2, j * 13 + s, ivory, j % 8 === 1);
    cooler(k, f, s * .113, y + .041, 5 * j + 7, 1.189);
    if (j === 0) cage(k, f, 0, low - .117, 1.669, 1.766);
  }
}

function flank(k: Kit, j: number, s: number) {
  const { box, charcoal, ivory, aluminium, jade } = k;
  const f = at(mid + s * inner, 0, -s * Math.PI / 2);
  const y = first + j * pitch, low = y + .862;
  const trim = (j + s) % 5 === 2 ? jade : ivory;
  for (const x of [3.568, 4.466]) windowBay(k, f, s * x, low, .537, 1.567, 1, j * 5 + s, ivory);
  windowBay(k, f, -s * 4.169, low, 2.457, 1.624, 3, j * 5 + 2 * s, trim);
  for (const [i, z] of [.466, 8.458].entries()) {
    const face = at(mid + s * (i === 0 ? 12.32 : 12.306), z, -s * Math.PI / 2);
    const w = i === 0 ? 2.982 : 4.078;
    windowBay(k, face, 0, low, w, 1.694, i === 0 ? 3 : 4, 4 * j + i + s, trim, (i + j) % 3 === 2);
    if (j === 0) cage(k, face, 0, low - .139, w + .101, 1.942);
    const side = at(mid + s * 11.623, i === 0 ? -1.168 : 6.105, Math.PI);
    windowBay(k, side, 0, low, 1.031, 1.676, 1, j + 10 * s, trim);
    if ((j + i) % 3 === 1) {
      const raise = low + 1.259;
      for (const t of both)
        aluminium.strut(face(t * .803, raise, .123), face(t * .803, raise + .097, .814), .059);
      aluminium.strut(face(-1.209, raise + .114, .684), face(1.209, raise + .114, .684), .037);
    }
  }
  const end = at(s * 15.659, -7.791, -s * Math.PI / 2);
  windowBay(k, end, 0, low, 1.559, 1.664, 2, j * 3 + s, trim);
  if (j % 4 !== 2) cooler(k, end, .242, y + .047, j + 4);
  if ((j + s) % 5) cooler(k, f, -s * 4.998, y + .026, j + 3);
  if (j % 3 === 1) box(charcoal, end, 0, low + 1.807, .427, 2.033, .109, .872);
}

function crown(k: Kit) {
  const { box, ivory, aluminium, charcoal, paint, tile } = k;
  box(aluminium, frame, mid, roof + .679, 1.939, 21.826, .181, 17.198);
  box(charcoal, frame, 0, roof + .669, -7.764, 30.876, .116, 3.471);
  for (const s of both) {
    const x = mid + s * 10.752;
    box(ivory, frame, x, roof + .725, 2.546, .291, .357, 16.497);
    box(ivory, frame, s * 15.421, roof + .664, -7.836, .245, .32, 3.771);
    box(tile, frame, s * 8.014, roof + .829, -1.583, 1.063, 1.173, 2.148);
    box(ivory, frame, s * 8.014, roof + 1.997, -1.583, 1.346, .192, 2.338);
  }
  for (const [v, w, h] of [[10.797, 24.667, .681], [-9.513, 31.188, .674]])
    box(ivory, frame, v < 0 ? 0 : mid, roof + h, v, w, .344, .317);
  box(paint, frame, .271, roof + .761, -3.354, 11.621, 2.436, 6.042);
  box(tile, frame, .271, roof + 3.181, -3.354, 11.872, .147, 6.374);
  box(ivory, frame, .271, roof + 3.292, -3.354, 11.733, .116, 6.239);
  const overrun = at(.271, -.327);
  for (const x of [-4.113, -.582, 2.979]) {
    box(charcoal, overrun, x, roof + 1.149, .041, 1.817, 1.471, .093);
    for (let i = 0; i < 8; i++) {
      const y = roof + 1.165 + .176 * i;
      sheet(aluminium, overrun, y, y + .113, x - .879, x + .879, .113);
    }
  }
  for (const x of [-3.44, 3.638]) {
    box(aluminium, frame, x, roof + 3.372, -3.714, 2.024, .342, 1.813);
    box(charcoal, frame, x, roof + 3.697, -3.714, 1.852, .074, 1.704);
    for (let j = 0; j < 7; j++) {
      const a = x - .812 + j * .271;
      aluminium.strut(frame(a, roof + 3.769, -4.514), frame(a, roof + 3.769, -2.916), .093);
    }
  }
  for (const v of [1.651, 5.721, 8.643]) {
    aluminium.strut(frame(-9.076, roof + .931, v), frame(9.262, roof + .931, v), .174, 6);
    for (let i = -2; i <= 2; i++) box(tile, frame, i * 4.012, roof + .849, v, .291, .139, .437);
  }
}

export const laobaiduZhendong: ShanghaiSite = {
  key: zhendong.key,
  ways: [zhendong.main, zhendong.west, zhendong.south],
  build(lots, material, font) {
    const site = block('Zhendong Tower', zhendong.anchor, lots, material);
    const plan = site.outline(zhendong.main);
    if (plan.length !== corners.length || site.outline(zhendong.west).length !== 6 ||
      corners.some(([x, z], i) => length(plan[i], planPoint(frame, x, z)) > .103))
      throw Error('Recheck the tower and west range at Lane 1466');
    const k = palette(site, font);
    elevations(k);
    for (let j = 0; j < 19; j++) {
      landing(k, j);
      southern(k, j);
      for (const s of both) flank(k, j, s);
    }
    for (const x of [-5.421, -2.214, 1.113, 4.607]) rainPipe(k, street, x, .172, first);
    for (const x of [-14.945, -4.526, 4.511, 14.699]) rainPipe(k, back, x, .189, first);
    crown(k);
    court(k);
    return k.done();
  },
};
