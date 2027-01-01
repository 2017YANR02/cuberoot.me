import { front, length, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { end, living, stairs } from './space-shanghai-banks31-shiliupu-dongye-flats';
import { residential, type Block, type Tower } from './space-shanghai-banks31-shiliupu-dongye-kit';
import { podium } from './space-shanghai-banks31-shiliupu-dongye-shop';

function roofLine(k: Tower, f: Face, w: number, open: boolean) {
  const { top, pier, roof, frame } = k;
  box(f, pier, 0, top + .37, -.018, w + .25, .717, .351);
  box(f, roof, 0, top + .764, -.026, w + .376, .143, .426);
  if (!open) return;
  box(f, pier, 0, top + 1.675, -.051, w + .226, .271, .322);
  const count = Math.ceil(w / 3.875);
  for (let i = 0; i <= count; i++) {
    const u = (w - .426) * (i / count - .5);
    box(f, frame, u, top + 1.158, -.015, .184, .917, .192);
  }
}

function lift(k: Tower, f: Face) {
  const { top, pier, plant, dark, roof, frame } = k;
  const h = k.side === 'east' ? 5.466 : 4.185;
  box(f, pier, 0, top + h / 2, -11.988, 8.437, h, 6.64);
  box(f, roof, 0, top + h, -11.988, 8.733, .268, 6.94);
  for (const x of [-2, 2]) {
    box(f, plant, x, top + h - 1.814, -8.575, 3.179, 2.127, .249);
    box(f, dark, x, top + h - .712, -8.461, 3.348, .174, .307);
  }
  box(f, pier, 1.425, top + h + .89, -11.448, 3.487, 1.623, 3.576);
  frame.strut(f(1.587, top + h + 1.58, -11.288), f(1.587, top + h + 5.737, -11.288), .111, 6);
  k.cooling(f, -.506, -4.746, top + .135, 2, 2.871);
}

// The street tower is L-shaped above the three commercial floors. Its
// projecting north stair wing returns towards the courtyard on the south.
function streetTower(ring: Plan) {
  const face = front(ring[3], ring[0]);
  const f = shift(face, -length(ring[3], ring[0]) / 2, 0);
  const upper = [[.384, -.829], [.384, -29.401], [21.938, -29.401],
    [21.938, -19.293], [18.729, -19.293], [18.729, -.829]];
  return upper.map(([u, d]) => planPoint(f, u, d));
}

function wing(k: Tower, f: Face, w: number) {
  for (let n = 0; n < k.count; n++) {
    const y = k.base + n * k.pitch;
    sheet(k.flat, f, y + .728, y + 2.788, .772 - w / 2, w / 2 - .279, .064, 0, 0, 3, 1);
    box(f, k.pier, 0, y + .176, .392, w - .044, .529, .918);
    box(f, k.frame, 0, y + 1.053, .749, w - .047, .081, .082);
    for (const s of [-1, 0, 1]) {
      const x = s * (w / 2 - .132);
      sheet(k.dark, f, y + .428, y + 1.06, x - .044, x + .044, .767);
    }
  }
}

function apartment(row: Block): ShanghaiSite {
  return {
    key: row.key, ways: [row.way],
    build(lots, material, font) {
      const k = residential(row, lots, material, font);
      const plan = k.outline(row.way);
      podium(k, plan);
      const tall = row.side === 'east';
      const body = tall ? streetTower(plan) : plan;
      k.slab(body, k.base + .073, k.top - k.base + .026, k.pier);
      k.slab(body, k.top + .076, .114, k.roof);
      sides(body, (a, b, i, w) => {
        const f = front(a, b);
        if (i === body.length - 1) {
          living(k, f, w);
          lift(k, f);
        } else if (i === 1) stairs(k, f, w);
        else if (tall && i === 3) wing(k, f, w);
        else end(k, f, w);
        roofLine(k, f, w, i !== 3 && i !== body.length - 1);
      });
      return k.complete();
    },
  };
}

export const shiliupuDongyeSites: ShanghaiSite[] = [
  apartment({ key: 'shiliupuDongyeEast', way: 447024818, pin: [-497.7, 3231.65], levels: 28, side: 'east' }),
  apartment({ key: 'shiliupuDongyeCentre', way: 447024803, pin: [-521.85, 3239.2], levels: 20, side: 'centre' }),
  apartment({ key: 'shiliupuDongyeWest', way: 447024820, pin: [-552.9, 3233.5], levels: 25, side: 'west' }),
];
