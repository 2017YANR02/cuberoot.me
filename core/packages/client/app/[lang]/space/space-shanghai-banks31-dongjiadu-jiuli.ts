import { finishHouse } from './space-shanghai-banks31-dongjiadu-jiuli-cornice';
import { arched, sill, stack, stoneBays, vestibule } from './space-shanghai-banks31-dongjiadu-jiuli-windows';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import {
  counterclockwise, front, length, planPoint, scaled, sides, type Face, type Point,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Estate map, north up. The pairs 1/2, 5/6 and 7/8 each share one
// continuous roof. The two river apartments face different streets.
// https://image.lizihang.com/group1/M00/ED/31/Cgp9PV-b1A6AQbt7AA6All2D8qY462.jpg.1500x1000.wbp.jpg
type House = {
  no: 1 | 3 | 5 | 7 | 9 | 10;
  way: number; nose: number; roof: number; rows: number;
  frontages: number[]; doors: [edge: number, offset: number][];
};
const east: House[] = [
  { no: 10, way: 505655112, nose: 4, roof: 103.62, rows: 27, frontages: [3, 4, 5],
    doors: [[4, 1.271], [2, -2.44]] },
  { no: 9, way: 505655109, nose: 7, roof: 94.65, rows: 27, frontages: [6, 7, 8], doors: [[3, 0]] },
  { no: 3, way: 505655110, nose: 6, roof: 88.24, rows: 25, frontages: [4, 5, 6], doors: [[1, -.317]] },
];
const west: House[] = [
  { no: 1, way: 505655111, nose: 10, roof: 59.26, rows: 16, frontages: [2, 6, 10],
    doors: [[2, 0], [6, .672]] },
  { no: 7, way: 505655108, nose: 9, roof: 90.89, rows: 26, frontages: [1, 5, 9],
    doors: [[1, 0], [5, .626]] },
  { no: 5, way: 505655106, nose: 2, roof: 88.49, rows: 26, frontages: [0, 2],
    doors: [[0, -15.823], [0, 15.761]] },
];

function rooftop(k: StreetBlock, f: Face, width: number, h: number, depth: number) {
  const { m } = k;
  box(m.stone, 0, h + 1.056, 0, width, 2.309, depth, f);
  box(m.roof, 0, h + 2.257, 0, width + .406, .254, depth + .399, f);
  box(m.plant, 0, h + 2.846, 0, width * .615, 1.061, depth * .824, f);
  box(m.trim, 0, h + 3.401, 0, width * .651, .194, depth * .887, f);
  for (let i = -1; i <= 1; i++) {
    const x = i * width * .191;
    top(m.iron, x - width * .082, x + width * .082, -depth * .314, depth * .315, h + 3.529, f);
  }
  for (const side of both) {
    const g = turn(f, 0, side * depth / 2, side === 1 ? 0 : Math.PI);
    panel(m.plant, 0, h + 1.041, .071, width - 1.423, 1.34, g);
    for (let i = -2; i <= 2; i++) panel(m.stone, i * width * .171, h + 1.041, .134, .216, 1.55, g);
  }
}

// No. 10 is the only broad L-shaped block. Set the end bay around its
// south-east corner, returning both the lower window courses and upper
// arched casements so the ribbed drum reads from upriver too.
function oriel(k: StreetBlock, f: Face, w: number, h: number, n: number) {
  const { m } = k;
  const x = 3.241 - w / 2, z = -3.23, r = 5.041;
  const ring = ellipse(2 * r, 2 * r, 16);
  const pitch = (h - sill) / n;
  loft(m.stone, f, x, z, ring, [[-.381, 1], [h + .566, 1]]);
  for (let j = 2; j < 10; j++) {
    const at = (i: number) => planPoint(f, x + ring[i][0], z + ring[i][1]);
    const a = at(j), b = at(j + 1), e = front(a, b), span = length(a, b);
    if (j % 2) {
      jamb(m.trim, e, 0, 0, h, span * .663, .261);
      continue;
    }
    const cap = h - 2 * pitch;
    sheet(m.glass, e, sill, cap, -span * .473, span * .473, .078, 0, 0, 1, n - 2);
    for (let i = 0; i < n - 2; i++) {
      const y = sill + i * pitch;
      panel(m.stone, 0, y + .497, .164, span, 1.143, e);
      panel(m.iron, 0, y + 1.016, .171, span, .098, e);
    }
    arched(k, e, 0, cap + 1.279, .164, 1.493, pitch * 1.414);
  }
  for (const y of [sill, sill + pitch * 2, h - pitch * 2, h])
    loft(m.trim, f, x, z, ring, [[y - .227, 1.067], [y + .257, 1.104]]);
  loft(m.roof, f, x, z, ring, [[h + .476, .998], [h + .988, .972], [h + 1.38, .685]]);
  loft(m.bronze, f, x, z, ring, [[h + 1.342, .712], [h + 1.607, .672], [h + 1.879, .504]]);
}

function riverHouse(k: StreetBlock, f: Face, w: number, b: House) {
  const { m } = k, h = b.roof, step = (h - sill) / b.rows;
  const axis = 1.271;
  stack(k, f, axis, 4.628, b.rows - 1, step);
  stack(k, f, -11.784, 4.172, b.rows - 3, step);
  for (const [u, width] of [[-16.909, 5.247], [-5.912, 5.36], [7.962, 4.67], [16.43, 6.338]]) {
    const z = u > 14 ? .91 : .784;
    const rear = turn(f, u, z, 0);
    const lo = sill + step * 2, hi = h - 3 * step;
    for (const s of both) {
      jamb(m.stone, rear, s * (width / 2 - .395), sill, h, 1.06, .173, -z);
      panel(m.trim, s * (width / 2 - .247), (sill + h) / 2, .198, .141, h - sill, rear);
    }
    sheet(m.glass, rear, sill, h, -width / 2 + .738, width / 2 - .738, .039, 0, 0, 3, b.rows);
    for (let j = 0; j < b.rows; j++) {
      const y = sill + step * j;
      panel(m.stone, 0, y + .334, .221, width, .865, rear);
      panel(m.roof, 0, y + .794, .261, width, .097, rear);
    }
    for (const y of [lo, hi, h]) box(m.trim, 0, y, .068, width + .492, .387, .827, rear);
    panel(m.stone, 0, h - 1.719, .271, width, 3.213, rear);
    arched(k, rear, 0, h - 3.087, .287, width * .516, 2.631);
  }
  box(m.stone, axis, h - .441, .523, 5.113, 6.712, 2.032, f);
  arched(k, f, axis, h - 2.75, 1.611, 3.032, 4.443);
  for (const s of both) {
    box(m.trim, axis + 2.143 * s, h + .346, 1.43, .716, 5.032, .538, f);
    box(m.trim, axis + 1.673 * s, h + 2.893, .754, 1.982, .541, 2.136, f);
  }
  oriel(k, f, w, h, b.rows);
  rooftop(k, turn(f, .308, -14.272, Math.PI / 2), 11.411, h, 19.181);
  box(m.plant, 0, h + 4.814, -14.231, 6.102, 2.854, 8.711, f);
  box(m.trim, 0, h + 6.302, -14.231, 6.715, .257, 9.324, f);
}

function house(k: StreetBlock, b: House) {
  const { m } = k;
  const p = counterclockwise(k.outline(b.way)), h = b.roof, step = (h - sill) / b.rows;
  const a = p[b.nose], c = p[(b.nose + 1) % p.length];
  const f = front(a, c), w = length(a, c);
  const centre = b.no === 10 ? planPoint(f, 0, -11.263) : planPoint(f, 0, -7.119);
  k.footing(p, .257);
  sides(p, (v, q, i, span) => {
    const e = front(v, q), main = b.frontages.includes(i);
    stoneBays(k, e, span, h, b.rows, span < 6.328, main, b.no === 5, i + b.no);
    if (i === (b.no === 10 ? 5 : b.no === 9 ? 6 : b.nose))
      finishHouse(k, e, span, h, b.rows, b.no);
    for (const [edge, u] of b.doors) {
      if (edge === i) vestibule(k, turn(e, u, 0, 0), b.no === 10 || b.no === 5);
    }
  });
  for (const y of [sill, sill + 2 * step, h - 3 * step, h]) {
    const scale = y === h ? 1.038 : 1.021;
    k.slab(scaled(p, scale, centre), y - .269, .361, m.trim);
    k.slab(scaled(p, scale + .006, centre), y + .072, .123, m.bronze);
  }
  k.slab(scaled(p, .991, centre), h + .183, .122, m.roof);
  if (b.no === 10) riverHouse(k, f, w, b);
  else if (b.no === 9 || b.no === 3) {
    const single = b.no === 3;
    for (const side of both) {
      const offset = single ? .285 * w : (side > 0 ? .268 : .349) * w;
      stack(k, f, side * offset, single ? 3.087 : 3.552, b.rows - (single ? 2 : 1), step, !single);
    }
    rooftop(k, turn(f, 0, -9.526, 0), single ? 11.38 : 13.98, h, single ? 6.282 : 7.475);
  } else {
    for (const sign of both) {
      const u = sign * w / 4;
      const side = turn(f, u, 0, 0);
      if (b.no === 5) {
        stack(k, side, -5.117, 3.163, b.rows - 1, step, false);
        panel(m.trim, 0, h / 2, .522, .343, h - .662, side);
      } else {
        const deep = b.no === 7;
        stack(k, side, (deep ? 6.334 : 8.044) * sign, deep ? 3.219 : 3.981, b.rows - 1, step, deep);
        stack(k, side, -4.531 * sign, 2.696, b.rows - 2, step, false);
      }
      rooftop(k, turn(side, 0, b.no === 1 ? -10.4 : -7.278, 0), b.no === 7 ? 13.614 : 18.372,
        h, b.no === 7 ? 5.916 : 7.156);
    }
    if (b.no === 5) {
      const g = turn(f, 0, -7.638, 0);
      box(m.plant, 0, h + .772, 0, 11.74, 1.532, 4.783, g);
    }
  }
}

function homes(key: string, anchor: Point, houses: House[], tint: number): ShanghaiSite {
  return {
    key, ways: houses.map(b => b.way),
    build(lots, material, font) {
      const k = streetBlock('Bund of Bund ' + (houses === east ? 'river towers' : 'west residences'),
        anchor, lots, material, font, tint, 'apartment');
      for (const b of houses) house(k, b);
      return k.complete();
    },
  };
}

export const jiuliSites = [
  homes('dongjiaduJiuliEast', [31.4, 3593.5], east, 0xc0ad93),
  homes('dongjiaduJiuliWest', [-110, 3615], west, 0xc9b69f),
];
