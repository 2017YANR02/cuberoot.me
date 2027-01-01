import type { Material } from 'three';
import {
  addresses, foyers, podium, podiumLevels, type Shaft,
} from './space-shanghai-banks31-dongjiadu-fuxin-plan';
import type { Paint } from './space-shanghai-banks31-dongjiadu-fuxin-windows';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { arch } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { localFace, type block, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export function palette({ g, finish }: ReturnType<typeof block>, solar = false): Paint {
  const batch = (m: Material) => new Members(g, m);
  return {
    pink: batch(exteriorFinish(finish('Salmon tile', 0xc88772, .052, .693, .074), 'cladding')),
    grey: batch(exteriorFinish(finish('Ash tile', 0x999391, .063, .729, .079), 'cladding')),
    white: batch(finish('White mouldings', 0xe7dfcf, .065, .593, .106)),
    sill: batch(finish('Shaded sills', 0xb7b0a4, .071, .733, .078)),
    dark: batch(finish('Bronze frame', 0x493e39, .338, .456, .081)),
    steel: batch(finish('Drainage', 0x968d7e, .361, .502, .116)),
    roof: batch(exteriorFinish(finish('Grey roofing', 0x53504f, .081, .676, .067), 'terrace')),
    vent: batch(exteriorFinish(finish('Air grilles', 0x70695f, .285, .579, .088), 'louvre')),
    window: batch(curtain(finish('White sashes', 0x859092, .327, .218, .001), 'apartment')),
    bay: batch(solar ? finish('Solar panels', 0x344766, .438, .247, .057)
      : curtain(finish('Tinted light', 0x617578, .334, .207, .001), 'pleat')),
    door: batch(curtain(finish('Offices', 0x55686a, .336, .236, .001), 'entrance')),
    light: batch(finish('Entry lamps', 0xffd592, .062, .476, 1.199)),
  };
}

export function doors(m: Paint, way: number, p: Plan) {
  const b = addresses.get('way/' + way)!;
  for (const g of foyers(p, b)) {
    const f = localFace(...g.centre, g.angle), w = g.w, r = w / 2;
    box(m.grey, 0, g.h - .243, g.d / 2 - .017, w, .486, g.d + .034, f);
    box(m.sill, 0, 3.26, .997, w + .416, .149, 2.173, f);
    box(m.dark, 0, 3.352, 1.046, w + .494, .066, 2.155, f);
    box(m.steel, 0, 3.267, 2.088, w + .522, .211, .111, f);
    sheet(m.door, f, .075, 3.116, .266 - r, r - .266, .214, 0, 0, 4, 1);
    box(m.dark, 0, 2.571, .247, w - .503, .108, .104, f);
    for (const s of both) {
      const x = s * (r - .206);
      box(m.pink, x, 1.64, .19, .361, 3.245, .584, f);
      box(m.white, x, .309, .22, .422, .583, .639, f);
      box(m.dark, x, 2.321, .501, .209, .523, .092, f);
      box(m.light, x, 2.324, .554, .132, .426, .087, f);
      box(m.dark, s * (r - .518), 1.636, .249, .107, 2.992, .123, f);
      box(m.dark, s * .047, 1.329, .241, .087, 2.51, .087, f);
      box(m.steel, s * .147, 1.435, .332, .04, .871, .055, f);
      m.steel.strut(f(s * (r - .326), 3.813, .034), f(s * (r - .326), 3.391, 1.934), .052, 6);
    }
  }
}

export function officeWindow(m: Paint, f: Face, level: number, w: number, round: boolean, trim = false) {
  const low = podiumLevels[level], high = podiumLevels[level + 1], y0 = low + .771;
  const rise = round ? Math.min(.833, w * .37) : 0;
  const y = high - .477 - rise, h = y - y0;
  sheet(m.door, f, y0, y, -w / 2, w / 2, .055, 0, 0, Math.max(2, Math.round(w / .801)), 1);
  for (const s of both) {
    panel(m.dark, s * w * .174, y0 + h / 2, .078, .062, h, f);
    if (trim) jamb(m.white, f, s * (w / 2 + .06), y0, y, .153, .175);
  }
  panel(m.steel, 0, y - h * .291, .089, w, .073, f);
  if (trim) box(m.white, 0, y0 - .068, .137, w + .421, .156, .254, f);
  if (round) {
    const p = (j: number) => f(w / 2 * Math.cos(j * Math.PI / 11), y + rise * Math.sin(j * Math.PI / 11), .061);
    for (let j = 0; j < 11; j++) m.bay.triangle(f(0, y, .061), p(j), p(j + 1));
    arch(f, m.white, y, -.016, w, rise, .154, .196, 11);
    panel(m.dark, 0, y, .082, w, .082, f);
    for (let i = 2; i < 10; i += 2) m.dark.strut(f(0, y, .093), p(i), .038);
    box(m.white, 0, high - .477 + .072, .12, .296, .288, .246, f);
  } else if (trim) box(m.white, 0, y + .066, .119, w + .322, .14, .194, f);
}

export function plinth(m: Paint, b: Shaft, i: number, f: Face, w: number) {
  // The returns against the narrow link have no projecting fittings.
  if (i === b.inner) return;
  const end = i === b.end, south = i === b.south;
  if (end) jamb(m.grey, f, 0, .205, podium - .081, w, .016);
  const count = end || south ? 5 : Math.max(1, Math.floor(w / 3.264));
  if (!b.returns.includes(i)) for (let j = 0; j < count; j++) {
    const x = w * ((j + .5) / count - .5);
    const a = turn(f, x, 0, 0), wide = end && j > 0 && j + 1 < count;
    const span = Math.min(w / count * .62, wide ? 2.671 : end ? 1.296 : south ? 2.541 : 2.216);
    for (let l = 0; l < 3; l++) {
      if (l === 0 && i === 9) continue;
      officeWindow(m, a, l, span, wide && l !== 1, end);
    }
    if (south && j + 1 < count) {
      const u = x + w / (2 * count);
      jamb(m.pink, f, u, .272, podiumLevels[2] + .156, .532, .229);
    }
  }
  box(m.grey, 0, .078, .07, w + .121, .823, .204, f);
  box(m.white, 0, podium - .037, .129, w + .142, .219, .344, f);
  if (!end) box(m.white, 0, podiumLevels[2] - .066, .11, w + .223, .277, .267, f);
  if (w > 8) for (const s of both)
    box(m.steel, s * (w / 2 - .227), 5.343, .19, .114, 10.75, .124, f);
}
