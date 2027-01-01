import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import {
  arcade, arcadeKey, arcadeWay, cornerLots, east, eastLots, laneAxis, south,
} from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import { stoneVerge } from './space-shanghai-banks31-shiliupu-danfeng-lane-walk';
import type { Span } from './space-shanghai-banks31-shiliupu-lane-kit';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { wutongSign } from './space-shanghai-banks31-shiliupu-wutong-sign';

function services(k: Street, rubber: Members, f: Face, drop: boolean) {
  const { roof, dark } = k;
  const d = .31;
  box(f, roof, 0, 3.039, .211, .092, .093, .493);
  dark.strut(f(0, 2.792, .041), f(0, 3.011, .378), .046);
  if (!drop) return;
  const at = shift(f, .036, .124);
  roof.chain([at(0, -.121), at(0, 2.59), f(.031, 2.881, d)], .076, 5);
  box(at, k.dark, 0, 1.785, 0, .441, .635, .234);
  box(at, k.frame, 0, 1.786, .076, .401, .603, .134);
  box(at, k.dark, 0, 1.883, .141, .219, .123, .048);
  box(at, k.roof, 0, 1.877, .171, .129, .059, .024);
  for (const s of [-1, 1]) {
    const u = s * .12;
    rubber.chain([at(u, 2.08, .049), at(u, 2.442, .049), at(u, 2.711, .164), at(u, 3.058, .24)], .032);
  }
  const loop = Array.from({ length: 15 }, (_, i) =>
    f(.137 + Math.cos(i * .473) * .213, 2.897 + Math.sin(i * .473) * .193, .364 + i * .003));
  rubber.chain(loop, .029);
}

// Each span has its own brackets. No low cable traverses either of
// the arched lane openings or the Wutong Road carriageway.
function line(k: Street, rubber: Members, span: Span, west: boolean, count: number, seed: number) {
  const [n, s, e, w] = span;
  const f = shift(k.f, (n + s) / 2, west ? e : w, west ? Math.PI : 0);
  const width = s - n;
  const supports = Array.from({ length: count + 1 }, (_, i) => (i / count - .5) * (width - 1.118));
  for (const [i, x] of supports.entries()) {
    services(k, rubber, shift(f, x, 0), (i + seed) % 3 === 1);
    if (i === 0) continue;
    const start = supports[i - 1];
    for (let j = 0; j < 4; j++) {
      const sag = .115 + Math.sin((seed + i) * 2.819 + j) * .073 + .05 * j;
      const divisions = j === 3 ? 7 : 5;
      const points = Array.from({ length: divisions + 1 }, (_, l) => {
        const t = l / divisions;
        return f(start + t * (x - start), 3.082 - sag * 4 * t * (1 - t), .201 + j * .065);
      });
      (j === 3 ? k.dark : rubber).chain(points, j ? .026 : .049);
    }
  }
  stoneVerge(k, span, west);
}

function overhead(k: Street, cable: Members, n: number, s: number, a: number, b: number) {
  for (const [x, z, sign] of [[n, a, -1], [s, b, 1]]) {
    const f = shift(k.f, x, z, sign < 0 ? Math.PI : 0);
    box(f, k.roof, 0, 6.368, .389, .079, 1.058, .15);
    box(f, k.dark, 0, 6.789, .405, .758, .064, .094);
    k.roof.strut(f(0, 6.231, .012), f(0, 6.781, .389), .067);
  }
  for (let j = -1; j <= 1; j++) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      return k.f(n + t * (s - n) + j * .239, 6.807 - (.198 + .023 * j) * 4 * t * (1 - t),
        a - .405 + t * (b - a + .81));
    });
    cable.chain(points, .024);
  }
}

export const danfengStreet = street(arcadeKey, 'shiliupuDanfengStreet', [arcadeWay, cornerLots[1], ...eastLots],
  [-818.71, 2700.44], k => {
    const rubber = k.add(k.finish('Old cable', 0x302c2c, .072, .83, .026));
    arcade.forEach((span, i) => line(k, rubber, span, true, [7, 4, 2][i], 5 * i));
    line(k, rubber, south[0], true, 8, 1);
    east.forEach(([span], i) => line(k, rubber, span, false, [3, 3, 2][i], 1 + i));
    overhead(k, rubber, 49.792, 51.261, arcade[1][2], east[0][0][3]);
    overhead(k, rubber, 110.173, 111.217, south[0][2], east[1][0][3]);
    overhead(k, rubber, 124.94, 123.062, south[0][2], east[2][0][3]);
    wutongSign(k, shift(k.f, 128.132, -8.467, -Math.PI / 2));
  }, laneAxis);
