import { localFace, type Face, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arch, disk, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

function panel(k: Historic, f: Face) {
  const { gold, trim, relief, plinth } = k;
  const h = 8.058;
  for (const s of [-1, 1]) {
    box(f, gold, s * 2.168, h, .384, .061, .899, .044);
    box(f, gold, 0, h + s * .452, .388, 4.391, .06, .043);
    for (const u of [1.11, 1.546]) {
      box(f, relief, s * u, 9.101, .294, .187, 1.07, .158);
      box(f, trim, s * u, 9.574, .342, .328, .128, .199);
    }
    const end = shift(f, s * 2.78, 0);
    disk(end, trim, 8.752, .296, .271, 12);
    arch(end, relief, 8.752, .29, .371, .185, .048, .067, 12, true);
    box(f, trim, s * 2.657, 7.036, .349, .697, .697, .077);
  }
  // Both photographs show the traditional right-to-left inscription.
  sheet(k.roof, f, h - .434, h + .434, -2.136, 2.136, .374);
  k.sign(f, k.sash, '街老海上', -.016, h - .021, .382, 3.33, .614);
  k.sign(f, gold, '街老海上', .011, h + .008, .417, 3.33, .614);
  disk(f, plinth, 9.45, .324, .732);
  arch(f, gold, 9.45, .319, 1.297, .649, .041, .058, 20, true);
  arch(f, trim, 9.61, .268, 2.15, 1.011, .159, .14, 18);
  arch(f, relief, 9.61, .344, 2.261, 1.063, .061, .101, 18);
  arch(f, gold, 9.45, .338, 1.088, .544, .017, .03, 20, true);
  for (const u of [-.144, .05, .249]) {
    const h = u === .05 ? .376 : .292;
    cap(f, gold, u, 9.48, .344, .024, h + .171, .041);
    for (let i = 0; i < 4; i++) sheet(gold, f, 9.338 + h * i / 4, 9.334 + h * (i + .87) / 4,
      u - .085, u + .083, .37);
  }
  for (const s of [-1, 1]) {
    const g = shift(f, .676 * s, .312);
    arch(g, gold, 8.906, 0, .331, .123, .023, .042, 10);
    gold.chain([f(.827 * s, 8.906, .355), f(.743 * s, 8.828, .355), f(s, 8.822, .355),
      f(1.111 * s, 8.726, .355)], .041);
  }
  for (let i = 0; i < 4; i++) gold.strut(f(-.369, 9.12 + .073 * i, .372), f(-.101, 9.24 + .073 * i, .372), .034);
}

// Located from the centreline of Fangbang Middle Road (238219464).
// Both padstones stay outside the 6 m carriageway, including the rebates.
export function streetArch(k: Historic, anchor: Point) {
  const { plinth, relief, trim } = k;
  const road = localFace(-631.6 - anchor[0], 2907.8 - anchor[1], Math.atan2(-3.2, 33.7));
  const f = shift(road, 14.811, 0, -Math.PI / 2);
  for (const s of [-1, 1]) {
    const u = s * 3.462;
    k.pavingBlock(f, plinth, u, .439, 0, .827, .857);
    box(f, relief, u, .493, 0, .779, .161, .803);
    box(f, trim, u, 3.548, 0, .727, 6.087, .732);
    for (let i = 0; i < 8; i++) box(f, plinth, u, .707 + .749 * i, 0, .736, .036, .748);
    for (const sign of [-1, 1]) {
      const g = shift(f, u, 0, sign < 0 ? Math.PI : 0);
      for (let j = -3; j <= 3; j++) cap(g, relief, j * .087, 3.435, .376, .041, 5.735, .044);
    }
    box(f, plinth, u, 6.529, 0, .827, .149, .847);
    box(f, relief, u, 7.061, 0, 1.017, 1.046, .931);
    box(f, trim, u, 8.065, 0, 1.062, 1.103, .842);
    box(f, plinth, u, 8.682, 0, 1.148, .151, 1);
    for (const t of [-1, 1]) for (let i = -4; i <= 4; i++)
      box(f, relief, u + i * .104, 8.061, t * .442, .052, .937, .079);
    box(f, relief, s * 2.561, 8.843, 0, .802, .533, .574);
    box(f, trim, s * 1.837, 9.044, 0, .672, .872, .612);
  }
  box(f, relief, 0, 7.123, 0, 6.087, .764, .742);
  box(f, plinth, 0, 6.786, 0, 5.951, .149, .838);
  box(f, trim, 0, 8.004, 0, 6.084, 1.058, .737);
  box(f, plinth, 0, 7.467, 0, 8.127, .146, 1.021);
  box(f, relief, 0, 8.68, 0, 6.068, .313, .839);
  box(f, trim, 0, 9.223, 0, 3.29, .808, .607);
  const p = (i: number, side: number) => f(1.18 * Math.cos(i * Math.PI / 18),
    9.596 + 1.093 * Math.sin(i * Math.PI / 18), side * .287);
  for (let i = 0; i < 18; i++) {
    relief.quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1));
    relief.triangle(p(i, 1), p(i + 1, 1), f(0, 9.596, .287));
    relief.triangle(p(i + 1, -1), p(i, -1), f(0, 9.596, -.287));
  }
  // Diffuse gold leaf stays legible on the shaded, east-facing panel.
  const gold = k.add(k.finish('Old Street gold leaf', 0xffde85, .134, .491, .47));
  const architrave = { ...k, gold };
  panel(architrave, f);
  panel(architrave, shift(f, 0, 0, Math.PI));
}
