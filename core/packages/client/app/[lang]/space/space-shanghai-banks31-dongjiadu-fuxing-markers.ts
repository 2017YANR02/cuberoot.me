import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { WharfLane } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { box, turn } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

// Five characters are absent from the old waterfront sign subset.
// A short cut in the stone follows each stroke on an 18-unit grid.
const strokes: Record<string, [number, number, number, number][]> = {
  木: [[1,6,17,6], [9,1,9,17], [8,6,5,11], [5,11,1,15], [10,6,13,11], [13,11,17,15]],
  竹: [[4,1,1,8], [3,4,8,4], [5,4,5,17], [12,1,9,8], [11,4,17,4], [15,4,15,17], [15,17,12,17]],
  盐: [[4,1,4,8], [1,4,7,4], [1,9,7,7], [10,1,10,9], [11,4,17,7],
    [3,11,15,11], [3,11,3,17], [7,11,7,17], [11,11,11,17], [15,11,15,17], [1,17,17,17]],
  联: [[1,2,8,2], [2,2,2,14], [2,6,7,6], [2,9,7,9], [7,2,7,17], [1,14,8,12],
    [10,1,12,4], [16,1,14,5], [9,5,17,5], [13,5,13,9], [9,9,17,9],
    [13,9,12,13], [12,13,9,17], [13,9,15,14], [15,14,17,17]],
  勤: [[1,3,10,3], [3,1,3,5], [8,1,8,5], [2,6,9,6], [2,6,2,9], [2,9,9,9], [9,6,9,9],
    [5.5,6,5.5,16], [1,11,10,11], [2,13.5,9,13.5], [1,17,9,15.5], [11,5,17,5],
    [14,1,13,12], [13,12,10,17], [17,5,16,17], [16,17,13,17]],
};

function carve(ink: Members, f: Face, y: number, letter: string) {
  const glyph = strokes[letter];
  if (!glyph) throw new Error('Missing Fuxing street marker character ' + letter);
  for (const [x0, y0, x1, y1] of glyph) {
    const r = .62 / Math.hypot(x1 - x0, y1 - y0);
    const u = (x1 - x0) * r, v = (y1 - y0) * r;
    const p = (x: number, z: number) => f((x - 9) * .00865, y + (9 - z) * .00946, .194);
    ink.quad(p(x0 - u - v, y0 - v + u), p(x1 + u - v, y1 + v + u),
      p(x1 + u + v, y1 + v - u), p(x0 - u + v, y0 - v - u));
  }
}

function planter(k: Landscape, wood: Members, f: Face) {
  for (const s of both) {
    for (let j = -4; j <= 4; j++) {
      box(wood, j * .12, .369, s * .518, .111, .867, .089, f);
      box(wood, s * .514, .367, j * .103, .086, .861, .094, f);
    }
    for (const y of [.313, .536, .759]) {
      box(wood, 0, y, s * .588, 1.337, .092, .094, f);
      box(wood, s * .586, y, 0, .111, .093, 1.345, f);
    }
  }
  box(k.granite, 0, .61, 0, .967, .227, .984, f);
  const [x, z] = planPoint(f, 0);
  k.crown(k.hedge, x, .967, z, .61, .364);
}

// Use only the sides of each lane, keeping the centre clear even at
// temporary planter positions shown in the photographs.
export function marker(k: Landscape, font: Font, ink: Members, wood: Members, lane: WharfLane) {
  const { line, name, width } = lane;
  if (!name) return;
  const [a, b] = line.slice(-2).map(k.project);
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;
  const axis = localFace(...b, angle), half = width / 2;
  const f = turn(axis, -half - 1.883, -5.35, 0);
  box(k.granite, 0, .733, 0, .371, 1.728, .364, f);
  box(ink, 0, 1.559, .008, .368, .084, .372, f);
  for (const [i, ch] of Array.from(name).entries()) {
    const y = 1.352 - .242 * i;
    if (font.data.glyphs[ch]?.o)
      printSign(k.g, f, font, ch, [0, y, .196], .164, .179, ink.material);
    else carve(ink, f, y, ch);
  }
  for (const s of both) planter(k, wood, turn(axis, s * (half + .26), -4.502, 0));
  return planPoint(axis, -half - 2.762, -5.1);
}

export function standard(k: Landscape, [x, z]: Point) {
  const f = localFace(x, z, .182);
  const { steel, light } = k;
  box(steel, 0, .21, 0, .368, .772, .37, f);
  box(steel, 0, .611, 0, .437, .122, .432, f);
  for (const y of [.719, .813, 3.305, 3.451])
    box(steel, 0, y, 0, .221, .067, .221, f);
  steel.strut(f(0, .588), f(0, 3.522), .117, 6);
  box(light, 0, 3.819, 0, .326, .667, .326, f);
  for (const s of both)
    for (const t of both) box(steel, s * .158, 3.825, t * .158, .051, .68, .047, f);
  box(steel, 0, 4.176, 0, .496, .104, .501, f);
  const tip = f(0, 4.49);
  for (let i = 0; i < 4; i++) {
    const v = (j: number) => f(Math.sign(Math.cos(.76 + j * Math.PI / 2)) * .236,
      4.222, Math.sign(Math.sin(.76 + j * Math.PI / 2)) * .236);
    steel.triangle(v(i + 1), v(i), tip);
  }
}
