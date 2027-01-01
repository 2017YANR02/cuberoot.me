import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  beamGap, board, closed, gateKey, gatePost, kiosk, podium,
} from './space-shanghai-banks31-dongjiadu-shenjiang-court-plan';
import { datum, residenceWays } from './space-shanghai-banks31-dongjiadu-shenjiang-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, localFace, sides, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, loft, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function paint({ g, finish }: ReturnType<typeof block>) {
  const batch = (m: Material) => new Members(g, m);
  return {
    tile: batch(exteriorFinish(finish('Chestnut tile', 0x837467, .063, .72, .078), 'cladding')),
    pale: batch(exteriorFinish(finish('Light ash', 0xc7c6bd, .038, .673, .096), 'cladding')),
    white: batch(finish('Ivory paint', 0xddd9cf, .153, .624, .076)),
    steel: batch(finish('Weathered steel', 0x8f9592, .437, .347, .126)),
    letters: batch(finish('Raised letters', 0xeee7d7, .493, .291, .32)),
    dark: batch(finish('Enamel', 0x343840, .419, .417, .075)),
    jade: batch(finish('Polished green stone', 0x475950, .235, .376, .096)),
    amber: batch(finish('Buff stone', 0xcda875, .139, .545, .163)),
    glass: batch(curtain(finish('Service glazing', 0x5b696f, .316, .231, .001), 'entrance')),
    zinc: batch(finish('Seamed green roof', 0x78947d, .34, .537, .059)),
    teal: batch(finish('Gate canopy', 0x326864, .27, .372, .068)),
    light: batch(finish('Gate lights', 0xffddac, .072, .362, 1.394)),
  };
}
type Paint = ReturnType<typeof paint>;
type Site = ReturnType<typeof block>;
const project = ([x, z]: Point): Point => [x - datum[0], z - datum[1]];
const face = ({ centre, angle }: Survey) => localFace(...project(centre), angle);

// A green oval canopy projects over the watch booth, with the address
// on the front wall. Leave the folding barrier stacked against it.
// https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780961918_000/1400x1050.jpg
function sentry(k: Site, m: Paint, font: Font) {
  const f = face(kiosk), { w, d, h } = kiosk;
  box(m.pale, 0, h / 2 - .138, 0, w, h + .276, d, f);
  box(m.dark, 0, .178, 0, w + .094, .476, d + .125, f);
  const end = turn(f, -w * .5, 0, Math.PI / 2);
  sheet(m.glass, end, .926, 2.479, -d * .462, d * .462, .061, 0, 0, 4, 1);
  for (const y of [.893, 2.517]) box(m.steel, 0, y, .091, d, .092, .214, end);
  const awning: Point[] = Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    return [2.693 * Math.sin(a), -1.778 * Math.cos(a)];
  });
  loft(m.teal, f, -.314, .048, awning, [[h - .073, .958], [h + .081, 1], [h + .18, .928], [h + .218, .864]]);
  loft(m.steel, f, -.314, .048, awning, [[h + .053, .997], [h + .083, 1.003]]);
  for (let i = -1; i <= 1; i++) box(m.light, .863 * i, h - .098, d / 2 + .131, .226, .055, .071, f);
  printSign(k.g, f, font, '白渡路188弄', [0, 1.964, d * .5 + .037], 2.038, .291, m.jade.material);
  const r = face(closed);
  for (const s of both) {
    for (let i = -3; i < 3; i++) {
      const x = closed.w * i / 6.4, next = x + closed.w / 6.4, z = s * .179;
      const u = (t: number, y: number) => r(t, y, z);
      m.steel.strut(u(x, .051), u(x, 1.529), .061);
      m.dark.strut(u(x, .193), u(next, 1.448), .039);
      m.dark.strut(u(next, .193), u(x, 1.448), .039);
    }
  }
  box(m.dark, -.426, .799, 0, .169, 1.544, .452, r);
  box(m.steel, .478, .781, 0, .079, 1.507, .424, r);
  box(m.amber, -.426, 1.274, .238, .055, .297, .017, r);
}

function inscription(k: Site, m: Paint, font: Font) {
  const f = face(board), { w, d, h } = board;
  box(m.amber, 0, 1.052, 0, w, h + .327, d, f);
  box(m.dark, 0, .158, .039, w + .125, .412, d + .144, f);
  box(m.jade, 0, 1.389, .361, w - 1.123, 1.374, .121, f);
  box(m.pale, -2.589, h + .126, -.194, 2.149, .359, .382, f);
  box(m.teal, -2.613, h + .123, .009, 1.874, .266, .042, f);
  printSign(k.g, f, font, '申江新苑', [0, 1.375, .465], 5.502, .738, m.letters.material);
  printSign(k.g, f, font, '白渡路188弄', [-2.612, h + .122, .048], 1.354, .172, m.letters.material);
  for (let j = -2; j <= 2; j++)
    box(m.pale, w * .194 * j, .086, 1.1, w * .186, .283, .271, f);
}

function opening(m: Paint, f: Face, w: number, h: number) {
  sheet(m.glass, f, .225, h + .225, -w / 2, w / 2, .064, 0, 0, 4, 1);
  for (let i = -2; i <= 2; i++)
    box(m.steel, w * i / 4, .212 + h / 2, .103, .079, h + .168, .121, f);
  for (const y of [.209, h + .256])
    box(m.dark, 0, y, .094, w + .141, .121, .239, f);
}

function lofts(k: Site, m: Paint, b: Survey, n: number) {
  const { w, h, d } = b, f = face(b), points = bayRect(b).map(project);
  k.g.extrude({ points }, -.393, h + .393, m.tile.material);
  sides(points, (a, q, i, length) => {
    const r = front(a, q);
    box(m.tile, 0, h + .112, -.103, length + .064, .43, .227, r);
    box(m.steel, 0, h + .366, -.074, length + .14, .119, .28, r);
    box(m.dark, 0, .126, .029, length + .043, .309, .182, r);
    if (i === 3) {
      // Blank street wall except for the panes next to the opening.
      const x = (n ? -1 : 1) * (length / 2 - 3.784);
      opening(m, turn(r, x, 0, 0), 6.336, 3.764);
      box(m.pale, x, 4.176, .161, 7.073, .207, .527, r);
      const pipe = x - Math.sign(x) * 3.872;
      m.white.strut(r(pipe, .248, .171), r(pipe, h, .171), .133, 6);
      for (let j = 0; j < 5; j++) box(m.steel, pipe, .861 + j * 2.874, .116, .152, .062, .282, r);
      const joints = Math.ceil(length / 7.417);
      for (let j = 1; j < joints; j++) {
        const u = (j / joints - .5) * length;
        const low = Math.abs(u - x) < 3.714 ? 4.317 : .278;
        panel(m.dark, u, (low + h) * .5, .016, .023, h - low, r);
      }
      return;
    }
    const divisions = Math.max(3, Math.floor(length / 5.211));
    const bay = length / divisions;
    for (let j = 0; j < divisions; j++) {
      const x = (j + .5) * bay - length / 2;
      const p = turn(r, x, 0, 0);
      if (i === 1 && (j === 0 || j === divisions - 1)) {
        opening(m, p, bay * .818, 3.626);
        box(m.tile, 0, 4.131, .711, bay - .083, .266, 1.567, p);
        for (const s of both) {
          box(m.light, s * .926, 3.974, 1.24, .274, .066, .124, p);
          m.steel.strut(p(s * 1.63, 4.129, 1.395), p(s * 1.63, 5.039, .038), .077);
        }
      } else if (j % 2) {
        box(m.dark, 0, 1.597, .062, 2.763, 3.354, .157, p);
        for (let t = -1; t <= 1; t++) {
          box(m.steel, t * .906, 1.628, .163, .854, 3.204, .106, p);
          panel(m.dark, t * .906, 2.271, .244, .762, .772, p);
        }
      }
      for (const y of [5.879, 10.041]) {
        const size = bay * .677;
        const x = size / 2;
        sheet(m.glass, p, y, y + 1.512, -x, x, .069, 0, 0, 4, 1);
        for (const s of both) panel(m.white, s * x, y + .763, .124, .069, 1.586, p);
        box(m.pale, 0, y, .101, size + .11, .097, .244, p);
      }
    }
    for (const s of both) {
      const x = s * (length * .5 - .281);
      m.white.strut(r(x, .175, .191), r(x, h, .191), .099, 6);
      for (let j = 0; j < 4; j++)
        box(m.steel, x, .628 + 3.672 * j, .124, .118, .075, .271, r);
    }
  });
  box(m.zinc, 0, h + .066, 0, w - .651, .171, d - .742, f);
  for (let j = -10; j <= 10; j++)
    box(m.jade, j * .836, h + .189, 0, .043, .083, d - .907, f);
}

function pergola(m: Paint) {
  const { w, d, h } = beamGap, r = face(beamGap);
  box(m.tile, 0, h / 2 - .091, 0, gatePost.w, h + .205, gatePost.d, face(gatePost));
  for (const s of both) box(m.tile, s * (w / 2 - .327), h - .32, 0, .538, .872, d + .172, r);
  for (let j = -2; j <= 2; j++) box(m.white, j * 3.297, h - .262, 0, .389, .572, d + .184, r);
}

export const shenjiangGate: ShanghaiSite = {
  key: gateKey, ways: [], requires: residenceWays,
  build(lots, material, font) {
    const k = block('Shenjiang entrance', datum, lots, material);
    const m = paint(k);
    sentry(k, m, font);
    inscription(k, m, font);
    podium.forEach((b, i) => lofts(k, m, b, i));
    pergola(m);
    for (const batch of Object.values(m)) batch.flush();
    return k.group();
  },
};
