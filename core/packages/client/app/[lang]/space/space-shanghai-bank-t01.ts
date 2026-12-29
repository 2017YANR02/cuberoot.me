import type { Material } from 'three';
import { block, front, length, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yunfang, Lane 20 Baoding Road. The west block is the only one turned
// toward Baoding Road. Its OSM apartment outline has no elevation tags.
// Four towers and eighteen occupied levels, rather than a 12 m slab:
// https://xmwb.xinmin.cn/resfile/2018-10-19/A04/A04.pdf
// https://www.fang.com/xiaoqu/sh-1210526444/
// Original west gate, two stacks of windows and ochre balcony aprons:
// https://imgs.soufunimg.com/viewimage/house/2011_03/28/sh/1301301063389_000/730x440.jpg
// Later cream render, aluminium AC screens and drying rails:
// https://sh.5i5j.com/xq_news/85728.html
// Dark flat roof, low white parapets, short central overrun:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439104
const way = 1352904841;
const pitch = 2.8, levels = 18, roof = pitch * levels;

// The survey runs clockwise. A positive offset projects onto the street.
function contour(plan: Plan, d: number) {
  const loop = [plan[plan.length - 1], ...plan, plan[0]];
  return plan.map((_, i) => offsetPoint(loop, i + 1, d));
}

function materials(g: CityGeometry, finish: ReturnType<typeof block>['finish']) {
  const skin = (name: string, color: number, metal: number, rough: number, illumination: number) =>
    new Members(g, finish(name, color, metal, rough, illumination));
  return {
    lime: new Members(g, exteriorFinish(finish('Cream render', 0xd4d1c5, .032, .842, .057), 'dash')),
    apron: skin('Apricot spandrels', 0xc89b6d, .054, .745, .073),
    reveal: skin('Concrete reveals', 0x8d8a80, .037, .738, .04),
    sash: skin('Pale aluminium', 0xd6d8d3, .37, .437, .062),
    dark: skin('Dark grilles and roofing', 0x43494a, .13, .761, .028),
    green: skin('Green awnings', 0x467474, .086, .614, .05),
    lit: new Members(g, curtain(finish('Warm linen shades', 0xc5aa80, .039, .572, .847), 'apartment')),
    lamp: skin('Stair lights', 0xffcc85, .03, .282, .974),
    glass: new Members(g, curtain(finish('Enclosed loggias', 0x536574, .173, .237, .001), 'apartment')),
  };
}
type Palette = ReturnType<typeof materials>;
type Kind = 'loggia' | 'window' | 'stair' | 'lobby';
type Bay = [x: number, width: number, kind: Kind];

// Bay centres are measured from the looking-in left edge as a fraction
// of each original OSM segment. Keep the narrow side returns unglazed.
const openings: Partial<Record<number, Bay[]>> = {
  0: [[.57, 1.25, 'window']],
  2: [[.425, 1.481, 'window']],
  3: [[.278, 3.192, 'loggia'], [.797, 1.201, 'window']],
  4: [[.5, 1.191, 'stair']],
  6: [[.256, 1.958, 'window'], [.75, 1.942, 'window']],
  9: [[.267, 3.73, 'loggia'], [.714, 3.031, 'loggia'], [.942, .622, 'stair']],
  10: [[.244, 1.45, 'window'], [.742, 1.748, 'window']],
  11: [[.162, 1.541, 'window'], [.501, 2.421, 'lobby'], [.829, 1.686, 'window']],
  13: [[.266, 2.748, 'loggia'], [.735, 2.767, 'loggia']],
  15: [[.478, 1.47, 'window']],
  16: [[.409, .931, 'stair']],
  17: [[.333, 2.079, 'window'], [.722, 2.191, 'window']],
  18: [[.473, 1.302, 'window']],
  20: [[.239, 1.398, 'window'], [.734, 2.231, 'window']],
  23: [[.354, .693, 'stair']],
  24: [[.532, 1.43, 'window']],
  25: [[.147, 4.553, 'loggia'], [.349, 1.458, 'window'], [.522, 2.025, 'window'],
    [.698, 1.601, 'window'], [.885, 3.579, 'loggia']],
};

function strip(m: Members, plane: Face, l: number, r: number, low: number, high: number, d: number) {
  m.quad(plane(r, low, d), plane(r, high, d), plane(l, high, d), plane(l, low, d));
}

// Deep window recesses and continuous floor plates. One UV grid per
// room stack keeps curtains and night windows locked to the geometry.
function facade(p: Palette, plane: Face, id: number, width: number) {
  const list = openings[id] ?? [];
  const base = .183, high = roof - .041;
  let start = -width / 2;
  list.forEach(([ratio, w, kind], j) => {
    const x = (ratio - .5) * width;
    const l = x - .5 * w, r = x + .5 * w;
    if (l <= start || r >= width / 2) throw Error('Recheck Yunfang west openings on edge ' + id);
    strip(p.lime, plane, start, l, base, high, 0);
    const balcony = kind === 'loggia', entrance = kind === 'lobby';
    const depth = balcony ? -.12 : entrance ? -.236 : -.192;
    const frame = balcony ? p.sash : p.reveal;
    const paint = balcony ? p.apron : p.lime;
    const low = balcony ? .859 : 1.014, top = balcony ? 2.429 : 2.367;
    const units = balcony ? 5 : kind === 'stair' ? 1 : 3;
    const u = 11 + 31 * id + j * 6;
    frame.quad(plane(l, high, -.345), plane(l, high), plane(l, base), plane(l, base, -.345));
    frame.quad(plane(r, base, -.345), plane(r, base), plane(r, high), plane(r, high, -.345));
    let prev = base;
    for (let k = 0; k < levels; k++) {
      const floor = k * pitch, ceiling = floor + pitch;
      const phase = (id + 1) * 11.567 + (j + 1) * 5.177 + k * 17.193;
      const occupied = Math.abs(Math.sin(phase) * 1957.216) % 1 < (balcony ? .216 : .135);
      const room = occupied && kind !== 'stair' ? p.lit : p.glass;
      room.quad(plane(r, floor, depth), plane(r, ceiling, depth), plane(l, ceiling, depth), plane(l, floor, depth),
        u + units, k, u, k + 1);
      const sill = k * pitch + (entrance && k === 0 ? .277 : low);
      const head = k * pitch + top;
      strip(paint, plane, l, r, prev, sill, 0);
      frame.quad(plane(r, sill), plane(r, sill, -.344), plane(l, sill, -.344), plane(l, sill));
      p.reveal.quad(plane(l, head), plane(l, head, -.344), plane(r, head, -.344), plane(r, head));
      if (balcony || (kind === 'window' && w > 1.628 && (k + id) % 3 === 1)) {
        const y = balcony ? head - .386 : sill + .404;
        strip(p.sash, plane, l - .038, r + .038, y - .021, y + .021, depth + .037);
      }
      if (balcony || id === 6 || id === 11) {
        frame.quad(plane(l - .055, sill - .024, -.063), plane(l - .055, sill - .046, .127),
          plane(r + .055, sill - .047, .127), plane(r + .055, sill - .025, -.063));
        p.reveal.quad(plane(r + .055, sill - .047, .127), plane(l - .055, sill - .046, .127),
          plane(l - .055, sill - .11, .106), plane(r + .055, sill - .111, .106));
      }
      prev = head;
      if (kind === 'stair' && (id + k * 7) % 3 === 1)
        strip(p.lamp, plane, l + .022, r - .023, head - .204, head + .016, depth + .023);
    }
    strip(paint, plane, l, r, prev, high, 0);
    const splits = balcony ? [-.26, 0, .26] : w > 1.2 ? [j % 2 === 0 ? -.078 : .119] : [];
    for (const pos of splits) {
      const v = x + pos * w;
      p.sash.strut(plane(v, base, depth + .021), plane(v, high, depth + .021), .076, 4, .064);
    }
    start = r;
  });
  strip(p.lime, plane, start, width / 2, base, high, 0);
  if (width >= 5) {
    for (let k = 1; k < levels; k++) {
      const y = k * pitch, l = -width / 2, r = width / 2;
      p.reveal.quad(plane(r, y - .032, -.014), plane(r, y + .027, .036),
        plane(l, y + .027, .036), plane(l, y - .032, -.014));
    }
  }
}

// Rectangular outdoor-unit cages with three slotted bands. Their backs
// enter the coloured panels below the windows. Drying frames sit higher
// and project far enough to clear the condensers in the floor below.
function equipment(p: Palette, plane: Face, id: number, width: number) {
  const list = openings[id];
  if (!list) return;
  list.forEach(([ratio, w, kind], bay) => {
    if (kind === 'lobby' || kind === 'stair') return;
    const x = (ratio - .5) * width;
    const balcony = kind === 'loggia';
    const post = x - w / 2 - .089;
    if (w >= 1.71 && (bay === 0 || balcony)) {
      p.sash.strut(plane(post, .121, .044), plane(post, roof - .056, .044), .11, 6);
    }
    const code = id * 29 + bay * 47;
    for (let i = 0; i < levels; i++) {
      const y = i * pitch, key = code + i * 11;
      const side = key % 7 > 3 ? 1 : -1;
      if (key % 13 < (balcony ? 7 : 3)) {
        const u = x + side * (w * .5 - .506), l = u - .467, r = u + .467;
        const h = y + .198, t = y + .782;
        const shell = key % 5 === 2 ? p.apron : p.sash;
        const a = plane(l, h, .416), b = plane(r, h, .416), c = plane(r, t, .416), d = plane(l, t, .416);
        shell.quad(a, b, c, d);
        shell.quad(plane(l, h, -.047), a, d, plane(l, t, -.047));
        shell.quad(b, plane(r, h, -.047), plane(r, t, -.047), c);
        shell.quad(a, plane(l, h, -.047), plane(r, h, -.047), b);
        shell.quad(d, c, plane(r, t, -.047), plane(l, t, -.047));
        for (const dy of [.108, .271, .426]) {
          const y = h + dy;
          p.reveal.quad(plane(r, y, .405), plane(r, y + .095, .453), plane(l, y + .095, .453), plane(l, y, .405));
        }
      }
      if (!balcony || i < 1) continue;
      if (key % 8 === 3) {
        p.green.quad(plane(x - w / 2, y + 2.102, .519), plane(x + w / 2, y + 2.102, .519),
          plane(x + w / 2, y + 2.536, -.043), plane(x - w / 2, y + 2.536, -.043));
        strip(p.green, plane, x - w / 2, x + w / 2, y + 1.995, y + 2.102, .519);
      }
      if (key % 7 >= 2 || w < 2.58) continue;
      const at = y + 1.334, tip = .925, span = .413 * w;
      for (const s of [-1, 1]) p.dark.strut(plane(x + s * span, y + .793, -.05), plane(x + s * span, at, tip), .051);
      p.reveal.strut(plane(x - span - .083, at, tip), plane(x + span + .083, at, tip), .052);
      if (key % 4 === 1) continue;
      const linen = key % 3 === 1 ? p.apron : key % 3 === 2 ? p.green : p.sash;
      const u = x + side * .187 * w, drop = .631 + .077 * (i % 4);
      const a = plane(u - .435, at, tip), b = plane(u + .403, at, tip), bottom = plane(u, at - drop, tip + .133);
      linen.quad(plane(u - .421, at - drop + .047, tip - .008), bottom, plane(u, at, tip), a);
      linen.quad(bottom, plane(u + .456, at - drop - .036, tip + .039), b, plane(u, at, tip));
    }
  });
}

function entrance(g: CityGeometry, p: Palette, f: Face) {
  const box = (m: Material, size: Vec3, at: Vec3) => panel(g, f, size, at, m);
  box(p.reveal.material, [3.925, .573, 1.569], [0, -.27, .707]);
  box(p.lime.material, [3.389, .187, 1.256], [0, .062, .554]);
  box(p.reveal.material, [3.134, .152, .845], [0, .202, .329]);
  box(p.apron.material, [4.56, .367, 1.876], [0, 2.567, .817]);
  box(p.dark.material, [4.656, .129, 1.94], [0, 2.747, .829]);
  box(p.lamp.material, [3.623, .068, .101], [0, 2.363, 1.67]);
  box(p.green.material, [1.776, .251, .163], [0, 2.531, 1.713]);
  for (const s of [-1, 1]) {
    for (const x of [s * .045, s * 1.202])
      box(p.dark.material, [.093, 2.178, .281], [x, 1.338, -.104]);
    box(p.sash.material, [.048, .58, .128], [s * .153, 1.232, -.189]);
  }
  box(p.dark.material, [2.472, .147, .271], [0, 2.261, -.112]);
}

export const bankT01: ShanghaiSite = {
  key: 'bankT01', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yunfang west block', [966, -401], lots, material);
    const plan = outline(way);
    if (plan.length !== 26 || Math.abs(length(plan[25], plan[0]) - 19.84) > .11 || plan[0][1] >= plan[1][1])
      throw Error('Recheck the Baoding Road outline');
    const p = materials(g, finish);
    g.extrude({ points: contour(plan, -.314) }, -.451, roof + .402, p.dark.material);
    g.extrude({ points: contour(plan, .088) }, -.465, .701, p.reveal.material);
    g.extrude({ points: contour(plan, .143) }, roof - .126, .214, p.dark.material);
    g.extrude({ points: contour(plan, .101), holes: [contour(plan, -.208)] },
      roof + .022, .571, p.lime.material);
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % plan.length];
      const f = front(b, a);
      facade(p, f, i, length(a, b));
      equipment(p, f, i, length(a, b));
      if (i === 11) entrance(g, p, f);
    });
    const machine = front(plan[0], plan[25]);
    panel(g, machine, [4.671, 2.283, 5.48], [-6.132, roof + 1.162, -3.524], p.lime.material);
    panel(g, machine, [4.953, .181, 5.758], [-6.132, roof + 2.334, -3.524], p.reveal.material);
    for (let j = 0; j < 4; j++)
      panel(g, machine, [3.342, .143, .179], [-6.132, roof + 1.065 + j * .248, -.767], p.dark.material);
    for (const sheet of Object.values(p)) sheet.flush();
    return group();
  },
};
