import { cornice, top, type Haiqi } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import type { Paint } from './space-shanghai-banks31-dongjiadu-haiqi-windows';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';

function antenna(m: Paint, f: Face, roof: number, low: boolean) {
  const tip = roof + (low ? 2.735 : 4.116);
  m.iron.strut(f(0, roof - .876), f(0, tip), .156, 5);
  for (const s of both) {
    m.iron.strut(f(.565 * s, roof), f(.068 * s, tip - 1.053), .067);
    box(m.plinth, s * .271, roof + .947, 0, .077, 2.55, .813, f);
  }
  box(m.glow, 0, tip - .04, 0, .169, .136, .169, f);
}

export function liftHead(m: Paint, f: Face, b: Haiqi) {
  const h = cornice(b), roof = top(b);
  const low = b.side === 'low', wide = b.side === 'north';
  const w = wide ? 8.921 : low ? 6.476 : 7.581;
  const d = wide ? 9.047 : 8.631;
  for (const x of b.lift) {
    const e = turn(f, x, wide ? -9.062 : -6.713, 0);
    box(m.tile, 0, h + b.plant * .364, 0, w, b.plant * .811, d, e);
    box(m.trim, 0, h + b.plant * .748, 0, w + .286, .392, d + .274, e);
    for (const s of both) {
      const g = turn(e, 0, d / 2 * s, s === 1 ? 0 : Math.PI);
      panel(m.plant, 0, h + b.plant * .482, .083, w * .852, b.plant * .419, g);
      for (let j = 0; j < 5; j++)
        box(m.trim, 0, h + b.plant * (.286 + .091 * j), .237, w * .915, .184, .484, g);
      box(m.tile, 0, h + b.plant * .556, .294, 2.541, b.plant * .86, 1.141, g);
      panel(m.glass, 0, h + b.plant * .638, .914, 1.03, 1.338, g);
      if (low) {
        box(m.trim, 0, h + 1.389, .846, w + 1.687, .319, 1.727, g);
        box(m.trim, 0, h + 2.613, .648, w + .627, .324, 1.367, g);
      }
    }
    box(m.roof, 0, roof - .718, 0, 2.314, 1.162, d - 1.017, e);
    box(m.trim, 0, roof - .085, .011, 2.812, .17, d + 2.278, e);
    for (const s of both) {
      box(m.plant, s * 2.286, h + .827 * b.plant, 0, 1.366, .973, d - 2.243, e);
      for (const z of [-2, 0, 2])
        box(m.iron, s * 2.286, h + .827 * b.plant + .501, z, .945, .086, 1.071, e);
    }
    antenna(m, turn(e, 0, .752, 0), roof, low);
  }
}

export function parapet(m: Paint, f: Face, w: number, h: number) {
  box(m.tile, 0, h + .389, -.079, w + .115, .832, .271, f);
  box(m.trim, 0, h + .816, -.052, w + .173, .145, .317, f);
}
