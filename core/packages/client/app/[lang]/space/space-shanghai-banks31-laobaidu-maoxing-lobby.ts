import { both, type MaoxingKit } from './space-shanghai-banks31-laobaidu-maoxing-kit';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// A quarter cylinder rolls up and away from the underside of the porch.
// Its end plates turn inside the two open marble portals.
function shell(k: MaoxingKit, f: Face) {
  const { box, ivory, aluminium, paint } = k;
  const r = 1.998, d = 3.217, y = 5.265, w = 3.012;
  const curve = (x: number, i: number) => f(x, y - r * Math.cos(i * Math.PI / 24), d + r * Math.sin(i * Math.PI / 24));
  for (let i = 0; i < 12; i++) {
    paint.quad(curve(-w, i), curve(w, i), curve(w, i + 1), curve(-w, i + 1));
    for (const s of both) ivory.triangle(f(w * s, y, d), curve(w * s, i + (s > 0 ? 1 : 0)),
      curve(w * s, i + (s > 0 ? 0 : 1)));
  }
  for (const x of [-w, -w / 2, 0, w / 2, w]) {
    aluminium.chain(Array.from({ length: 13 }, (_, j) => curve(x, j)), .039);
  }
  box(ivory, f, 0, 3.265, d / 2, w * 2, .235, d + .019);
  box(ivory, f, 0, 3.492, d - .131, w * 2, 1.788, .271);
  box(aluminium, f, 0, y - .014, d + .884, w * 2 + .057, .062, 2.301);
}

export function lobby(k: MaoxingKit, f: Face, n: number) {
  const { box, red, light, stone, glass, aluminium, ivory, charcoal } = k;
  box(red, f, 0, .026, .16, 8.272, 3.321, .331);
  sheet(charcoal, f, .157, 3.044, -2.477, 2.477, .34);
  sheet(glass, f, .24, 2.93, -2.393, 2.393, .373, 0, 0, 4, 1);
  for (let j = -2; j <= 2; j++) box(aluminium, f, 1.18 * j, .23, .407, .081, 2.74, .091);
  box(aluminium, f, 0, 2.563, .41, 4.783, .093, .082);
  for (let i = 0; i < 3; i++) box(stone, f, 0, .024 + .08 * i, 1.337 - i * .167, 6.372, .084, 2.673 - i * .334);
  for (const s of both) {
    for (const d of [.356, 2.961]) box(red, f, s * 3.639, -.363, d, .992, 7.302, .732);
    for (const [a, b] of [[.023, .839], [2.782, 3.964], [6.416, 6.939]]) {
      box(red, f, s * 3.639, a, 1.656, .983, b - a, 1.989);
    }
    box(stone, f, s * 3.639, 6.923, 1.66, 1.042, .119, 3.447);
    box(aluminium, f, s * .193, 1.027, .567, .042, .813, .054);
    for (const y of [1.103, 1.742]) box(ivory, f, s * .193, y, .489, .041, .065, .203);
    box(aluminium, f, s * 2.716, 1.226, .381, .238, .646, .113);
    box(light, f, s * 2.716, 1.314, .445, .183, .474, .046);
    for (const d of [.967, 2.636]) box(light, f, s * 2.42, 3.228, d, .283, .038, .288);
  }
  box(red, f, 0, 6.416, 2.963, 6.343, .523, .711);
  box(stone, f, 0, 6.923, 2.959, 6.329, .121, .814);
  box(charcoal, f, -3.637, 1.653, 3.366, .61, .811, .092);
  for (let i = 0; i < n; i++) box(ivory, f, -3.636 + .181 * (i - (n - 1) / 2), 1.855, 3.419, .075, .371, .039);
  shell(k, f);
}
