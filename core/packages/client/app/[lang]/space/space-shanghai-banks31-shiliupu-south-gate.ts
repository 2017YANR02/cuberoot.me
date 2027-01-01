import { front, planPoint, sides, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';

// Local zero runs along the existing entrance drive. The stone, the small
// octagonal gate lodge and both planting beds stay on the south side.
export function eastGate(k: Office, bronze: Members, [x, z]: Point) {
  const { pier, frame, dark, glass } = k;
  const lodge: Plan = [[-2.96, -1.984], [-1.968, -2.757], [1.968, -2.757], [2.96, -1.984],
    [2.96, 1.984], [1.968, 2.757], [-1.968, 2.757], [-2.96, 1.984]];
  const centre: Point = [-148 - x, 3161.18 - z];
  const f = front([centre[0] - 1.5, centre[1] - 3.44], [centre[0] + 1.5, centre[1] + 3.44]);
  const guard = shift(f, -7.269, -4.413, -.364);
  const outline = (s: number) => lodge.map(([u, d]) => planPoint(guard, u * s, d * s));
  k.foundation(outline(1), 3.094, pier);
  k.slab(outline(1.11), 3.029, .284, bronze);
  k.slab(outline(.95), 3.279, .161, pier);
  sides(outline(1), (a, b, i, w) => {
    const face = front(a, b);
    const h = i === 3 ? .229 : .995;
    sheet(glass, face, h, 2.967, -w / 2 + .074, w / 2 - .074, .038, 0, 0, w > 2 ? 3 : 1, 1);
    if (w > 2) for (const u of [-w / 6, w / 6]) box(face, frame, u, 1.975, .079, .076, 2.015, .13);
  });
  const hedge = k.hedge(), gold = k.add(k.finish('Gilded stone lettering', 0xe6ba63, .637, .264, .33));
  const stone = shift(f, -17.99, -.127, -.211);
  const blocks = [1.253, 2.118, 1.936, 2.334, 2.159, 1.98, 1.438];
  blocks.forEach((h, j) => {
    const u = (j - 3) * 1.629, d = j % 2 ? .417 : .381;
    const frontHeight = h + .126, bevel = j % 2 ? .256 : .162;
    const a = stone(u - .862, .279, d + .083);
    const b = stone(u + .871, .279, d + .008);
    const c = stone(u - .831, frontHeight - bevel, d);
    const e = stone(u + .764, frontHeight + .049, d - .058);
    const l = stone(u - .781 + bevel, h + .258, -.061);
    const r = stone(u + .564, h + .367, -.122);
    const back = stone(u - .673, .279, -.72), end = stone(u + .671, .279, -.768);
    k.roof.quad(b, e, c, a);
    k.roof.quad(c, e, r, l);
    k.roof.quad(a, c, l, back);
    k.roof.quad(end, r, e, b);
    k.roof.quad(back, l, r, end);
    if (j > 0 && j < 6) k.sign(stone, gold, '金外滩花园'[j - 1], u, 1.377, d + .076, 1.147, 1.043);
  });
  k.pavingBlock(stone, dark, 0, .3475, -.071, 12.512, 4.267);
  box(stone, hedge, 0, .421, 1.236, 12.291, .315, 1.381);
  box(stone, hedge, 0, .737, -1.495, 13.456, .937, 1.571);
  for (const s of [-1, 1]) {
    box(stone, hedge, s * 6.577, .485, .451, 1.457, .614, 2.987);
    box(stone, bronze, s * 4.966, .712, 1.868, .477, .296, .401);
    box(stone, k.warm, s * 4.966, .864, 1.868, .407, .083, .389);
  }
  for (const [u, d, scale] of [[-16, -6, 1], [-23.92, -4.896, .82], [-26.614, -1.923, 1.27],
    [-28.686, 3.112, 1.068], [8.311, -2.921, .934], [13.741, .149, 1.168]]) {
    const shrub = shift(f, u, d, u * .21);
    const loop: Plan = Array.from({ length: 9 }, (_, i) => {
      const alpha = i * Math.PI * 2 / 9;
      return [Math.cos(alpha) * 2.382 * scale, Math.sin(alpha) * 1.812 * scale];
    });
    k.foundation(loop.map(([a, b]) => planPoint(shrub, a, b)), .098 + .91 * scale, hedge);
    k.slab(loop.map(([a, b]) => planPoint(shrub, a * .736, b * .721)), .911 * scale, .546 * scale, hedge);
  }
}
