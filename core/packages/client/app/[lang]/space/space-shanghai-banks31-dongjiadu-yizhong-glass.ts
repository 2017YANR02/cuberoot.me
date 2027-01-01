import { heritageFinish } from './space-bund-heritage-finish';
import type { Campus, Palette } from './space-shanghai-banks31-dongjiadu-yizhong-kit';
import {
  at, levels, linkRoof, lowCourt, seat, seating,
} from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, panel, post } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Coloured glass bricks form numbers along the inner galleries.
// https://img.mp.sohu.com/upload/20170608/9140aa2a874641118b770e5edb00d57d_th.png
const digits = [
  [7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 1, 1], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7],
];

function glass(m: Palette, f: Face, ink: Members, x: number, y: number, n: number, width: number) {
  const count = n === 10 ? 9 : 5;
  const pitch = Math.min(.216, width / count);
  const left = x - count * pitch / 2, w = count * pitch;
  const h = 11 * pitch;
  sheet(m.lobby, f, y, y + h, left, left + w, .125, 0, 0, count, 11);
  for (let i = 0; i <= count; i++) panel(m.tile, left + i * pitch, y + h / 2, .202, .016, h, f);
  for (let j = 0; j <= 11; j++) panel(m.tile, x, y + j * pitch, .214, w, .016, f);
  const bit = (value: number, offset: number) => {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 5; j++) {
        if (!(digits[value][j] & (4 >> i))) continue;
        panel(ink, left + pitch * (offset + i + 1.5), y + pitch * (7.5 - j), .166, pitch - .021, pitch - .019, f);
      }
    }
  };
  if (n === 10) {
    bit(1, 0);
    bit(0, 4);
  } else bit(n, 0);
}

function gallery(m: Palette, inks: Members[], a: Point, b: Point, second: boolean) {
  const w = length(a, b) - .264, f = front(a, b);
  const usable = w - .248;
  for (let j = 0; j <= 1; j++) {
    const base = j ? levels[2] : lowCourt;
    const pitch = usable / 10;
    for (let i = 0; i < 10; i++) {
      const x = pitch * (i - 4.5);
      const baseY = base + .458;
      const alt = i + (second ? 1 : 0) + j;
      const n = (i + (second ? 5 : 0)) % 10 + 1;
      const offset = (alt % 2 ? 1 : -1);
      const middle = x + (n === 10 ? 0 : .422 * offset);
      glass(m, f, inks[alt % 3], middle, baseY, n, pitch * .894);
      if (n === 10) continue;
      const u = x - .596 * offset;
      sheet(m.pane, f, baseY, baseY + 2.328, u - .411, u + .411, .113, 0, 0, 1, 1);
      box(m.case, u, baseY + 1.632, .149, .833, .075, .123, f);
    }
    box(m.concrete, 0, base + .114, .135, w, .393, .586, f);
    box(m.rail, 0, base + 2.871, .151, w, .08, .389, f);
  }
  box(m.concrete, 0, linkRoof - .153, .116, w, .423, .528, f);
  for (const y of [.272, 1.149]) box(m.case, 0, linkRoof + y, -.174, w, .051, .069, f);
  const rails = Math.ceil(w / .312);
  for (let i = 0; i < rails; i++) box(m.case, (i / rails - .5) * w, linkRoof + .58, -.174, .047, 1.16, .048, f);
}

// The tiered wooden deck above the hall looks across four round
// rooflights towards the classroom facade.
// https://img.mp.sohu.com/upload/20170608/7860bddffad14cd6afb9a1b07e469a6d_th.png
export function theatre(k: Campus, p: Plan) {
  const { g, m } = k;
  const amber = new Members(g, k.finish('Yellow blocks', 0xe8af30, .096, .42, .29));
  const cobalt = new Members(g, k.finish('Blue blocks', 0x204494, .095, .34, .238));
  const inks = [amber, m.terra, cobalt];
  // Face both rows inward, so their reveals stand proud of the courtyard walls.
  gallery(m, inks, p[0], p[3], true);
  gallery(m, inks, p[2], p[1], false);
  amber.flush();
  cobalt.flush();
  heritageFinish(m.slat.material, 'deck');
  g.extrude({ points: p }, lowCourt - .239, .239, m.slat.material);
  for (let i = 0; i < seating.rows; i++) {
    const { height, points } = seat(p, i);
    g.extrude({ points }, lowCourt - .093, height - lowCourt + .093, m.slat.material);
    const a = points[1], b = points[2];
    const f = front(a, b), w = length(a, b);
    box(m.rail, 0, height - .014, .019, w, .064, .084, f);
    box(m.case, 0, height - .114, .016, w - .04, .046, .057, f);
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = at(p, .784, .263 + i * .146);
    const r = .418 + i * .173;
    post(m.case, x, lowCourt + .02, z, r + .054, .096, 24);
    post(m.pane, x, lowCourt + .054, z, r, .051, 24);
  }
}
