import { gardenFloor } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import type { Paint } from './space-shanghai-banks31-dongjiadu-haiqi-windows';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

function portal(m: Paint, f: Face, grade: number) {
  const w = 3.046, head = grade + 3.186;
  sheet(m.door, f, grade + .084, head + .321, -w, w, .131, 0, 0, 5, 1);
  for (const s of both) {
    jamb(m.plinth, f, (w + .317) * s, grade - .145, head + .429, .786, .725);
    box(m.glow, (w + .269) * s, grade + 2.186, .794, .238, .664, .169, f);
    for (const y of [grade + 1.842, grade + 2.535])
      box(m.iron, (w + .269) * s, y, .799, .261, .059, .207, f);
    for (const x of [1.135, 2.108, 2.948]) jamb(m.iron, f, s * x, grade + .056, head, .086, .253);
    box(m.trim, s * .173, grade + 1.434, .382, .062, 1.124, .084, f);
    for (const y of [grade + 1.011, grade + 1.882]) box(m.trim, s * .173, y, .278, .081, .089, .237, f);
    m.iron.strut(f(s * 2.387, head + .235, 1.711), f(s * 2.387, head + 1.471, .187), .048, 5);
  }
  box(m.iron, 0, grade + 1.45, .186, .074, 2.686, .147, f);
  box(m.iron, 0, grade + 2.765, .224, 6.06, .119, .152, f);
  box(m.roof, 0, grade + .018, .592, 6.141, .187, 1.314, f);
  box(m.iron, 0, grade + .109, .615, 3.192, .067, .739, f);
  box(m.iron, 0, head + .238, .968, 7.741, .289, 2.026, f);
  box(m.trim, 0, head + .301, 1.971, 7.805, .171, .129, f);
  box(m.glow, 0, head + .084, 1.712, 5.822, .059, .133, f);
}

function casement(m: Paint, f: Face, w: number, tall: boolean) {
  const sill = tall ? .48 : 1.302, top = tall ? 3.834 : 3.367;
  const n = Math.max(2, Math.round(w / 1.18));
  const r = w / 2;
  sheet(tall ? m.door : m.glass, f, sill, top, -r, r, .074, 0, 0, n, 1);
  for (let i = 1; i < n; i++)
    panel(m.iron, w * (i / n - .5), (sill + top) / 2, .152, .081, top - sill, f);
  for (const s of both) jamb(m.iron, f, s * r, sill, top, .119, .199);
  box(m.roof, 0, sill - .045, .176, w + .341, .133, .396, f);
  box(m.iron, 0, top + .01, .118, w + .211, .133, .244, f);
  if (tall) panel(m.iron, 0, top - .873, .18, w, .115, f);
}

export function groundFloor(m: Paint, f: Face, w: number, door: number | undefined, shop: boolean) {
  if (w < 3.292) return;
  if (door !== undefined) portal(m, turn(f, door, 0, 0), -.038);
  const n = Math.max(1, Math.floor(w / (shop ? 5.162 : 4.544)));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + .5) - w / 2;
    if (door !== undefined && Math.abs(x - door) < step * .5 + 3.753) continue;
    casement(m, turn(f, x, 0, 0), Math.min(4.135, step * (shop ? .738 : .514)), shop);
  }
  if (shop) {
    box(m.iron, 0, gardenFloor - 1.031, .18, w - .652, .79, .386, f);
    box(m.trim, 0, gardenFloor - .674, .232, w - .596, .115, .606, f);
    panel(m.glow, 0, gardenFloor - 1.345, .389, w - 1.17, .063, f);
  }
}
