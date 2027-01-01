import { front, length, planPoint, type Face, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import {
  easternKey, eastLanes, kangjiaCorners, westernKey, westLanes,
} from './space-shanghai-banks31-shiliupu-kangjia-plan';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// The 2026 photographs show a single short strip of granite at the
// wall feet, with slotted drains between the threshold stones.
function edge(k: Street, f: Face, w: number, depth: number, grates: boolean) {
  k.pavingBlock(f, k.paving, 0, .058, depth / 2 - .013, w + .036, depth + .059);
  const count = Math.ceil(w / .597), width = w / count;
  for (let i = 0; i < count; i++) {
    const x = w * ((i + .5) / count - .5);
    box(f, k.roof, x, .047, depth - .04, width - .017, .047, .145);
    if (i > 0)
      box(f, k.roof, x - width / 2, .051, depth * .451, .012, .025, depth * .79);
    if (!grates || i % 11 !== 2) continue;
    const g = shift(f, x, depth - .149);
    box(g, k.dark, 0, .067, 0, .441, .023, .161);
    for (let j = -3; j <= 3; j++) box(g, k.frame, j * .057, .082, 0, .016, .009, .159);
  }
}

function cutout(k: Street, f: Face) {
  box(f, k.dark, 0, 1.575, .116, .358, .466, .194);
  box(f, k.roof, 0, 1.563, .207, .327, .434, .051);
  box(f, k.dark, 0, 1.604, .224, .184, .084, .052);
  for (const x of [-.137, .136]) cap(f, k.frame, x, 1.477, .232, .024, .079, .026);
  k.roof.chain([f(.041, .091, .093), f(.041, 1.588, .093), f(.027, 1.983, .152),
    f(.052, 2.74, .126), f(.115, 2.986, .168)], .052);
}

function hooks(k: Street, f: Face, w: number, seed: number) {
  const n = 1 + Math.floor(w / 5);
  const dx = (w - .497) / n;
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * dx;
    box(f, k.roof, u, 3.064, .114, .058, .059, .37);
    k.dark.strut(f(u, 2.842, .033), f(u, 3.061, .223), .032);
    if (i === n) continue;
    for (const d of [.192, .267]) {
      const path = Array.from({ length: 7 }, (_, j) => {
        const t = j / 6;
        const sag = .139 + .061 * Math.sin(i + d * 11 + seed);
        return f(u + t * dx, 3.112 - 4 * t * (1 - t) * sag, d);
      });
      k.dark.chain(path, .031);
    }
  }
}

function strip(host: string, key: string, list: number[], anchor: Point, sides: number[],
  depth: number[], wire: number[]) {
  return street(host, key, list, anchor, k => {
    list.forEach((id, i) => {
      const p = kangjiaCorners(id, k.outline(id).map(([x, z]) =>
        [x + anchor[0], z + anchor[1]])).map(([x, z]) => planPoint(k.f, x, z));
      const j = sides[i];
      const a = p[j], b = p[(j + 1) % p.length], w = length(a, b), f = front(a, b);
      edge(k, f, w, depth[i], true);
      if (wire.includes(i)) {
        hooks(k, f, w, i);
        cutout(k, shift(f, -.5 * w + .128, .038));
      }
      const j2 = (j + 1) % p.length, c = p[(j2 + 1) % p.length];
      edge(k, front(b, c), length(b, c), .316, false);
    });
  }, [0, 0, 0]);
}

export const kangjiaWestStreet = strip(westernKey, 'shiliupuKangjiaWestStreet', westLanes,
  [-724.323, 2946.201], [2, 0, 0, 3], [.496, .426, .461, .415], [0, 2]);
export const kangjiaEastStreet = strip(easternKey, 'shiliupuKangjiaEastStreet', eastLanes,
  [-659.324, 2954.738], [1, 1, 2], [.496, .629, .497], [1, 2]);
