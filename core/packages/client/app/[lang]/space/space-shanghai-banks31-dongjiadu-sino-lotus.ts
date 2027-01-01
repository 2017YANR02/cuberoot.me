import type { Material, Mesh } from 'three';
import {
  atrium, base, canopy, floors, hall, lotusKey, lotusWay, pitch, playground, posts, school,
  stage, teaching,
} from './space-shanghai-banks31-dongjiadu-sino-lotus-plan';
import type { Site } from './space-shanghai-banks31-dongjiadu-sino-stone';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, plain, post, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function enamel({ g, finish }: Site) {
  const batch = (m: Material) => new Members(g, m);
  return {
    chalk: batch(exteriorFinish(finish('Ivory panels', 0xeae4d8, .087, .688, .052), 'cladding')),
    white: batch(finish('Porcelain parapets', 0xece6d9, .091, .694, .061)),
    grey: batch(finish('Aluminium trim', 0xb9b8b0, .295, .479, .069)),
    shade: batch(finish('Recessed frames', 0x516061, .331, .386, .052)),
    glass: batch(curtain(finish('Classroom windows', 0x6d8287, .336, .278, .003), 'residence')),
    doors: batch(curtain(finish('Activity rooms', 0x526b73, .364, .252, .001), 'entrance')),
    teal: batch(finish('Lagoon enamel', 0x549b99, .134, .519, .078)),
    ochre: batch(finish('Apricot enamel', 0xdbad6f, .114, .581, .093)),
    panel: batch(finish('Solar arrays', 0x283444, .442, .284, .031)),
    duct: batch(exteriorFinish(finish('Air intakes', 0x98958d, .246, .523, .044), 'louvre')),
    green: batch(finish('Sedum roofs', 0x81965b, .013, .888, .061)),
    lamps: batch(finish('Entrance lighting', 0xffdeb1, .132, .41, .963)),
  };
}

type Paint = ReturnType<typeof enamel>;

function classroom(m: Paint, f: Face, w: number, i: number, j: number, entry: boolean, recess: boolean) {
  // A low sill faces the courtyard. The broad head hides the two narrow
  // ventilation lights from the street below the projecting floor edge.
  const door = entry && j === 0;
  const tint = (i + j) % 4 === 2 ? m.ochre : m.teal;
  const lo = j ? base + (j - 1) * pitch : playground;
  const hi = j ? lo + pitch : base;
  const sill = lo + (door ? .083 : recess ? .911 : .658);
  const head = hi - (door ? 1.014 : .672), r = w * .5 - (door ? .196 : .419);
  const y = (head + sill) / 2, h = head - sill;
  const n = w < 3.6 ? 3 : 4;
  if (!door && !j) panel(m.grey, 0, .337, .022, w, .398, f);
  panel(m.shade, 0, y, .039, r * 2 + .16, h + .211, f);
  sheet(door ? m.doors : m.glass, f, sill, head, -r, r, .081, 0, 0, n, 1);
  for (let q = 1; q < n; q++)
    panel(m.grey, r * (q * 2 / n - 1), y, .109, q === n / 2 ? .082 : .054, h, f);
  panel(m.grey, 0, head - .548, .118, r * 2, .062, f);
  box(m.grey, 0, sill - .077, .128, r * 2 + .229, .127, .324, f);
  const gap = door ? .139 : .275;
  for (const s of both) {
    box(door || recess || s === 1 ? m.white : tint, (r + gap / 2 + .021) * s, y, .153, gap, h + .213, .346, f);
    if (door) {
      box(m.shade, s * .108, 1.326, .219, .039, .722, .038, f);
      for (const dy of [-.271, .271]) box(m.shade, s * .108, 1.326 + dy, .132, .044, .043, .166, f);
    }
  }
  if (door) {
    box(m.teal, 0, head + .197, .739, w + .274, .227, 1.711, f);
    box(m.lamps, 0, head + .078, 1.367, w - .675, .041, .076, f);
  } else if (!recess) {
    box(m.white, 0, head + .148, .24, w - .049, .173, .541, f);
    if ((i + j) % 3 === 1) panel(tint, 0, head + .193, .525, w - .365, .051, f);
  }
}

function walls(m: Paint, p: Plan, low = false, court = false) {
  const roof = low ? stage : school.h;
  sides(p, (a, b, i, span) => {
    const f = court ? front(b, a) : front(a, b);
    const n = Math.max(1, Math.round(span / (low ? 5.091 : 4.336)));
    const inside = court || !low && (i === 5 || i === 0);
    panel(m.chalk, 0, (roof - .374) / 2, 0, span, roof + .374, f);
    for (let j = 0; j < (low ? 1 : 4); j++) {
      const y = low ? stage : base + j * pitch;
      box(m.white, 0, y - .166, .106, span + .298, .247, .417, f);
      panel(m.grey, 0, y - .292, .326, span + .241, .035, f);
      for (let c = 0; c < n; c++) {
        const g = turn(f, ((c + .5) / n - .5) * span, 0, 0);
        const gate = low ? i === 0 && c === 3 : (i === 2 && (c === 2 || c === 6)) || i === 1 && c === 1;
        classroom(m, g, span / n, i * 3 + c, j, gate && !court, inside);
      }
    }
    box(m.chalk, 0, roof + .287, -.085, span + .013, .731, .249, f);
    box(m.white, 0, roof + .677, -.073, span + .099, .121, .372, f);
    if (inside || low) return;
    for (let q = 1; q < n; q += 3) {
      const x = span * (q / n - .5);
      box(m.grey, x, roof / 2, .24, .109, roof - .314, .128, f);
      for (let j = 0; j < 4; j++) box(m.shade, x, base + j * pitch - .633, .263, .152, .054, .166, f);
    }
  });
}

function roofs(m: Paint) {
  const roof = school.h;
  for (const [[l, v], , [r, u]] of floors) top(m.chalk, l, r, v, u, roof);
  top(m.white, hall[0][0], hall[2][0], hall[0][1], hall[2][1], stage);
  top(m.green, -12.753, 17.771, 22.254, 35.751, stage + .023);
  top(m.white, -10.864, 11.849, 23.774, 33.791, stage + .056);
  top(m.green, -9.932, 10.962, 24.717, 33.091, stage + .104);
  top(m.green, -22.136, -16.718, -31.313, -23.547, roof + .079);
  top(m.grey, -15.571, -8.793, -30.589, -24.127, roof + .053);
  // The light court is clear between the northern and southern roof decks.
  top(m.doors, atrium[0][0], atrium[2][0], atrium[0][1], atrium[2][1], playground + .073);
  for (let i = -5; i <= 5; i++)
    box(m.grey, i * 1.264, playground + .072, -19.15, .06, .041, 8.1);
  for (let i = -3; i <= 3; i++)
    box(m.grey, 0, playground + .076, -19.15 + i * 1.118, 13.8, .048, .065);
  for (const [i, [x, z]] of [[-12.314, -27.225], [-5.522, -27.225], [18.261, -8.514],
    [18.045, -24.671], [15.383, 29.414], [-8.347, 29.187]].entries()) {
    const f = turn(plain, x, z, i % 2 ? Math.PI / 2 : 0);
    const y = i < 4 ? roof : stage + .103;
    box(m.grey, 0, y + .526, 0, 3.714, 1.069, 2.529, f);
    box(m.white, 0, y + 1.077, 0, 3.818, .148, 2.684, f);
    for (const s of both) {
      const g = turn(f, 0, 1.294 * s, s === 1 ? 0 : Math.PI);
      panel(m.duct, 0, y + .587, .014, 3.483, .703, g);
      post(m.shade, s * .865, y + 1.179, 0, .692, .082, 12, .689, f);
      post(m.duct, s * .865, y + 1.212, 0, .553, .064, 12, .548, f);
    }
  }
  for (const x of [-17.662, -9.062]) {
    for (let i = 0; i < 5; i++) {
      const z = -13.245 + i * 2.531;
      const f = turn(plain, x, z, 0);
      const cell = (u: number, v: number, h = 0) => f(u, roof + .614 - v * .297 + h, v);
      m.panel.quad(cell(-4, 1), cell(4, 1), cell(4, -1), cell(-4, -1));
      for (const s of both) {
        m.grey.strut(cell(-4, s), cell(4, s), .055);
        for (const t of both) {
          const u = 3.29 * s;
          m.grey.strut(f(u, roof, t * .887), cell(u, t * .887), .077);
        }
      }
      for (let j = -4; j <= 4; j++)
        m.grey.strut(cell(j, 1, .012), cell(j, -1, .012), .026);
    }
  }
}

function passages(m: Paint) {
  for (const [x, z] of posts) {
    post(m.white, x, 2.096, z, .155, 4.121, 10, .157);
    post(m.teal, x, .476, z, .182, .746, 10, .182);
  }
  const [[x, z], , [u, v]] = canopy;
  box(m.white, (x + u) / 2, 4.187, (z + v) / 2, u - x, .318, v - z);
  for (const s of both) {
    const mid = -13.85 + 1.656 * s;
    box(m.grey, mid, 4.459, 10.445, .196, .462, 22.91);
    box(m.lamps, mid - .36 * s, 4.019, 10.217, .061, .061, 20.513);
  }
  top(m.green, x + .219, u - .216, z, v, 4.359);
}

export const sinoLotus: ShanghaiSite = {
  key: lotusKey, ways: [], requires: [lotusWay],
  build(lots, material) {
    const k = block('Sino Lotus kindergarten', school.centre, lots, material);
    const m = enamel(k);
    walls(m, teaching);
    walls(m, atrium, false, true);
    walls(m, hall, true);
    roofs(m);
    passages(m);
    for (const batch of Object.values(m)) batch.flush();
    const g = k.group();
    for (const mesh of g.children as Mesh[]) mesh.geometry.rotateY(-school.angle);
    return g;
  },
};
