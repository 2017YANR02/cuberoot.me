import { avenueTree } from './space-shanghai-avenue';
import { length, offsetPoint, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { plantMaterial } from './space-shanghai-planting';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

export function strip(line: Plan, w: number): Plan {
  const edge = (d: number) => line.map((_, i) => offsetPoint(line, i, d));
  return [...edge(-w / 2), ...edge(w / 2).reverse()];
}

export function ring(x: number, z: number, r: number, n: number, ratio = 1): Plan {
  return Array.from({ length: n }, (_, i) => {
    const a = 2 * Math.PI * i / n;
    return [x + r * Math.cos(a), z + ratio * r * Math.sin(a)];
  });
}

export function landscape(k: Street) {
  const { f, bronze, dark, frame } = k;
  const leaves = plantMaterial(k.finish('Garden canopy', 0x6a6184, .011, .936, .013));
  const bark = k.add(k.finish('Forecourt bark', 0x4e4239, .012, .904, .019));

  function tree(x: number, z: number, h: number, r: number, kind = 2) {
    const phase = x * .73 + z * 1.243, clear = (.328 + .041 * Math.sin(phase)) * h;
    avenueTree(k.g, [...f(x, .008, z), clear, h - clear, r, r * .873, phase, kind], bark.material, leaves);
    k.island(ring(x, z, Math.min(r * .426, 1.426), 7, .857), .167, k.hedge);
  }

  function seat(x: number, d: number, angle: number) {
    const g = shift(f, x, d, angle);
    for (const side of [-1, 1]) {
      k.pavingBlock(g, dark, side * .759, .463, 0, .152, .457);
      frame.strut(g(side * .769, .421, -.132), g(side * .769, .924, -.287), .061);
    }
    for (const u of [-2, -1, 0, 1, 2]) box(g, bronze, 0, .486, u * .099, 2.251, .068, .078);
    for (const v of [0, 1, 2]) box(g, bronze, 0, .698 + v * .099, -.201 - v * .029, 2.24, .074, .052);
  }

  function stone(x: number, z: number, r: number, h: number, seed: number) {
    const cut = shift(f, x, z, seed * 2.732), m = seed % 4 ? k.roof : k.pier;
    const n = 5 + seed % 3, tilt = Math.cos(9.18 * seed);
    // The widest section sits at the waterline. Twist the second ring
    // and lean it towards the higher shoulder, leaving no flat lid.
    const p = (i: number, level: number) => {
      const a = i * Math.PI * 2 / n + .127 * Math.sin(i * 51.31 + seed);
      const t = a + .19 * level * tilt;
      const s = r * (.947 + .185 * Math.cos(i * 4.56 + seed)) * [.864, 1, .596][level];
      const y = [-.424, h * .48, h * .877][level] + level * h * .084 * Math.sin(a + seed);
      return cut(s * Math.cos(t) + level * r * tilt * .112, y, s * Math.sin(t) * (.76 + .142 * tilt));
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (const v of [0, 1]) m.quad(p(i, v), p(i, v + 1), p(j, v + 1), p(j, v));
      m.triangle(p(i, 2), cut(.255 * r * tilt, h, .097 * r), p(j, 2));
      m.triangle(p(i, 0), p(j, 0), cut(0, -.424));
    }
  }

  function bank(line: Plan, pitch: number) {
    let seed = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(length(a, b) / (pitch * 1.641)));
      for (let j = 0; j < n; j++) {
        seed++;
        const s = Math.sin(seed * 10.572), t = (j + .492 + .267 * s) / n;
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t + .273 * s;
        stone(x, z, .583 + .227 * s, .399 + .166 * Math.cos(seed * 7.296), seed);
        if (s > .47) stone(x + .7, z + .413, .366, .255, 27 + seed);
      }
    }
  }
  return { ...k, treeAt: tree, seat, stone, bank, leaves };
}
