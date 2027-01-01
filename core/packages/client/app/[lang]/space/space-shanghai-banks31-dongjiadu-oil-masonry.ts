import { both, jamb, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

type Paint = Wharf['m'];

// The restaurant looks over the two stair flights. A tall four-light
// opening on the dining level sits below a narrow upper sash. Both have
// a contrasting stone head, unlike the plain headers of the west mill.
export function casement(m: Paint, f: Face, j: number, row: number,
  u: number, y0: number, width: number, height: number, restaurant: boolean, short: boolean) {
  if (restaurant && row === 0 && [2, 5, 6].includes(j)) return;
  const upper = restaurant && row === 2;
  const a = (upper ? .165 : restaurant ? .372 : .242) * width;
  const h = upper ? height * .753 : height, y = y0 + (upper ? .239 : 0);
  sheet(m.glass, f, y, y + h, u - a, u + a, .047, 0, 1, restaurant && !upper ? 4 : 2, 2);
  const head = restaurant ? m.pale : m.iron;
  const ledge = short ? .182 : .231;
  box(head, u, y + h + .038, .073, 2 * a + .237, upper ? .233 : .126, ledge, f);
  box(head, u, y - .053, .079, 2 * a + .166, .117, ledge + .042, f);
  for (const s of both) {
    jamb(m.iron, f, u + s * (a - .033), y, y + h, .079, .094);
    if (restaurant && !upper)
      panel(m.iron, u + s * a / 2, y + h / 2, .108, .064, h, f);
  }
  panel(m.iron, u, y + h * (restaurant ? .239 : .716), .119, 2 * a, .092, f);
  panel(m.iron, u, y + h / 2, .114, .097, h, f);
}

export function downpipe(m: Paint, f: Face, x: number, low: number, high: number) {
  const bend = x < 0 ? -.393 : .393;
  m.iron.chain([f(x, low, .17), f(x, high - .76, .17),
    f(x + bend, high - .576, .171), f(x + bend, high, .17)], .106, 6);
  for (let y = low + .574; y < high - .782; y += 2.903)
    box(m.iron, x, y, .134, .156, .062, .212, f);
}

// The long west shopfront has a white sign band, a continuous transom,
// and pairs of narrow upper doors that stand in line with the brick piers.
export function millLobby(m: Paint, f: Face, w: number) {
  const a = w / 2, h = 7.284, end = a - .413;
  sheet(m.shop, f, .094, h, -end, end, .093, 0, 0, 6, 2);
  for (let j = -3; j <= 3; j++) {
    const x = j / 3 * end;
    jamb(m.iron, f, x, .079, h, .093, .213);
    if (Math.abs(j) !== 3) continue;
    panel(m.ochre, x, .319, .221, .138, .469, f);
    box(m.red, x + Math.sign(j) * .208, 3.691, .083, .394, 7.623, .213, f);
  }
  box(m.iron, 0, 3.463, .171, w - .793, .18, .16, f);
  box(m.iron, 0, h, .157, w - .728, .15, .288, f);
  for (const j of both)
    panel(m.bronze, j * .171, 1.628, .214, .061, 1.262, f);
  box(m.pale, 0, 4.033, .203, w - .054, .88, .428, f);
  box(m.ochre, 0, 3.616, .297, w - .022, .113, .419, f);
  panel(m.light, 0, 3.578, .523, w - .477, .036, f);
}

export function stairEaves(m: Paint, f: Face, w: number, roof: number) {
  box(m.iron, 0, 10.037, .137, w + .076, .189, .457, f);
  panel(m.light, 0, 9.965, .383, w - .239, .048, f);
  box(m.pale, 0, roof - .224, .072, w, .274, .312, f);
  for (const x of [-13.714, .094, 12.893]) downpipe(m, f, x, .076, roof - .093);
  // The black granite dado has two broad courses below the stair.
  for (const y of [.196, .749]) {
    for (let j = 0; j < 12; j++)
      panel(m.slate, -8.835 + (j + .5) * 1.267, y, .127, 1.254, .538, f);
  }
  box(m.iron, -1.236, 1.057, .075, 15.195, .068, .211, f);
}
