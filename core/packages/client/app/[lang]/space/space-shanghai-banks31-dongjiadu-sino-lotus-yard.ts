import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  boundary, campus, fence, gate, gateSpan, lotusWay, playground, playKey, school, seats, trees,
} from './space-shanghai-banks31-dongjiadu-sino-lotus-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, length, localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

function gates(k: Landscape, font: Font, teal: Members) {
  const f = localFace(25.353, gate, -Math.PI / 2);
  for (const s of both) {
    const g = turn(f, gateSpan / 2 * s, 0, 0);
    box(k.granite, 0, 1.968, 0, .637, 4.103, .807, g);
    box(k.paving, 0, 2.339, 0, .674, 3.483, .878, g);
    panel(k.steel, 0, 2.381, .462, .365, 2.386, g);
    if (s === 1) {
      panel(teal, 0, 1.463, .49, .297, .382, g);
      inscription(k, g, font, '58', [0, 1.464, .515], .229, .136, k.paving);
    }
    for (let j = -1; j <= 1; j++)
      box(k.light, j * .087, 2.846, .496, .036, 1.109, .062, g);
    for (let i = 0; i < 8; i++) {
      const u = (gateSpan / 2 + .423 + i * .121) * s;
      box(k.steel, u, 1.063, -.217, .061, 1.758, .257, g);
      for (const t of both)
        k.steel.strut(f(u, .312, -.057), f(u + .213 * t, 1.863, -.057), .033);
    }
  }
  box(k.steel, 0, 4.101, -.415, 7.447, .194, 2.725, f);
  box(k.paving, 0, 4.313, -.407, 7.989, .391, 2.957, f);
  box(teal, 0, 4.496, -.395, 8.12, .145, 3.094, f);
  for (const s of both) box(k.light, 0, 3.977, -.417 + .739 * s, 4.898, .077, .071, f);
  const sign = turn(f, -8.931, 0, 0);
  box(k.granite, 0, .578, -.169, 10.263, 1.035, .713, sign);
  box(k.paving, 0, 1.642, -.144, 10.143, 1.324, .699, sign);
  box(teal, 0, 2.31, -.136, 10.179, .077, .765, sign);
  inscription(k, sign, font, '荷花池幼儿园', [-.163, 1.72, .224], 5.464, .674, k.steel, '幼儿园');
  panel(teal, 3.854, 1.711, .227, 1.193, .479, sign);
  inscription(k, sign, font, '融创部', [3.854, 1.713, .252], .995, .252, k.paving, '58');
  for (let i = 0; i < 9; i++) {
    const [x, , z] = sign(i - 4.191, .721, .607);
    k.crown(k.hedge, x, .493, z, .818, .628);
  }
}

function railings(k: Landscape) {
  for (const [p, q] of fence) {
    const f = front([...p], [...q]);
    const w = length([...p], [...q]);
    const n = Math.ceil(w / 3.138);
    box(k.granite, 0, .268, 0, w, .484, .281, f);
    for (const y of [.561, 1.758]) box(k.steel, 0, y, 0, w + .034, .054, .094, f);
    for (let i = 0; i < n; i++) {
      const x = (i / n - .5) * w;
      box(k.paving, x, 1.096, 0, .197, 1.526, .225, f);
      box(k.granite, x, 1.874, 0, .238, .105, .265, f);
      for (let j = 1; j < 15; j++) {
        const u = x + w * j / (15 * n);
        // Four vertical faces only. Both ends lie inside continuous rails.
        for (const s of both) {
          panel(k.steel, 0, 1.157, .021, .041, 1.214, turn(f, u, 0, s > 0 ? 0 : Math.PI));
          panel(k.steel, 0, 1.157, .021, .042, 1.214, turn(f, u, 0, s * Math.PI / 2));
        }
      }
    }
  }
}

function play(k: Landscape, teal: Members, mint: Members) {
  k.pad(k.granite, boundary, playground - .016);
  k.fill(k.paving, campus(-25.163, 25.216, -42.947, 42.954), playground);
  k.fill(teal, campus(-11.746, 22.427, -.747, 17.894), playground + .013);
  k.fill(mint, campus(-24.774, -16.038, .217, 17.994), playground + .013);
  const arc = (x: number, z: number, r: number, from: number, to: number) =>
    Array.from({ length: 32 }, (_, i): Point => {
      const t = from + (to - from) * i / 31;
      return [x + Math.cos(t) * r, z + Math.sin(t) * r];
    });
  for (const [j, [x, z, dir]] of [[-6.576, 13.122, -1], [8.106, 3.613, 1], [16.12, 13.119, -1]].entries()) {
    const line = arc(x, z, j === 1 ? 6.244 : 4.091, -dir * .392, dir * 3.547);
    k.strip(mint, line, 1.341, playground + .022);
    k.strip(k.paving, line, .073, playground + .027, .562);
    k.strip(k.paving, line, .074, playground + .028, -.559);
    if (j === 1) continue;
    k.fill(mint, arc(x, z, .739, 0, 6.086), playground + .022);
  }
  for (const x of [-22.439, -20.159, -17.843])
    k.strip(k.paving, [[x, 1.156], [x, 16.877]], .075, playground + .026);
  for (const [x, z] of seats) {
    box(k.granite, x, .368, z, 3.114, .511, .628);
    for (let i = -1; i <= 1; i++) box(k.bark, x, .657, z + i * .217, 3.223, .109, .188);
  }
}

function planting(k: Landscape) {
  for (const p of [campus(-24.844, 24.593, -42.223, -35.191),
    campus(-24.841, -16.14, 19.131, 42.022), campus(-15.997, 19.052, 38.664, 42.022),
    campus(21.119, 24.632, 21.561, 42.022)]) {
    k.fill(k.lawn, p, playground + .057);
    const [[u, v], , [r, s]] = p;
    for (let z = v + .944; z < s; z += 1.77) {
      for (let x = u + 1.118; x < r; x += 2.146) {
        const h = .591 + .236 * Math.sin(8.32 * x + z);
        k.crown(k.hedge, x, .497, z, 1.359, h);
      }
    }
  }
  for (const [i, p] of trees.entries()) k.tree(p, i < 10 ? 7.121 : 6.657, playground + .054);
}

export const sinoLotusYard: ShanghaiSite = {
  key: playKey, ways: [], requires: [lotusWay],
  build(lots, material, font, roads) {
    const k = landscape('Sino Lotus forecourt', school.centre, school.angle, lots, material, roads);
    const teal = k.paint('Lagoon playing surface', 0x538781, .021, .869, .073, 'tarmac');
    const mint = k.paint('Jade playing surface', 0x74a99e, .024, .86, .076, 'tarmac');
    play(k, teal, mint);
    gates(k, font, teal);
    railings(k);
    planting(k);
    return k.build();
  },
};
