import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { digit } from './space-shanghai-banks31-laobaidu-glyphs';
import { fixtures } from './space-shanghai-banks31-laobaidu-pudian-club-lane';
import { activity } from './space-shanghai-banks31-laobaidu-pudian-club-plan';
import { courtyard } from './space-shanghai-banks31-laobaidu-pudian-club-yard';
import { signBacking } from './space-shanghai-banks31-laobaidu-signs';
import { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { both, laneKit, right, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import { block, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const { key, requires, anchor, heading, main, west, hall } = activity;

// The residents' pavilion faces the small internal parking area. The
// street photograph reads 张家浜居民活动室, not the district office name.
// https://oss.gooood.cn/uploads/2023/10/033-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x1440.jpg
// https://www.pudong.gov.cn/zwgk/azt_sbxx/2025/51/337446.html
function door(k: LaneKit, f: Face, width: number) {
  const { box, charcoal, ivory, aluminium, pane } = k;
  box(charcoal, f, 0, .123, .067, width + .189, 2.598, .168);
  sheet(pane, f, .225, 2.587, -width / 2, width / 2, .166, 0, 0, 3, 1);
  for (const s of both) {
    box(ivory, f, width / 2 * s, .113, .189, .079, 2.633, .099);
    box(aluminium, f, s * .154, .912, .26, .044, .698, .059);
  }
  box(ivory, f, 0, .186, .182, .083, 2.426, .085);
  for (const y of [.217, 2.206, 2.573]) box(ivory, f, 0, y, .184, width + .019, .063, .079);
  box(k.stone, f, 0, -.366, .231, width + .533, .567, .553);
  box(k.bulb, f, 0, 2.648, .216, .82, .044, .083);
}

function pavilion(k: LaneKit, font: Font) {
  const { at, frame, box, ivory, paint, charcoal, enamel, aluminium } = k;
  const [l, a, r, b] = hall, w = r - l, d = b - a, x = (l + r) / 2, z = (a + b) / 2;
  const side = at(l, z, -right);
  box(paint, frame, x, -.38, z, w, 4.124, d);
  box(charcoal, frame, x, 3.744, z, w + .143, .123, d + .239);
  box(ivory, frame, x, 3.811, z, w + .271, .115, d + .286);
  box(paint, frame, x, 3.922, z, w - .216, .339, d - .223);
  box(charcoal, frame, x, 4.254, z, w - .538, .048, d - .627);
  windowBay(k, at(x, b), 0, 1.026, 2.597, 1.729, 4, 2, ivory, true);
  door(k, at(l, z + 1.247, -right), 1.763);
  windowBay(k, side, -1.629, .926, 2.111, 1.747, 3, 2, ivory, true);
  cage(k, side, -1.629, .882, 2.174, 1.825);
  box(enamel, side, 2.501, 1.827, .104, .441, .264, .151);
  for (const [i, n] of [2, 7].entries()) digit(ivory, side, n, 2.427 + .145 * i, 1.957, .189, .182);
  box(ivory, side, 0, 3.052, .512, d + .144, .192, 1.137);
  signBacking(enamel, side, .013, 3.734, 1.082, d + .169, 1.021, .191);
  for (const v of [3.276, 3.356, 4.073, 4.164])
    sheet(aluminium, side, v, v + .033, -d / 2, d / 2, 1.107);
  printSign(k.site.g, side, font, '张家浜居民活动室', [.196, 3.729, 1.135], 6.262, .551, ivory.material);
  for (const s of both) {
    box(aluminium, side, 3.439 * s, 3.963, .528, .091, .113, .923);
    box(aluminium, side, 3.439 * s, 2.92, .453, .098, .109, .89);
  }
}

function hood(k: LaneKit) {
  const { at, charcoal, enamel, box } = k;
  const f = at(24.058, main[3]), width = 5.306;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * i / 18, b = Math.PI * (i + 1) / 18;
    const y = 2.762 + 1.453 * Math.cos(a), h = 2.762 + 1.453 * Math.cos(b);
    const d = 2.761 * Math.sin(a), e = 2.761 * Math.sin(b);
    enamel.quad(f(-width / 2, y, d), f(-width / 2, h, e), f(width / 2, h, e), f(width / 2, y, d));
    enamel.quad(f(-width / 2, y - .036, d), f(width / 2, y - .036, d), f(width / 2, h - .036, e), f(-width / 2, h - .036, e));
    for (let j = 0; j <= 4; j++) {
      const x = width * (j / 4 - .5);
      charcoal.strut(f(x, y, d), f(x, h, e), .057);
    }
  }
  box(charcoal, f, 0, 2.729, 2.757, width + .074, .108, .092);
  for (const s of both) charcoal.strut(f(s * width / 2, 2.746, 2.721), f(s * width / 2, 2.41, .043), .054);
}

function lowWing(k: LaneKit) {
  const { box, at, frame, paint, ivory, charcoal, aluminium, terracotta, slab } = k;
  const [l, a, r, b] = main, w = r - l, x = (l + r) / 2, d = b - a;
  box(paint, frame, x, -.382, (a + b) / 2, w, 7.989, d);
  box(charcoal, frame, x, 7.601, (a + b) / 2, w + .116, .274, d + .112);
  slab(paint, west, -.381, 7.11);
  slab(terracotta, west, 7.11, 7.322);
  box(paint, frame, 2.698, 7.298, 2.196, 4.129, 2.316, 3.567);
  box(terracotta, frame, 2.698, 9.594, 2.196, 4.426, .222, 3.768);
  windowBay(k, at(2.698, 3.987), 0, 8.127, 1.706, 1.042, 2, 14, ivory);
  box(charcoal, frame, 2.617, 7.336, 5.667, 3.148, .37, .946);
  for (let i = 0; i < 3; i++) box(ivory, frame, 11.517 + 2.467 * i, 7.863, 4.781, 1.883, .206, 1.052);
  for (const s of both) {
    box(aluminium, frame, x, 7.831, (a + b) / 2 + s * (d / 2 - .08), w + .191, .157, .173);
    box(aluminium, frame, x + s * (w / 2 - .08), 7.831, (a + b) / 2, .173, .157, d + .12);
  }
  const left = at(5.138, 7.51), front = at(x, b);
  for (let i = 0; i < 2; i++) {
    const y = .89 + i * 3.448;
    for (let j = 0; j < 4; j++) {
      const u = (j - 1.5) * 2.396;
      windowBay(k, left, u, y, 1.79, 1.889, 2, i * 4 + j, ivory, true);
      if (!i) cage(k, left, u, y - .087, 1.863, 2.041);
    }
    windowBay(k, at(.198, 4.216, Math.atan2(7.397, -.137)), 0, y, 4.687, 1.9, 6, i + 3, ivory, true);
    for (let j = 0; j < 7; j++) {
      const u = (j - 3) * w / 7;
      windowBay(k, at(x, a, Math.PI), u, y + .117, 1.986, 1.731, 3, 12 + i + j, ivory);
      if (j === 5 && !i) door(k, at(x + u, b), 1.936);
      else windowBay(k, front, u, y, 2.289, 1.957, 3, 12 + i + j, ivory, true);
      if (j % 3 === 1) cooler(k, at(x, a, Math.PI), u, y - .887, i + j);
    }
    for (const [f, width] of [[front, w], [left, 9.996]] as const) {
      box(ivory, f, 0, y + 2.547, .066, width + .076, .19, .211);
      box(aluminium, f, 0, y + 2.715, .071, width + .036, .055, .225);
    }
  }
  for (const u of [-8.814, 1.08, 7.934]) box(aluminium, front, u, .137, .158, .127, 7.495, .118);
  hood(k);
}

export const pudianClub: ShanghaiSite = {
  key, ways: [], requires,
  build(lots, material, font) {
    const k = laneKit(block('Zhangjiabang activity hall', anchor, lots, material), heading, 'club');
    lowWing(k);
    pavilion(k, font);
    fixtures(k, font);
    courtyard(k);
    return k.done();
  },
};
