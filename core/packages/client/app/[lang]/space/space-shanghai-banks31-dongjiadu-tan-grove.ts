import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { outline } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { court, deck, pond } from './space-shanghai-banks31-dongjiadu-tan-court-plan';
import { eastGrove, groveSeats, westGrove } from './space-shanghai-banks31-dongjiadu-tan-grove-plan';
import { tanWays } from './space-shanghai-banks31-dongjiadu-tan-paths';
import {
  clock, eastAnnex, eastGate, garage, island, lawn, northGate, paths, plaza, southGate, swim,
} from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { length, localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, top } from './space-shanghai-raffles-one-kit';

// The photographs show dark rails between solid pale end panels,
// narrow beds at the path edge and three tapered props over stone mulch.
// https://img3.soufunimg.com/viewimage/agents/2013_11/21/M04/08/DB/wKgFqVKNfGuIFd5ZAAK9H-9ZG2IAAN16AMjyg4AAr03594/1400x1050.jpg
export function gardenSeat(k: Landscape, point: Point, angle: number) {
  const f = localFace(...point, angle);
  box(k.granite, 0, -.187, 0, 2.74, .371, .886, f);
  for (const s of [-1, 1]) {
    box(k.paving, s * 1.226, .273, 0, .272, .65, .747, f);
    box(k.steel, s * 1.226, .332, .381, .092, .089, .037, f);
    box(k.steel, s * 1.107, .745, .299, .058, .341, .066, f);
    box(k.steel, s * 1.107, .892, 0, .074, .076, .681, f);
  }
  for (let i = -6; i <= 6; i++) box(k.steel, i * .18, .688, -.303, .054, .525, .067, f);
  box(k.steel, 0, .937, -.303, 2.289, .088, .088, f);
  for (const z of [-.22, .006, .232]) box(k.bark, 0, .45, z, 2.308, .112, .208, f);
}

export function bracedTree(k: Landscape, p: Point, h: number, y = -.067) {
  const f = localFace(...p, h * 1.47);
  k.tree(p, h, y);
  loft(k.granite, f, 0, 0, ellipse(1.98, 1.74, 9), [[y - .069, 1], [y + .136, .559]]);
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3), c = Math.cos(a), s = Math.sin(a);
    k.bark.strut(f(c * 1.167, y - .111, s * 1.167), f(.076 * c, y + 1.734, .076 * s), .078);
  }
  loft(k.bark, f, 0, 0, ellipse(.536, .536, 6), [[y + 1.515, 1], [y + 1.606, 1]]);
}

function planting(k: Landscape, grove: typeof westGrove) {
  const reserve = [court, deck, pond, garage, clock, northGate, swim, plaza, island, lawn, southGate,
    eastGate, eastAnnex, ...groveSeats(westGrove), ...groveSeats(eastGrove)];
  const clear = [...tanWays.map(k.plan), ...paths.map(p => outline(p).map(k.project)),
    ...reserve.map(f => bayRect(f).map(k.project))];
  const lights = [...westGrove.lights, ...eastGrove.lights].map(k.project);
  // Use a loose strip rather than a repeated solid hedge. Break at
  // crossing paths, seat pads, piers and light fittings.
  function leafy(q: Point, r: number, high: number) {
    if (clear.some(p => !clears(q, p, r * 1.236)) || lights.some(p => length(p, q) < r + .263) ||
      !k.clear(q, 1.249 * r)) return;
    k.crown(k.hedge, q[0], high * .44, q[1], r, high);
  }
  for (const [x, z, h] of grove.trees) {
    const p = k.project([x, z]);
    if (h > 6.7 && Math.sin(x) < -.25) {
      bracedTree(k, p, h);
      continue;
    }
    k.tree(p, h, -.067);
    const n = Math.ceil(h + Math.cos(z) * 2);
    for (let i = 0; i < n; i++) {
      const r = .911 + .289 * Math.cos(x * i + z), t = x + i * 2.4;
      const a = .678 + i * .314;
      leafy([p[0] + a * Math.cos(t), p[1] + a * Math.sin(t)], r, .579 + Math.cos(t * 13) * .143);
    }
  }
  for (const b of groveSeats(grove)) {
    const p = k.project(b.centre);
    gardenSeat(k, p, b.angle);
    const f = localFace(...p, b.angle);
    for (let j = -3; j <= 3; j++) {
      const [x, , z] = f(j * .604, 0, Math.abs(j) === 3 ? -.799 : -1.151);
      leafy([x, z], .554, .467);
    }
  }
  for (const q of grove.lights) {
    const [x, z] = k.project(q);
    box(k.granite, x, -.062, z, .378, .314, .389);
    box(k.steel, x, .546, z, .212, 1.067, .216);
    box(k.light, x, .904, z, .226, .197, .227);
    box(k.steel, x, 1.108, z, .301, .078, .309);
    top(k.granite, x - .085, x + .085, z - .085, z + .085, 1.152);
  }
}

function groveSite(grove: typeof westGrove, name: string, origin: Point): ShanghaiSite {
  return {
    key: grove.key, ways: [], requires: tanWays,
    build(lots, material, _font, roads) {
      const k = landscape(name, origin, 0, lots, material, roads);
      planting(k, grove);
      return k.build();
    },
  };
}

export const tanWestGrove = groveSite(westGrove, 'Shanghai Tan west grove', [-404.52, 3564.72]);
export const tanEastGrove = groveSite(eastGrove, 'Shanghai Tan east grove', [-271.33, 3603.76]);
