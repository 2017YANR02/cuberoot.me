import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, type Face, type Plan } from './space-shanghai-block';
import { both, circle, each, ground, rect, type Studio } from './space-bund-union-craft';

function arch(x: number, y: number, r: number, h: number, steps = 12): Plan {
  return each(steps + 1).map(i => [x - r * Math.cos(i * Math.PI / steps), y + h * Math.sin(i * Math.PI / steps)]);
}

export function apartment({ g, m, box, slab, rod, lathe }: Studio, font: Font) {
  const x = 22.114, z = -14.641, w = 8.617;
  const f = localFace(x, z, Math.PI);
  const rear = localFace(x, -4.785, 0);
  box(f, 0, 9.214, -2.364, 2 * w, 18.412, 4.157, m.rust);
  box(f, 0, 9.211, -7.09, 13.37, 18.405, 5.514, m.red);
  const levels = [1.16, 4.64, 8.836, 12.732, 16.034];
  const heights = [1.859, 2.099, 2.318, 1.464, 1.139];
  const openings: Plan[] = [];
  function sash(face: Face, u: number, row: number, r: number, center = false, simple = false) {
    const base = levels[row] + (center && row === 1 ? .231 : 0), h = heights[row] - (center && row === 1 ? .294 : 0);
    const y = base + h * .5, top = base + h, round = row === 4 && !center;
    const glass = (Math.round(Math.abs(u) * 13) + row + (u > 0 ? 1 : 0)) % 3 ? m.window : m.shades;
    const q: Plan = round ? [[u - r, base], ...arch(u, top, r, .567), [u + r, base]] : rect(u, r, base, top);
    const d = simple ? .076 : -.171;
    if (!simple) openings.push(q);
    slab(face, q, d - .028, .041, glass);
    for (const s of both) {
      box(face, u + s * (r + .057), y, .011, .124, h + .138, .134, m.base);
      box(face, u + s * (r - .036), y, d + .044, .064, h + .036, .104, m.frame);
    }
    box(face, u, base - .069, .064, 2 * r + .433, .139, .291, m.stone);
    box(face, u, base - .155, .038, 2 * r + .215, .066, .173, m.base);
    const n = r > .54 ? 4 : 2;
    for (const j of each(n - 1)) {
      const t = (j + 1) * 2 / n - 1, extra = round ? .566 * Math.sqrt(1 - t * t) : 0;
      box(face, u + r * t, y + extra / 2, d + .033, j === 1 ? .067 : .029, h + extra, .07, m.frame);
    }
    const count = Math.ceil(h / .468);
    for (const j of each(count + 1)) box(face, u, base + h * j / count, d + .038, r * 2, .041, .066, m.frame);
    if (round || (row === 1 && !center) || (center && row === 2)) {
      const hh = round ? .568 : .316;
      slab(face, [...arch(u, top, r, hh), ...arch(u, top, r + .137, hh + .132).reverse()], -.018, .204, m.stone);
      slab(face, [[u - .097, top - .051], [u + .097, top - .051], [u + .164, top + hh + .221],
        [u - .164, top + hh + .221]], .047, .184, m.base);
    } else {
      box(face, u, top + .08, .042, r * 2 + .28, .167, .174, m.base);
      box(face, u, top + .189, .078, r * 2 + .398, .067, .243, m.stone);
    }
  }
  for (const s of both) {
    for (const u of [3.492, 6.571]) {
      for (const row of each(5)) sash(f, u * s, row, row === 4 ? .596 : .716);
      box(f, u * s, 7.812, .006, 1.719, 1.785, .053, m.base);
      box(f, u * s, 4.229, .017, 1.758, .524, .091, m.base);
    }
    for (const row of [1, 2, 3]) sash(f, .664 * s, row, .409, true);
    for (const i of each(10)) box(f, s * 1.914, 4.496 + i * 1.086, .003, .571, .299, .093, m.stone);
    const side = localFace(x + s * 6.685, -7.415, -s * Math.PI / 2);
    for (const row of each(5)) {
      sash(side, .812, row, .531, false, true);
      for (const u of [1.653, 4.76]) sash(rear, u * s, row, .621, false, true);
      if (row < 3) continue;
      box(side, .812, levels[row] - .189, .591, 2.004, .124, 1.318, m.iron);
      box(side, .812, levels[row] + .724, 1.219, 2.006, .061, .056, m.iron);
      for (const j of each(13)) box(side, -.164 + j * .163, levels[row] + .271, 1.218, .029, .911, .034, m.iron);
      for (const t of both) {
        box(side, .812 + t * .968, levels[row] + .732, .632, .049, .061, 1.234, m.iron);
        rod(side, [.812 + t * .799, levels[row] - .862, .039], [.812 + t * .799, levels[row] - .213, 1.158], .057, m.iron);
      }
    }
  }
  sash(f, 0, 4, .733, true);
  openings.push(rect(0, 1.309, .138, 3.216));
  slab(f, rect(0, w, .012, 18.423), -.311, .311, m.rust, openings);
  for (const y of [3.518, 15.014, 18.427]) {
    box(f, 0, y - .118, -2.253, w * 2 + .147, .198, 4.706, m.base);
    box(f, 0, y + .023, -2.213, w * 2 + .31, .118, 4.924, m.stone);
    box(f, 0, y + .128, -2.263, w * 2 + .381, .079, 5.103, m.lead);
    box(rear, 0, y, -2.76, 13.661, .218, 5.914, m.base);
  }
  for (const s of both) {
    box(f, s * 1.647, 1.849, .137, .679, 3.539, .602, m.base);
    for (const i of each(5)) box(f, s * 1.647, .337 + .662 * i, .152, .789, .228, .717, m.stone);
    box(f, s * .648, 1.804, -.136, 1.282, 2.783, .107, m.frame);
    box(f, s * .654, 2.375, -.067, .934, 1.269, .063, m.window);
    for (const j of each(4)) box(f, s * (.183 + j * .311), 2.375, -.027, .048, 1.367, .041, m.frame);
    box(f, s * .649, 1.071, -.065, .891, .859, .068, m.timber);
    box(f, s * .159, 1.485, .016, .031, .387, .071, m.brass);
    box(f, s * 1.917, 16.918, .033, .462, 3.801, .251, m.stone);
    for (const i of each(14)) lathe(f, s * (2.725 + i * .404), -.228, 18.579, 19.145, .093, m.base, .069, 8);
    box(f, s * 5.55, 19.207, -.216, 6.116, .169, .46, m.base);
    for (const u of [2.472, 5.777, 8.377]) box(f, s * u, 18.95, -.217, .451, .918, .46, m.stone);
    rod(f, [0, 4.794, .459], [s * 2.282, 3.582, .459], .147, m.stone, .284);
  }
  slab(f, [[-2.198, 3.525], [2.198, 3.525], [0, 4.757]], .115, .313, m.base);
  slab(f, [[-2.241, 18.151], ...arch(0, 18.615, 2.241, 1.591), [2.241, 18.151]], -.612, .737, m.base);
  slab(f, [...arch(0, 18.615, 2.038, 1.432), ...arch(0, 18.615, 2.24, 1.59).reverse()], .093, .204, m.stone);
  slab(f, circle(0, 18.856, .341), .132, .209, m.edge);
  box(f, 0, 3.188, .064, .543, .216, .133, m.iron);
  lettering(g, f, font, '79', [0, 3.188, .144], .227, .113, m.edge, .016);
  for (const i of each(3)) box(f, 0, .272 - .062 * i, .081 + i * .278, 3.024, .294 - i * .124, .433, m.base);
  box(ground, x, 18.546, -8.172, 13.264, .174, 6.578, m.lead);
}
