import { between, length, offsetPoint } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { jingmi, type Jingmi } from './space-shanghai-banks31-shiliupu-jingmi-kit';
import { deckDepth, deckLine, deckSupports, deckWidth, railAt } from './space-shanghai-banks31-shiliupu-jingmi-line';

function walkway(k: Jingmi) {
  const { f, dark, timber, white, roof } = k;
  const { p, height, first, last } = deckLine;
  const teal = k.add(k.finish('Turquoise railing posts', 0x1d787a, .291, .394, .076));
  const n = p.length - 1;
  const point = (i: number, d: number, y: number): Vec3 => {
    const [u, v] = offsetPoint(p, i, d);
    return f(u, height[i] + y, v);
  };
  function band(m: Members, centre: number, width: number, lo: number, hi: number,
    gate = false, inlay?: Members) {
    const l = centre - width / 2, r = centre + width / 2;
    const top = (i: number) => point(i, l, hi), edge = (i: number) => point(i, r, hi);
    const low = (i: number) => point(i, l, lo), base = (i: number) => point(i, r, lo);
    for (let i = 0; i < n; i++) {
      if (gate && i >= first && i < last) continue;
      const j = i + 1;
      // Split the walking surface along the inlay. A second, flatter
      // strip would cut through the diagonals on a banked turn.
      if (inlay) {
        const a = point(i, -.053, hi), b = point(i, .053, hi);
        const c = point(j, .053, hi), d = point(j, -.053, hi);
        m.quad(top(i), a, d, top(j));
        inlay.quad(a, b, c, d);
        m.quad(b, edge(i), edge(j), c);
      } else m.quad(top(i), edge(i), edge(j), top(j));
      m.quad(low(i), low(j), base(j), base(i));
      m.quad(base(i), base(j), edge(j), edge(i));
      m.quad(low(i), top(i), top(j), low(j));
    }
    m.quad(low(0), base(0), edge(0), top(0));
    m.quad(low(n), top(n), edge(n), base(n));
    if (gate) {
      m.quad(low(last), base(last), edge(last), top(last));
      m.quad(low(first), top(first), edge(first), base(first));
    }
  }
  band(white, 0, deckWidth, -deckDepth, -.048);
  band(roof, 0, 2.608, -.061, 0, false, timber);
  for (const s of [-1, 1]) {
    const d = s * railAt;
    const gate = s < 0;
    band(white, d, .184, -.051, .081, gate);
    band(timber, d, .121, 1.099, 1.186, gate);
    for (let i = 0; i <= n; i++) {
      if (gate && i > first && i < last) continue;
      const heavy = i % 4 === 0 || i === n;
      (heavy ? teal : dark).strut(point(i, d, .062), point(i, d, 1.122), heavy ? .092 : .054);
      if (i === n || (gate && i === first)) continue;
      const u = offsetPoint(p, i, d), v = offsetPoint(p, i + 1, d);
      const count = Math.max(1, Math.round(length(u, v) / .171));
      for (let j = 1; j < count; j++) {
        const t = j / count, [x, z] = between(u, v, t), y = height[i] * (1 - t) + height[i + 1] * t;
        dark.strut(f(x, y + .075, z), f(x, y + 1.111, z), .042, 3);
      }
    }
  }
  // The central span crosses a lower path. Its supports stand on the
  // lawns at either side of that path, not in the crosswalk.
  for (const { i, at: [x, z], side, top, radius } of deckSupports) {
    if (side) {
      roof.strut(f(x, -.42, z), f(x, .463, z), 2 * radius, 8);
      teal.strut(f(x, .343, z), f(x, top, z), .148, 8);
      teal.strut(f(x, top * .51, z), point(i, side * .734, -deckDepth + .067), .09, 6);
      continue;
    }
    const mid = Math.max(.452, top - .869);
    roof.strut(f(x, -.42, z), f(x, .571, z), 2 * radius, 8);
    teal.strut(f(x, .352, z), f(x, mid + .081, z), .353, 8);
    for (const s of [-1, 1])
      teal.strut(f(x, mid - .125, z), point(i, .907 * s, -deckDepth + .067), .147, 6);
  }
}

export const jingmiDeck = jingmi('Deck', walkway);
