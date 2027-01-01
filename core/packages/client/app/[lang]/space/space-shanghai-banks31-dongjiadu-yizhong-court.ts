import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { theatre } from './space-shanghai-banks31-dongjiadu-yizhong-glass';
import { campus, doors, screen, stair, windows, type Campus } from './space-shanghai-banks31-dongjiadu-yizhong-kit';
import {
  area, at, courtyard, grade, levels, linkRoof, linksKey, lintel, lowCourt, northWay, southWay, type Assembly,
} from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { front, length, localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box } from './space-shanghai-raffles-one-kit';

// Extend the east and west shades across the links. Leave the centre
// open above the hall, with the roof court one level below the side walkways.
// https://img.mp.sohu.com/upload/20170608/4ab69cf0bdf54a63a3b1a13d32fda7f4_th.png
function wing({ g, m }: Campus, p: Plan, east: boolean) {
  const tile = east ? m.grey : m.terra;
  g.extrude({ points: p }, lintel, linkRoof - lintel, tile.material);
  const i = east ? 1 : 3, a = p[i], b = p[(i + 1) % p.length];
  const w = length(a, b) - .419, f = front(a, b);
  screen(m, f, w, lintel + .286, levels[3] - .121, east);
  box(tile, 0, lintel + .061, .189, w + .046, .453, .759, f);
  box(tile, 0, levels[3] + .081, .172, w, .741, .688, f);
  box(m.rail, 0, linkRoof, .142, w + .037, .103, .769, f);
  g.extrude({ points: area(p, .063, .038, .938, .962) }, linkRoof - .111, .164, m.concrete.material);
  for (const t of [.263, .473, .714]) {
    const [x, z] = at(p, .531, t);
    const e = localFace(x, z, Math.atan2(b[1] - a[1], b[0] - a[0]));
    box(m.rail, 0, linkRoof + .213, 0, 3.277, .412, .853, e);
    box(m.case, 0, linkRoof + .426, 0, 3.341, .067, .911, e);
    for (let j = -3; j <= 3; j++)
      box(m.concrete, .442 * j, linkRoof + .49, 0, .248, .081, .763, e);
  }
}

function entrance({ m }: Campus, { portal, steps, east }: Assembly) {
  const f = localFace(...portal.centre, portal.angle), w = portal.w;
  const h = steps.treads[steps.treads.length - 1].height;
  stair(m, steps);
  doors(m, f, 0, 13.625, h, h + 2.731, 6);
  const edge = (w - 13.625) / 2;
  for (const s of both) {
    const x = s * (w - edge) / 2;
    jamb(m.grey, f, s * 7.089, -.146, lintel, .527, .391);
    windows(m, f, x, .749, 3.441, edge - .994, 4);
  }
  box(m.concrete, 0, lintel - .073, .108, w - .177, .191, .339, f);
  const e = localFace(...east.centre, east.angle);
  for (const d of [-.613, -3.357]) {
    box(m.case, 0, lintel - .073, d, east.w - (d < -1 ? 1.563 : .481), .167, .311, e);
    for (let j = -3; j <= 3; j++)
      box(m.light, j * 3.079, lintel - .171, d, 1.722, .063, .187, e);
  }
}

function arcade({ m, g }: Campus, { room, posts, west }: Assembly) {
  const f = front(room[3], room[0]), w = length(room[3], room[0]);
  for (let i = -2; i <= 2; i++) windows(m, f, i * w / 5, 1.271, 3.488, w / 5 - .868, 4);
  for (const points of posts) {
    g.extrude({ points }, -.151, .537, m.concrete.material);
    g.extrude({ points }, .386, lintel - .356, m.terra.material);
  }
  const e = localFace(...west.centre, west.angle);
  for (let j = -3; j <= 3; j++)
    box(m.light, j * 3.041, lintel - .036, -1.571, 1.577, .088, .177, e);
}

export const primaryCourt: ShanghaiSite = {
  key: linksKey, ways: [], requires: [northWay, southWay],
  build(lots, material) {
    const k = campus('Huangpu gallery', lots, material, 0xb88155);
    const { g, m } = k;
    const layout = courtyard(k.outline(northWay), k.outline(southWay));
    const { westPath, main, room, footprint, inside } = layout;
    g.extrude({ points: room }, -.357, lintel + .373, m.grey.material);
    for (const points of [westPath, main]) g.extrude({ points }, -.286, grade + .286, m.tile.material);
    g.extrude({ points: inside }, lintel, lowCourt - lintel - .167, m.concrete.material);
    entrance(k, layout);
    arcade(k, layout);
    wing(k, area(footprint, 0, 0, .226, 1), false);
    wing(k, area(footprint, .776, 0, 1, 1), true);
    theatre(k, inside);
    return k.complete();
  },
};
