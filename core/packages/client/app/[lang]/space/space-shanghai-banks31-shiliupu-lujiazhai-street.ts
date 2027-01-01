import { front, length, offsetPoint, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { strips, type Home } from './space-shanghai-banks31-shiliupu-lujiazhai-plan';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { pavement } from './space-shanghai-banks31-shiliupu-xueyuan-kerbs';

function cable(k: Street, f: Face, width: number, h: Home) {
  const n = Math.ceil(h.bays / 2);
  const step = (width - .391) / n;
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * step;
    box(f, k.roof, u, 3.426, .134, .053, .089, .407);
    k.dark.strut(f(u, 3.235, .023), f(u, 3.424, .331), .034);
    if (i === n) continue;
    for (const d of [.218, .311]) {
      const sag = .209 + .044 * Math.sin(h.way + i + 11 * d);
      k.dark.chain(Array.from({ length: 6 }, (_, j) => {
        const t = j / 5;
        return f(u + step * t, 3.486 - 4 * t * (1 - t) * sag, d);
      }), .026);
    }
  }
}

function fittings(k: Street, h: Home, x: number, z: number) {
  const first = h.ring, closed = [first[3], ...first, first[0]];
  // The ground and both faces of the hollow kerb share the same miter
  // so there is no missing square at the end of a narrow house.
  const edge = first.map((_, i) => offsetPoint(closed, i + 1, -.496));
  pavement(k, edge, .066, []);
  const [sw, nw, ne, se] = first.map(([a, b]): [number, number] => [a - x, b - z]);
  cable(k, front(se, sw), length(se, sw), h);
  if (h.way % 3 !== 0) cable(k, front(nw, ne), length(nw, ne), h);
  const side = front(ne, se);
  const g = shift(side, length(ne, se) * .416, 0);
  box(g, k.pier, 0, 2.353, .114, .373, .296, .179);
  box(g, k.roof, 0, 2.378, .199, .317, .164, .062);
  k.dark.chain([g(.119, .184, .106), g(.119, 2.381, .106), g(.117, 3.533, .124),
    g(.086, 3.574, .063)], .033);
  if (h.way % 2 === 1) {
    box(g, k.dark, -.062, 3.659, .284, .091, .091, .597);
    box(g, k.roof, -.062, 3.623, .478, .294, .142, .397);
    box(g, k.warm, -.062, 3.551, .478, .22, .056, .327);
  }
}

export const lujiazhaiStreet = strips.map(({ key, homes, pin }) =>
  street(key, key + 'Street', homes.map(h => h.way), pin, k => {
    for (const h of homes) fittings(k, h, pin[0], pin[1]);
  }, [0, 0, 0]));
