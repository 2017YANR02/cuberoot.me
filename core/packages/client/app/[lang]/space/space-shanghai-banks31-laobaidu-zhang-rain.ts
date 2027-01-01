import { windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { rainCourt } from './space-shanghai-banks31-laobaidu-zhang-rain-court';
import { both, rainKit, type RainKit } from './space-shanghai-banks31-laobaidu-zhang-rain-kit';
import { zhangRain } from './space-shanghai-banks31-laobaidu-zhang-rain-plan';
import { block, length, planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Puming 992, beside the recessed southeast corner of JW Marriott.
// Public exterior, three roof levels measured by comparison with
// the 33.6 m x 35.1 m plan visible in the hotel aerial.
// https://9170137.s21i.faiusr.com/2/5/ABUIABACGAAggc-SsAYogN-G0wEw6Ac48AU.jpg
const { anchor, way, key, w, d, hall, front, returnEnd, porch, arcade, stair } = zhangRain;
const east = -Math.PI / 2, high = 13.414, middle = 11.576, low = 6.817;
const joint = 14.997, bend = 12.52;

function shell(k: RainKit) {
  const { frame, at, box, ivory, paint, aluminium, paving, charcoal, pane } = k;
  const x = (hall + joint) / 2, y = (joint + front) / 2;
  box(paint, frame, x, -.383, d / 2, joint - hall, high + .364, d);
  box(ivory, frame, y, -.378, d / 2, front - joint + .012, low + .371, d - .022);
  box(paint, frame, y, low - .118, (d + bend) / 2, front - joint + .011, middle - low + .128, d - bend);
  box(ivory, frame, (front + w) / 2, -.381, returnEnd / 2, w - front + .019, low + .128, returnEnd);
  box(paving, frame, (w + hall) / 2, -.337, returnEnd / 2, w - hall + .193, .969, returnEnd + .193);
  for (const s of both) {
    const f = s < 0 ? at(0, 0, Math.PI) : at(0, d);
    box(paving, f, s * (hall + front) / 2, -.362, .052, front - hall + .129, .946, .187);
    for (const u of [hall + .316, joint - .245, front - .33]) {
      const h = u > joint ? s > 0 ? middle : low : high;
      box(aluminium, f, s * u, .54, .109, .119, h - .741, .178);
      const n = Math.ceil(h / 3.53);
      for (let i = 0; i < n; i++) box(charcoal, f, s * u, 1.349 + i * 3.084, .176, .187, .063, .086);
    }
    windowBay(k, f, s * 9.97, 5.583, 2.074, 1.091, 3, 5 * s + 7, charcoal);
  }
  windowBay(k, at(w, 0, east), -2.387, 1.894, 1.627, 1.497, 2, 22, charcoal);
  const left = at(joint, 0, east);
  for (const v of [2.786, 7.774]) windowBay(k, left, -v, 7.42, 2.229, 1.572, 3, 5 + v, charcoal, true);
  const upper = at(front, 0, east);
  for (let i = 0; i < 4; i++) {
    const v = [15.179, 19.844, 24.812, 28.571][i], width = i === 3 ? 1.671 : 2.189;
    windowBay(k, upper, -v, 7.793, width, 1.993, 3, i + 11, charcoal, true);
    box(ivory, upper, -v, 9.891, .128, width + .314, .103, .376);
  }
  windowBay(k, at(21.256, d), 0, 7.919, 2.244, 1.751, 3, 24, charcoal, true);
  const entry = at(front, 0, east);
  for (let i = 0; i < 4; i++) {
    const a = porch[i] + .512, b = porch[i + 1] - .512;
    const x = -(a + b) / 2, gap = b - a, panes = i === 3 ? 3 : 6;
    box(charcoal, entry, x, .093, .046, gap, 5.133, .211);
    for (let j = 0; j < panes; j++) {
      const u = -b + gap * j / panes;
      for (const [lo, hi] of [[.334, 3.279], [3.421, 5.04]])
        sheet(pane, entry, lo, hi, u + .047, u + gap / panes - .047, .167, j + i, 0, j + i + 1, 1);
      box(aluminium, entry, u, .16, .178, .071, 4.997, .119);
    }
    box(aluminium, entry, x, 3.286, .182, gap, .121, .164);
    box(paint, entry, x, 5.196, .169, gap + .321, .26, .519);
    for (const s of both) box(aluminium, entry, x + s * .151, .856, .271, .051, 1.046, .07);
  }
}

function colonnade(k: RainKit) {
  const { frame, at, box, ivory, paint, aluminium, charcoal, lamp } = k;
  const x = (front + w) / 2;
  box(ivory, frame, x, low - .864, d / 2, w - front + .172, .838, d + .037);
  box(aluminium, frame, x, low - .047, d / 2, w - front + .201, .115, d + .104);
  box(k.paving, frame, x, low + .057, d / 2, w - front - .132, .049, d - .217);
  for (const v of porch) {
    box(ivory, frame, w - .458, -.382, v, .774, low - .438, .736);
    box(paint, frame, w - .458, -.361, v, .828, .864, .762);
    box(paint, frame, x, low - 1.173, v, w - front - .278, .352, .646);
    box(aluminium, frame, w - .458, low - 1.012, v, .858, .214, .804);
  }
  for (let i = 0; i < 4; i++) {
    const v = (porch[i] + porch[i + 1]) / 2;
    for (const s of both) {
      const u = x + s * 1.897;
      box(charcoal, frame, u, low - .981, v, .274, .124, 1.73);
      box(lamp, frame, u, low - 1.01, v, .199, .061, 1.61);
    }
  }
  const back = at(hall, 0, -east);
  for (let i = 0; i < arcade.length; i++) {
    const v = arcade[i];
    box(paint, frame, .212, -.38, v, .361, high + .378, .358);
    for (const level of [5.226, high - .382])
      box(ivory, frame, hall / 2, level, v, hall, .375, .351);
    if (i > 0 && i % 2 === 1)
      windowBay(k, back, (arcade[i - 1] + v) / 2, 1.618, 2.387, 2.553, 3, i, charcoal, true);
  }
  for (const level of [5.226, high - .382])
    box(paint, frame, .226, level, d / 2, .353, .376, d - .017);
}

function stairs(k: RainKit) {
  const { at, box, frame, aluminium, charcoal, paint, pane } = k;
  const [l, b, r, t] = stair;
  const x = (l + r) / 2, z = (b + t) / 2, h = 4.296;
  box(charcoal, frame, x, h - .277, z, 3.541, .277, t - b);
  for (const s of both) {
    const end = s < 0 ? l : r;
    const n = 24, q = (r - l - 3.541) / 2, rise = (h - .071) / n;
    for (let i = 0; i < n; i++) {
      const u = end - s * (i + .5) * q / n, top = .071 + (i + 1) * rise;
      box(aluminium, frame, u, top - rise - .121, z, q / n + .016, rise + .118, t - b - .114);
      box(charcoal, frame, u, top - .019, z, q / n + .045, .046, t - b - .076);
      for (const v of [b + .106, t - .093]) {
        if (i % 4 === 0 || i === n - 1) box(aluminium, frame, u, top, v, .074, 1.085, .078);
      }
    }
    for (const v of [b + .106, t - .093]) {
      const q0 = frame(end, -.227, v), q1 = frame(x + s * 1.778, h - .216, v);
      charcoal.strut(q0, q1, .208, 4, .193);
      for (const y of [.588, 1.063]) aluminium.strut(frame(end, .162 + y, v), frame(x + s * 1.778, h + .107 + y, v), .067);
    }
    const heel = (v: number) => frame(end, -.218, v);
    const tip = (v: number) => frame(x + s * 1.771, h - .246, v);
    const inner = b + .112, outer = t - .107;
    const face = [heel(inner), tip(inner), tip(outer), heel(outer)];
    if (s < 0) face.reverse();
    charcoal.quad(face[0], face[1], face[2], face[3]);
    aluminium.quad(face[3], face[2], face[1], face[0]);
    box(charcoal, frame, x + s * 1.563, -.366, t - .134, .213, h + .318, .224);
    box(aluminium, frame, x + s * 1.545, h, t - .093, .077, 1.174, .076);
  }
  for (const y of [.695, 1.17]) box(aluminium, frame, x, h + y, t - .094, 3.591, .067, .072);
  const f = at(x, d);
  for (const y of [.055, h]) {
    box(charcoal, f, 0, y, .043, 2.548, 2.937, .168);
    sheet(pane, f, y + .266, y + 2.746, -1.186, 1.186, .165, 0, 0, 2, 1);
    box(aluminium, f, 0, y, .181, .083, 2.873, .086);
    box(paint, f, 0, y + 3.032, .413, 3.208, .216, 1.002);
  }
}

function garden(k: RainKit, a: number, b: number, y: number, phase: number) {
  const { box, lawn, charcoal, aluminium, frame } = k;
  const x = (joint + front) / 2, width = front - joint, z = (a + b) / 2;
  box(lawn, frame, x, y, z, width - .431, .201, b - a - .526);
  // Preserve the curved roof path when the exporter removes thin trim.
  const sections = Math.floor((b - a - .37) / 1.162);
  for (let i = 0; i < sections; i++) {
    const a0 = i / sections, a1 = (i + 1) / sections;
    const point = (p: number, s: number) => frame(x + 1.351 * Math.sin(6.287 * p + phase) + s,
      y + .219, a + .185 + p * (b - a - .37));
    charcoal.quad(point(a0, -.684), point(a1, -.684), point(a1, .684), point(a0, .684), 0, i, 1, i + 1);
  }
  for (const v of [a + .131, b - .131]) box(aluminium, frame, x, y + .029, v, width - .164, .212, .186);
  const n = Math.ceil((b - a) / 1.871);
  for (let i = 0; i <= n; i++) {
    const v = a + .121 + (b - a - .242) * i / n;
    box(aluminium, frame, front - .132, y + .086, v, .062, .944, .062);
  }
  for (const h of [.219, .612, 1.006])
    box(aluminium, frame, front - .132, y + h, z, .071, .064, b - a - .178);
}

function roofs(k: RainKit) {
  const { box, frame, ivory, paint, charcoal, aluminium, skylight } = k;
  const x = (hall + joint) / 2;
  box(k.paving, frame, x, high - .044, d / 2, joint - hall + .144, .111, d + .104);
  for (const u of [hall, joint]) box(aluminium, frame, u, high + .021, d / 2, .176, .141, d + .221);
  for (const v of [0, d]) box(aluminium, frame, x, high + .017, v, joint - hall - .111, .142, .21);
  for (let i = 1; i < 6; i++)
    box(paint, frame, x, high + .064, d * i / 6, joint - hall - .241, .023, .057);
  box(ivory, frame, hall + 1.117, high + .05, 14.633, 1.691, 2.973, 2.207);
  box(charcoal, frame, hall + 1.117, high + 2.965, 14.633, 1.759, .391, 2.247);
  for (let j = 0; j < 3; j++)
    box(aluminium, frame, hall + 1.117, high + 3.006 + j * .132, 14.633, 1.8, .065, 2.303);
  box(ivory, frame, hall + 1.117, high + 3.331, 14.633, 1.924, .117, 2.367);
  garden(k, .047, bend - .079, low - .016, 2.283);
  garden(k, bend + .054, d - .064, middle + .013, .489);
  for (const s of both) {
    for (const mid of [6.091, 26.477]) {
      const z = mid + s * 2.097;
      const x = (w + front) / 2;
      box(charcoal, frame, x, low + .088, z, 4.123, .157, 3.918);
      box(skylight, frame, x, low + .236, z, 3.954, .095, 3.787);
      for (let j = -2; j <= 2; j++) {
        const u = x + .943 * j;
        box(aluminium, frame, u, low + .322, z, .063, .067, 3.823);
      }
    }
    const z = d - 2.818 + s * .998;
    for (let i = 0; i < 2; i++) {
      const x = joint + 1.61 + i * 2.311;
      box(paint, frame, x, middle + .187, z, 2.137, .378, 1.817);
      box(aluminium, frame, x, middle + .551, z, 2.186, .139, 1.846);
      box(ivory, frame, x, middle + .683, z, 2.197, .113, 1.855);
    }
  }
}

export const laobaiduZhangRain: ShanghaiSite = {
  key, ways: [way],
  build(lots, material) {
    const site = block('Zhangjiabang Puming 992', anchor, lots, material);
    const k = rainKit(site), edge = site.outline(way);
    if (edge.length !== 4 || length(edge[0], [0, 0]) > .068 ||
      length(edge[2], planPoint(k.frame, w, d)) > .068) throw Error('Recheck the Zhangjiabang roof garden');
    shell(k);
    colonnade(k);
    stairs(k);
    roofs(k);
    rainCourt(k);
    return k.done();
  },
};
