import { heritageFinish } from './space-bund-heritage-finish';
import type { Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  benches, chute, deck, northShelter, pillars, playHeight, playShelter, rails, stairs, terrace, walls,
} from './space-shanghai-banks31-dongjiadu-tan-pool-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import { box, ellipse, loft, top } from './space-shanghai-raffles-one-kit';

export function poolPalette(k: Landscape) {
  const m = {
    slate: k.paint('Pavilion tiles', 0x49595d, .122, .665, .097),
    stone: k.paint('Split limestone', 0xb59877, .052, .768, .11, 'cladding'),
    tiles: k.paint('Turquoise lining', 0x3f817d, .136, .414, .108),
    green: k.paint('Small date palms', 0x476444, .062, .891, .052),
    red: k.paint('Red lacquer', 0x91412d, .338, .372, .098),
    water: k.paint('Swimming pool', 0x266b69, .316, .198, .001),
  };
  heritageFinish(m.slate.material, 'slate');
  reflectivePool(m.water.material);
  return m;
}
export type Palette = ReturnType<typeof poolPalette>;

function roof(k: Landscape, m: Palette, b: Survey) {
  const f = localFace(...b.centre, b.angle), y = b.h;
  const u = b.w / 2 + .455, v = b.d / 2 + .461;
  const corners: Plan = [[-u, -v], [u, -v], [u, v], [-u, v]];
  const rows: Plan = [[y - .115, 1], [y, 1.003], [y + .439, .758],
    [y + 1.152, .469], [y + 2.264, .083]];
  box(k.bark, 0, y - .194, 0, u * 1.981, .185, v * 1.985, f);
  loft(m.slate, f, 0, 0, corners, rows);
  for (const [x, z] of corners) {
    k.steel.chain(rows.slice(1).map(([h, r]) => f(x * r, h + .027, z * r)), .091);
  }
  // Taper the tiled hip up to a crossing finial and dark ridge caps.
  box(k.steel, 0, y + 2.302, 0, .774, .115, .772, f);
  box(k.bark, 0, y + 2.445, 0, 1.078, .162, .262, f);
  box(k.bark, 0, y + 2.497, 0, .257, .191, 1.078, f);
  for (const s of both) {
    box(m.red, 0, y - .324, s * (v - .991), b.w, .262, .311, f);
    box(m.red, s * (u - .923), y - .274, 0, .307, .289, b.d, f);
    box(k.light, 0, y - .294, s * 1.072, 1.83, .049, .11, f);
  }
  for (const p of pillars(b)) {
    const [x, z] = p.centre, high = b === playShelter ? 2.417 : 1.26;
    box(k.steel, x, high / 2, z, .679, high, .657);
    box(k.paving, x, high, z, .724, .116, .712);
    box(m.red, x, (high + y) / 2, z, p.w, y - high, p.d);
    box(k.bark, x, y - .589, z, .488, .365, .489);
  }
}

// Two pale stone figures flank the launch of the red slide.
// https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368785175_000/1400x1050.jpg
function guardian(k: Landscape, f: Face, u: number, h: number, z: number) {
  const body = ellipse(.47, .341, 9);
  loft(k.paving, f, u, z, body, [[h, 1], [h + .116, 1.091], [h + .219, .968],
    [h + .446, .809], [h + .526, .846], [h + .638, .416], [h + .727, .467]]);
  loft(k.paving, f, u, z, ellipse(.246, .301, 9), [[h + .68, .839], [h + .759, 1],
    [h + .887, .785], [h + .931, .459], [h + 1.046, .168]]);
  for (const s of both) {
    k.paving.chain([f(u + s * .112, h + .538, z + .015), f(u + s * .194, h + .38, z + .068),
      f(u + s * .087, h + .337, z + .151)], .084, 6);
  }
}

function slide(k: Landscape, m: Palette) {
  const f = localFace(...chute.centre, chute.angle), w = chute.w / 2;
  const path = [[-1.586, playHeight + .018], [-1.321, 1.517], [-.933, 1.394],
    [.416, .44], [.873, .214], [1.162, .141], [1.569, .131]];
  for (let i = 1; i < path.length; i++) {
    const [a, y] = path[i - 1], [b, h] = path[i];
    m.red.quad(f(-w, h, b), f(w, h, b), f(w, y, a), f(-w, y, a));
    m.red.quad(f(-w, y - .093, a), f(w, y - .093, a), f(w, h - .093, b), f(-w, h - .093, b));
    for (const s of both) {
      const rim = (u: number, v: number, height: number, up: boolean) =>
        f(s * w + u, height + (up ? .385 - .112 * v : -.093), v);
      const edge = (v: number, high: number) => [rim(-.061, v, high, false), rim(.061, v, high, false),
        rim(.061, v, high, true), rim(-.061, v, high, true)];
      const p = edge(a, y), q = edge(b, h);
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4;
        m.red.quad(p[j], p[next], q[next], q[j]);
      }
      if (i === 1) m.red.quad(p[3], p[2], p[1], p[0]);
      if (i === path.length - 1) m.red.quad(q[0], q[1], q[2], q[3]);
      m.red.strut(rim(0, a, y, true), rim(0, b, h, true), .133, 6);
    }
  }
  box(m.red, 0, .093, 1.54, chute.w + .106, .109, .074, f);
  box(m.tiles, 0, -.066, 1.236, chute.w + .194, .266, .817, f);
  box(k.paving, 0, .061, 1.219, chute.w + .202, .062, .847, f);
  box(m.slate, 0, playHeight + .529, -7.787, 4.34, 1.054, .083, f);
  for (const s of both) guardian(k, f, s * 1.396, 2.398, -1.265);
}

function steps(k: Landscape, m: Palette) {
  const [x, z] = terrace.centre;
  // The terrace ends at the tiled pool wall. Pull the foundation
  // back from its plane, keeping the projecting coping at deck level.
  box(k.granite, x - .063, playHeight / 2 - .067, z, terrace.w - .091, playHeight, terrace.d);
  box(k.paving, x, playHeight - .0435, z, terrace.w + .017, .087, terrace.d + .031);
  for (const [i, b] of stairs.entries()) {
    const [u, v] = b.centre;
    box(k.granite, u, b.h - .135, v, b.w, .19, b.d - .013);
    box(k.paving, u, b.h - .029, v - .003, b.w + .062, .058, b.d + .015);
    box(m.stone, u, (b.h - .183) / 2, v, b.w - .032, b.h - .174, b.d + .002);
    top(k.steel, u - .951, u + .951, v - .153, v - .137, b.h + .006);
    if (i % 2 === 0 || i === stairs.length - 1) {
      for (const q of rails)
        box(k.steel, q.centre[0], (b.h + .933) / 2, v, .065, b.h + .937, .069);
    }
  }
  for (const q of rails) {
    const u = q.centre[0];
    for (const y of [.56, .91]) {
      k.steel.strut([u, stairs[0].h + y - .127, 5.092], [u, playHeight + y + .079, 8.063], .069, 6);
    }
  }
}

export function pavilion(k: Landscape, m: Palette) {
  for (const shelter of [northShelter, playShelter]) roof(k, m, shelter);
  steps(k, m);
  for (const b of walls) {
    const [x, z] = b.centre;
    box(m.stone, x, b.h / 2, z, b.w, b.h, b.d);
    box(k.granite, x, b.h + .027, z, b.w + .091, .123, b.d + .093);
  }
  for (const b of benches) {
    const [x, z] = b.centre;
    box(k.granite, x, deck.h + .16, z, .446, .34, 3.76);
    for (const u of [-.252, 0, .252])
      box(k.bark, x + u, deck.h + .374, z, .227, .115, b.d);
  }
  slide(k, m);
}
