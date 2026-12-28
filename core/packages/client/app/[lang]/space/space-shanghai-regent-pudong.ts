import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  bedroom, grade, hands, hotel, pi, pool, range, regentLetters, roomPitch, rx, rz, studio,
  type Frame, type Studio,
} from './space-shanghai-regent-pudong-kit';
import { arrival } from './space-shanghai-regent-pudong-arrival';
import { suites } from './space-shanghai-regent-pudong-rooms';

// Hines / Gensler, 210 Century Avenue. OSM 113520430 is the 210 m tower.
// The adjoining 956369929 is the hotel's low podium, including its east wing.
// Office bands sit below the L30 hotel rooms, with apartments continuing above FLARE.
export function regentPudong(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Regent Shanghai Pudong', [601.025, 1897.025], lots, material);
  const [ne, nw, sw, se] = site.outline(113520430);
  const axis = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
  const pad = site.outline(956369929);
  const front = pad[0], end = pad[pad.length - 1];
  const k = studio(site, font);
  const tower = k.frame(0, 0, 0, axis);
  const podium = k.frame((front[0] + end[0]) / 2, 0, (front[1] + end[1]) / 2,
    Math.atan2(end[1] - front[1], end[0] - front[0]));
  for (const side of ['west', 'east', 'north', 'south'] as const) {
    const face = side === 'west' ? tower.at(-rx, 0, 0, pi / 2) : side === 'east' ? tower.at(rx, 0, 0, -pi / 2)
      : side === 'north' ? tower.at(0, 0, -rz, pi) : tower.at(0, 0, rz);
    const half = side === 'north' || side === 'south' ? rx : rz;
    elevation(k, face, half, side);
    towerBase(k, face, half, side);
    crown(k, face, half, side === 'west' || side === 'east');
  }
  plant(k, tower);
  arrival(k, podium, tower);
  suites(k, tower);
  const result = site.group();
  k.shade(result);
  return result;
}

type Side = 'west' | 'east' | 'north' | 'south';
const plinth = 10.61, roof = 200.21, parapet = 210.21;
const spaRoof = 156.01;

// The central four bays have bright slab edges and paired vertical blades.
// The six panes at each corner wrap continuously past all three louvre banks.
// Use real gaps in both systems for the room and the two-sided swimming hall.
function elevation({ m }: Studio, f: Frame, half: number, side: Side) {
  const unit = half / 14, mid = 8 * unit;
  const address = ['north', 'east', 'south', 'west'].indexOf(side) * 28;
  const levels: [bottom: number, top: number, count: number, kind: 'office' | 'hotel' | 'plant' | 'room' | 'spa'][] = [
    [plinth, 58.21, 11, 'office'], [58.21, 62.21, 1, 'plant'],
    [62.21, 105.21, 10, 'office'], [105.21, hotel, 1, 'plant'],
    [hotel, bedroom, 7, 'hotel'], [bedroom, bedroom + roomPitch, 1, 'room'],
    [bedroom + roomPitch, 147, 2, 'hotel'], [147, pool, 1, 'plant'],
    [pool, spaRoof, 1, 'spa'], [spaRoof, roof, 12, 'hotel'],
  ];
  let row = 2;
  for (const [lo, hi, count, kind] of levels) {
    const gap: Point | null = kind === 'room' && side === 'west' ? [-4, 0]
      : kind === 'spa' && side === 'west' ? [-14, 4] : kind === 'spa' && side === 'north' ? [7, 14] : null;
    const pitch = (hi - lo) / count;
    for (const [a, b] of [[-14, -8], [-8, 8], [8, 14]]) {
      const centre = a === -8;
      const mat = !centre ? m.corner : kind === 'office' ? m.office : m.hotel;
      const pieces = gap ? [[a, Math.min(b, gap[0])], [Math.max(a, gap[1]), b]] : [[a, b]];
      for (const [left, right] of pieces) {
        if (left >= right) continue;
        const u0 = left * unit, u1 = right * unit;
        if (centre && kind === 'plant') {
          f.pane(m.vents, -mid, mid, lo, hi, -.11);
          for (const i of range(7)) {
            const y = lo + (i + .5) * (hi - lo) / 7;
            f.box(m.silver, 0, y, .02, 2 * mid, .102, .337, 0, .29);
          }
          for (const i of range(8)) f.box(m.iron, (i - 3.5) * unit * 2, (lo + hi) / 2, -.014, .068, hi - lo, .172);
        } else {
          f.pane(mat, u0, u1, lo, hi, 0, right - left, count, address + left + 14, row);
        }
        for (const i of range(count)) {
          const y = lo + i * pitch;
          if (centre) {
            // Only the exposed face of a recessed spandrel is visible.
            f.pane(m.silver, u0, u1, y + .018, y + .623, .032);
            f.pane(m.iron, u0, u1, y + .147, y + .199, .109);
            f.pane(m.silver, u0, u1, y + .598, y + .678, .147);
          } else {
            f.pane(m.iron, u0, u1, y, y + .092, .064);
          }
        }
      }
    }
    if (gap) {
      f.pane(m.clear, gap[0] * unit, gap[1] * unit, lo + .032, hi - .356);
      f.box(m.iron, (gap[1] + gap[0]) * unit / 2, hi - .179, 0, (gap[1] - gap[0]) * unit, .361, .133);
      f.box(m.silver, (gap[1] + gap[0]) * unit / 2, lo + .036, 0, (gap[1] - gap[0]) * unit, .083, .101);
    }
    row += count;
  }
  // The reveal of each main blade is dark, with a slender metal nose.
  for (let i = -13; i <= 13; ++i) {
    const blade = i % 4 === 0 && Math.abs(i) <= 8;
    const u = unit * i;
    f.box(blade ? m.iron : m.mirror, u, (plinth + roof) / 2, blade ? .116 : .017,
      blade ? .233 : .053, roof - plinth, blade ? .313 : .082);
    if (blade) f.box(m.silver, u, (plinth + roof) / 2, .295, .151, roof - plinth, .073);
  }
  f.box(m.silver, -half + .048, (plinth + parapet) / 2, .004, .112, parapet - plinth, .107);
  for (const y of [60.21, 107.5, 149.08]) {
    f.box(m.iron, half - .141, y, .112, .21, .075, .26);
    f.box(m.red, half - .14, y + .107, .18, .085, .142, .083);
  }
}

function towerBase({ m }: Studio, f: Frame, half: number, side: Side) {
  const w = half / 14, mid = 8 * w;
  const north = side === 'north';
  f.pane(m.shop, -half, half, grade, plinth, -.178, 28, 2);
  for (let i = -14; i < 14; i++) {
    const x = i * w;
    f.box(m.mirror, x, 5.4, -.02, .094, plinth - grade, .336);
    if (north && i % 2 === 0 && Math.abs(i) <= 8) {
      f.box(m.clear, x + .104, 5.47, .42, .044, 10.04, 1.046);
    }
  }
  for (const h of [grade + .109, 3.61, 6.97, plinth - .17]) f.box(m.silver, 0, h, .083, 2 * half, .108, .176);
  if (!north) return;
  // Office address and glazed eyebrow are separate from the hotel's dark,
  // two-column porte-cochère. A stone court joins the avenue footway.
  f.box(m.pavers, 0, .073, 6.09, half * 2, .254, 12.27);
  f.box(m.silver, 0, 3.98, 3.05, 2 * mid + .4, .285, 6.44);
  f.box(m.clear, 0, 3.803, 3.063, 2 * mid + .22, .061, 6.27);
  for (let i = -8; i <= 8; i++) {
    f.box(m.mirror, i * w, 3.79, 3.08, .085, .205, 6.31);
    if (i % 2 === 0) f.box(m.glow, i * w, 3.675, 3.1, .062, .026, 5.41);
  }
  for (const y of [4.415, 5.031]) {
    f.box(m.mirror, -1.2, y, 6.05, 16.45, .079, .198);
    for (const i of [-3, -1, 1, 3]) f.box(m.iron, -1.2 + i * 2.131, y - .295, 5.928, .092, .621, .13);
  }
  f.sign('21st CENTURY TOWER', -1.2, 4.797, 6.143, 16.4, 1.265, .14, m.silver);
  for (const hand of hands) {
    const u = hand * 3 * w;
    f.box(m.mirror, u, 1.962, .094, 3.447, 3.47, .549);
    f.pane(m.shop, u - 1.57, u + 1.57, grade, 3.441, .381, 2, 1);
    for (const s of hands) f.box(m.silver, u + s * .113, 1.482, .465, .059, 1.305, .109);
    for (const i of range(4)) {
      const x = hand * (2.085 + i * 3.92);
      f.box(m.jade, x, .647, 7.74, .32, .891, .322);
      f.box(m.silver, x, 1.112, 7.74, .322, .041, .33);
    }
  }
}

function crown({ m }: Studio, f: Frame, half: number, signed: boolean) {
  const h = parapet - roof, u = half / 14;
  for (const s of hands) {
    f.pane(m.clear, s < 0 ? -half : 8 * u, s < 0 ? -8 * u : half, roof, parapet - .119, -.047);
    for (const i of [9, 10, 11, 12, 13]) f.box(m.mirror, i * u * s, roof + h / 2, .011, .081, h, .169);
    for (const v of [1.52, 4.84, 8.23]) f.box(m.mirror, 11 * u * s, roof + v, -.207, 6 * u, .112, .29);
    f.bar(m.iron, [8 * u * s, roof, -.38], [s * (half - .19), parapet - .24, -.38], .164);
  }
  f.box(m.silver, 0, roof + .236, -.091, 2 * half, .451, .492);
  f.box(m.iron, 0, parapet - .356, -.274, 2 * half, .371, .836);
  f.box(m.silver, 0, parapet - .083, -.177, 2 * half + .06, .166, .724);
  for (let i = -8; i <= 8; i++) {
    const main = !(i % 4);
    f.box(main ? m.silver : m.iron, i * u, roof + h / 2, main ? .085 : -.227,
      main ? .224 : .079, h - .467, main ? .617 : .227);
    if (main) {
      f.bar(m.silver, [i * u, roof + .311, -4.41], [i * u, parapet - .53, -.443], .224);
      f.box(m.mirror, i * u, parapet - .378, -2.52, .24, .292, 4.42);
      f.box(m.silver, i * u, roof + h / 2, -4.56, .27, h - .519, .27);
    }
  }
  for (const i of range(14)) f.box(m.vents, 0, roof + .87 + i * .621, -.685, 16 * u, .113, .641, 0, .19);
  if (!signed) return;
  for (const h of [1.15, 3.69, 5.89, 7.71]) f.box(m.iron, 0, roof + h, .497, 16 * u, .223, .341);
  regentLetters(f.at(0, roof + 4.527, .635), m.letters, 15.43 * u, 6.091, .292);
}

function plant({ m }: Studio, t: Frame) {
  t.box(m.iron, 0, grade / 2, 0, rx * 2, grade, rz * 2);
  t.box(m.iron, 0, roof - .31, 0, rx * 2, .62, rz * 2);
  t.box(m.vents, -.81, roof + 2.735, -1.35, 18.481, 5.47, 21.61);
  t.box(m.silver, -.81, roof + 5.59, -1.35, 18.943, .247, 22.02);
  for (const i of [-1, 0, 1]) for (const s of hands) {
    const x = -.81 + s * 4.18, z = -1.35 + i * 6.4;
    t.disc(m.iron, x, roof + 6.06, z, 2.533, .704, 2.769, 22);
    t.disc(m.silver, x, roof + 6.418, z, .347, .203, .58);
    for (const j of range(7)) t.at(x, roof + 6.429, z, j * 2 * pi / 7)
      .box(m.mirror, 1.349, 0, 0, 1.975, .088, .454, 0, -.228);
  }
  for (const s of hands) {
    for (const z of [-8.348, -.851, 6.646]) {
      t.box(m.mirror, 13.142 * s, roof + 1.001, z, 4.29, 2.002, 6.23);
      t.box(m.vents, 13.142 * s, roof + 2.094, z, 4.36, .214, 6.29);
      for (const i of range(6)) t.box(m.silver, 13.142 * s, roof + 2.226, z + i - 2.5, 4.08, .074, .137);
    }
    t.bar(m.silver, [12.8 * s, roof + 1.28, 9.581], [12.8 * s, roof + 1.28, 13.83], .395, .395, true);
    t.bar(m.silver, [12.8 * s, roof + 1.28, 13.83], [0, roof + 1.28, 13.83], .39, .39, true);
  }
  t.bar(m.silver, [0, roof + 1.28, 13.9], [0, roof + 1.28, 9.1], .44, .44, true);
}
