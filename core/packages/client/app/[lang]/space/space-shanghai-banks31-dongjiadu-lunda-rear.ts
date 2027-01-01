import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { between, front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The SW court has a deep stone stair core. Two narrow window columns
// lead up to the only rounded bay on this side, on the last two levels.
function core(k: StreetBlock, f: Face, w: number, deck: number, pitch: number, eave: number) {
  const { m } = k;
  const cap = eave - pitch * 2;
  const room = 10.217;
  sheet(m.glass, f, room, deck, -w / 2, w / 2, 0, 0, 0, 4, 3);
  for (const s of both)
    jamb(m.stone, f, s * (w / 2 - .292), room, cap, .692, .39);
  for (let j = 0; j < 3; j++) {
    const y = room + (deck - room) * j / 3;
    box(m.stone, 0, y + .31, .193, w, .799, .537, f);
    panel(m.iron, 0, y + 2.861, .081, w, .116, f);
  }
  panel(m.iron, 0, (room + deck) / 2, .094, .137, deck - room, f);
  sheet(m.stone, f, deck - .046, cap, -w / 2, w / 2, 0, 0, 0, w, cap - deck);
  const n = 11, h = (cap - deck) / n;
  for (let i = 0; i < n; i++) {
    for (const side of both) {
      const y = deck + (i + .479) * h, u = side * 1.144;
      sheet(m.glass, f, y - .747, y + .747, u - .797, u + .797, .046, i, 7, i + 1, 8);
      box(m.trim, u, y - .774, .146, 1.743, .114, .338, f);
      panel(m.roof, u, y + .692, .077, 1.588, .158, f);
    }
  }
  const profile = (i: number) => {
    const a = (i / 8 - .5) * Math.PI / 2;
    return planPoint(f, w * .7071 * Math.sin(a), w * (.7071 * Math.cos(a) - .5));
  };
  const ring: Plan = Array.from({ length: 9 }, (_, i) => profile(i));
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1], b = ring[i], e = front(b, a), half = length(a, b) / 2;
    sheet(m.glass, e, cap, eave, -half, half, 0, i - 1, 0, i, 2);
    panel(m.iron, -half, (eave + cap) / 2, .079, .071, eave - cap, e);
    for (let j = 0; j < 2; j++) {
      const y = cap + pitch * j;
      panel(m.iron, 0, y + 1.967, .071, 2 * half, .13, e);
      box(m.stone, 0, y + .331, .092, 2 * half + .043, .792, .343, e);
    }
    box(m.trim, 0, eave - .331, .135, 2 * half + .056, .763, .412, e);
  }
  k.slab(ring, cap - .117, .277, m.stone);
  k.slab(ring, eave - .199, .318, m.roof);
}

export function lundaCourt(k: StreetBlock, p: Plan, deck: number, pitch: number, eave: number) {
  const { m } = k;
  const [a, b, c] = p.slice(4, 7);
  const left = between(b, c, 4.241 / length(b, c)), right = between(b, a, 4.241 / length(b, a));
  const low = 10.217;
  k.slab([right, b, left], low - .24, .459, m.stone);
  k.slab([right, b, left], eave - .182, .282, m.roof);
  core(k, front(right, left), length(right, left), deck, pitch, eave);
  for (const side of both) {
    const q = side > 0 ? a : b, r = side > 0 ? b : c;
    const e = front(q, r), w = length(q, r);
    sheet(m.stone, e, .138, low + .016, -w / 2, w / 2, 0, 0, 0, w, low);
    const v = side > 0 ? .933 : .679;
    for (let j = 0; j < 2; j++) {
      const u = (w / 2 - 2.283 - j * 4.518) * side;
      sheet(m.door, e, .151, low - .473, u - 1.696, u + 1.696, .119, 0, 0, 2, 2);
      box(m.stone, u, 5.136, .168, 3.583, .82, .382, e);
      box(m.iron, u, 2.491, .202, .129, 4.819, .154, e);
      jamb(m.stone, e, u + side * 1.962, .133, low, .783, v);
    }
    if (side < 0) {
      box(m.stone, -w / 2 + 1.448, low * .697, 1.352, 3.4, low * 1.443, 2.983, e);
      box(m.roof, -w / 2 + 1.448, low * 1.431, 1.352, 3.589, .291, 3.162, e);
    }
    const start = side > 0 ? a : left, end = side > 0 ? right : c;
    const f = front(start, end), width = length(start, end), span = width / 3;
    sheet(m.glass, f, low - .128, eave, -width / 2, width / 2, 0, 0, 0, 9, 16);
    for (let j = 0; j <= 3; j++)
      jamb(m.stone, f, (j / 3 - .5) * (width - .811), low, eave, .854, .713);
    for (let j = 0; j < 16; j++) {
      const y = low + (eave - low) * j / 16;
      panel(m.stone, 0, y + .416, .234, width, 1.052, f);
      panel(m.iron, 0, y + 3.157, .116, width, .14, f);
      panel(m.trim, 0, y + .886, .266, width, .163, f);
    }
    if (side < 0) {
      const u = -span * .798;
      box(m.plant, u, 40.282, .821, 2.067, 67.241, 1.728, f);
      for (const s of both) panel(m.iron, u + .879 * s, 40.12, 1.697, .113, 66.852, f);
    }
    box(m.trim, 0, low, .364, width + .212, .582, .94, f);
    box(m.stone, 0, eave - .229, .264, width + .119, .614, .711, f);
  }
}
