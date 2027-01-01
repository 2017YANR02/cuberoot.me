import type { Font } from 'three/addons/loaders/FontLoader.js';
import { atSurvey, spanFrame } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription, type Palette, type Site } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import {
  first, gate, gatePosts, gateTracks, origin, pitch, plinth, stairLength, stairs,
} from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { localFace, type Plan } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';

// The first landing is over the porte cochère, with flights above.
// https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-02-wm.jpg
export function fireEscape(m: Palette, plan: Plan) {
  const b = stairs(plan), f = localFace(...b.centre, b.angle);
  const end = stairLength / 2, run = end - 1.43, depth = b.d;
  for (const s of both) {
    const u = s * (end - .1);
    box(m.steel, u, (plinth + .985) / 2, depth - .117, .196, plinth + 1.278, .204, f);
    box(m.dark, u, .36, depth - .117, .238, .774, .263, f);
  }
  for (let j = 0; j <= 5; j++) {
    const y = first + j * pitch;
    for (const s of both) {
      const x = s * ((run + end) / 2);
      box(m.steel, x, y - .097, depth / 2, end - run, .193, depth, f);
      m.dark.strut(f(end * s, y - .089, .027), f((run + .184) * s, y - .738, depth - .137), .093);
      panel(m.dark, x, y + 1.127, .083, 1.054, 2.282, f);
      panel(m.steel, x, y + 1.124, .098, .928, 2.182, f);
      panel(m.glass, x, y + 1.571, .129, .673, .777, f);
      box(m.pale, x + .327, y + 1.047, .139, .146, .049, .071, f);
      for (const v of [0, .569, 1.068]) {
        const y0 = y + v;
        m.steel.strut(f(s * run, y0, depth - .065), f(s * end, y0, depth - .065), .052);
        m.steel.strut(f(s * end, y0, depth - .061), f(s * end, y0, 0), .054);
      }
      for (let t = 0; t < 8; t++) {
        const z = depth * (t + .37) / 8;
        m.steel.strut(f(s * end, y, z), f(s * end, y + 1.063, z), .033);
      }
      for (let t = 0; t < 5; t++)
        panel(m.steel, x + .297 * (t - 2), y + .533, depth - .062, .033, 1.075, f);
    }
    if (j === 5) break;
    const s = j % 2 ? -1 : 1;
    const n = 21, x = (i: number) => (2 * i / n - 1) * run * s;
    for (let i = 0; i < n; i++) {
      const yi = y + pitch * (i + .48) / n;
      box(m.steel, x(i + .5), yi, depth / 2, run * 2 / n + .023, .057, depth - .134, f);
      if (i % 2) m.steel.strut(f(x(i + .5), yi, depth - .085), f(x(i + .5), yi + 1.089, depth - .085), .038);
    }
    for (const z of [.146, depth - .113])
      m.dark.strut(f(x(0), y - .108, z), f(x(n), y + pitch - .108, z), .096, 4, .201);
    for (const z of [.167, depth - .085]) {
      for (const h of [.533, 1.076])
        m.steel.strut(f(x(0), y + h, z), f(x(n), y + pitch + h, z), .078);
      // A landing is shared by both flights. Attach the posts once.
      for (const i of j === 0 ? [0, n] : [n])
        m.steel.strut(f(x(i), y + pitch * i / n - .057, z), f(x(i), y + pitch * i / n + 1.106, z), .079);
    }
  }
}

export function compound(k: Site, m: Palette, font: Font, base: Plan, hotel: Plan) {
  const f = localFace(gate.centre[0] - origin[0], gate.centre[1] - origin[1], gate.angle);
  for (const [i, x] of gatePosts.entries()) {
    const h = gate.h;
    box(m.warm, x, h * .5, 0, .693, h, gate.d, f);
    for (const [y, w, d] of [[.267, .755, .422], [h - .104, .728, .066], [h, .821, .166]])
      box(m.dark, x, y, 0, w, d, w + .081, f);
    panel(m.pale, x, 1.524, .406, .444, 1.846, f);
    const title = i === 2 ? '长江上海航道处' : i === 1 ? '中复大楼' : i === 3 ? '中国海事' : '';
    if (!title) {
      panel(m.accent, x, 1.882, .431, .513, .381, f);
      inscription(k, f, font, '248号', [x, 1.882, .448], .463, .201, m.pale);
    } else {
      const txt = i === 2 && !font.data.glyphs['处']?.o ? '上海航道' : title;
      for (const [j, c] of [...txt].entries()) {
        const y = 1.535 + ((txt.length - 1) / 2 - j) * (1.573 / txt.length);
        inscription(k, f, font, c, [x, y, .427], .191, .193, m.dark);
      }
    }
    if (!i || i === 3) box(m.light, x, h + .13, 0, .297, .117, .315, f);
  }
  for (const [u, w] of gateTracks) {
    const n = Math.ceil(w / .364);
    box(m.dark, u, .186, 0, w, .133, .22, f);
    for (let j = 0; j < n; j++) {
      const x = u + (j / n - .5) * w;
      box(m.steel, x, .89, 0, .067, 1.456, .243, f);
      box(m.pale, x, 1.478, .142, .089, .173, .063, f);
      for (const s of both) {
        m.steel.strut(f(x, .248, s * .096), f(x + w / n, 1.215, s * .096), .041);
        m.steel.strut(f(x, 1.215, s * .096), f(x + w / n, .248, s * .096), .044);
      }
    }
  }
  for (const s of both) {
    const [x, z] = atSurvey(gate, s * 5.34, 0);
    const endpoint = s > 0 ? hotel[3] : base[6];
    const b = spanFrame([x - origin[0], z - origin[1]], endpoint, .291, 1.642);
    const lane = turn(localFace(...b.centre, b.angle), 0, 0, s > 0 ? 0 : Math.PI);
    box(m.warm, 0, b.h / 2, 0, b.w, b.h, b.d, lane);
    box(m.steel, 0, b.h, 0, b.w, .108, b.d + .117, lane);
  }
}
