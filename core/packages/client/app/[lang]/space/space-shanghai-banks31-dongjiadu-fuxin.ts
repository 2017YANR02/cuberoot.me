import { doors, officeWindow, palette, plinth } from './space-shanghai-banks31-dongjiadu-fuxin-base';
import {
  attic, east, linkWay, podium, podiumLevels, residential, roof, towerKey, west, type Shaft,
} from './space-shanghai-banks31-dongjiadu-fuxin-plan';
import { flats, type Paint } from './space-shanghai-banks31-dongjiadu-fuxin-windows';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { between, block, front, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, loft, panel, post, turn } from './space-shanghai-raffles-one-kit';

type Site = ReturnType<typeof block>;

// The central ochre roof breaks into facets above the dark flat
// terrace. Keep the two rows of fan housings on the side, off the cap.
function equipment(m: Paint, f: Face, side: number) {
  const a = turn(f, .294 * side, -9.524, 0);
  const octagon: Plan = Array.from({ length: 8 }, (_, j) => {
    const t = (j + .5) * Math.PI / 4;
    return [Math.cos(t) * 5.841, Math.sin(t) * 5.637];
  });
  loft(m.pink, a, 0, 0, octagon, [[roof - .032, 1], [roof + 2.127, 1],
    [roof + 2.441, .883], [attic - .236, .55]]);
  loft(m.sill, a, 0, 0, octagon, [[roof + 2.08, 1.028], [roof + 2.237, 1.033]]);
  for (const [x, z] of octagon)
    m.steel.strut(a(x * .913, roof + 2.374, z * .913), a(x * .545, attic - .206, z * .545), .133);
  box(m.pink, 0, attic - .373, .317, 5.281, .654, 4.337, a);
  box(m.grey, 0, attic - .039, .317, 5.365, .087, 4.383, a);
  for (const s of both) {
    panel(m.vent, s * 1.073, roof + 1.138, 5.231, 1.512, .986, a);
    box(m.steel, s * 1.071, roof + .612, 5.263, 1.756, .11, .306, a);
  }
  for (let j = 0; j < 3; j++) {
    const u = -side * 7.125, v = j * 2.336 - 2.277;
    box(m.steel, u, roof + .529, v, 2.581, 1.013, 1.744, a);
    panel(m.vent, u, roof + .503, v + .887, 2.441, .743, a);
    for (const s of both) post(m.dark, u + s * .611, roof + 1.107, v, .492, .155, 8, .492, a);
  }
  for (let i = 0; i < 7; i++) {
    const x = i - 3;
    box(m.grey, x, roof + .094, -1.58, .867, .194, 1.629, f);
  }
}

function cap(m: Paint, p: Plan, b: Shaft) {
  sides(p, (a, c, i, w) => {
    const f = front(a, c);
    flats(m, b, i, f, w);
    box(m.white, 0, roof - .081, .041, w + .121, .262, .236, f);
    box(m.pink, 0, roof + .458, -.106, w + .063, .899, .254, f);
    box(m.white, 0, roof + .922, -.11, w + .218, .133, .371, f);
    if (i === b.south) equipment(m, f, b === west ? -1 : 1);
    if (i === b.end) {
      box(m.white, 0, roof + 1.189, -.223, 8.219, .612, .514, f);
      box(m.pink, 0, roof + 1.543, -.256, 6.436, .423, .521, f);
      box(m.white, 0, roof + 1.735, -.224, 6.712, .131, .629, f);
    }
  });
}

// The short connector has its own old ground footprint. Carry the
// upper levels to each shaft without narrowing either gap at grade.
function toWall(a: Point, b: Point, q: Point) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz);
  return between(a, b, t);
}

function offices(k: Site, m: Paint) {
  const p = ring(k.outline(linkWay));
  k.g.extrude({ points: p }, -.393, podium + .393, m.pink.material);
  k.g.extrude({ points: p }, podium - .077, .119, m.roof.material);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    if (i === 1 || i === 3) {
      const tower = i === 1 ? west : east;
      const q = ring(k.outline(tower.way));
      const foot = (s: Point) => toWall(q[tower.inner], q[tower.inner + 1], s);
      const band = ring([a, b, foot(b), foot(a)]);
      // Omit the internal long faces where they meet existing walls.
      const point = (j: number, h: number): [number, number, number] => [band[j][0], h, band[j][1]];
      const low = (j: number) => point(j, podiumLevels[1]), high = (j: number) => point(j, podium - .017);
      m.sill.quad(low(0), low(1), low(2), low(3));
      m.roof.quad(high(0), high(3), high(2), high(1));
      for (const j of [1, 3]) {
        const n = (j + 1) % 4;
        m.pink.quad(low(j), high(j), high(n), low(n));
      }
      return;
    }
    const yard = i === 0;
    const count = yard ? 4 : 5;
    for (let j = 0; j < count; j++) {
      const x = w * ((j + .5) / count - .5);
      const r = turn(f, x, 0, 0);
      for (let l = 0; l < 3; l++) {
        if (!l && !yard && Math.abs(x) < 3.339) continue;
        officeWindow(m, r, l, yard ? 1.781 : 1.639, l === 2 || (!l && yard), true);
      }
    }
    box(m.white, 0, podiumLevels[2] + .142, .142, w + .339, .293, .347, f);
    box(m.pink, 0, podium + .287, -.119, w + .762, .877, .352, f);
    box(m.white, 0, podium + .751, -.111, w + .823, .183, .491, f);
    box(m.grey, 0, .076, .077, w + .09, .826, .206, f);
  });
  doors(m, linkWay, p);
}

export const fuxinTowers: ShanghaiSite = {
  key: towerKey, ways: [west.way, east.way, linkWay],
  build(lots, material) {
    const k = block('Fuxin towers', [-258.116, 3508.213], lots, material);
    const m = palette(k);
    for (const b of [west, east]) {
      const p = ring(k.outline(b.way));
      const upper = residential(p, b);
      k.g.extrude({ points: p }, -.349, podium + .394, m.pink.material);
      k.g.extrude({ points: upper }, podium - .022, roof - podium + .022, m.pink.material);
      k.g.extrude({ points: upper }, roof - .034, .082, m.roof.material);
      sides(p, (a, c, i, w) => plinth(m, b, i, front(a, c), w));
      cap(m, upper, b);
      doors(m, b.way, p);
    }
    offices(k, m);
    for (const v of Object.values(m)) v.flush();
    return k.group();
  },
};
