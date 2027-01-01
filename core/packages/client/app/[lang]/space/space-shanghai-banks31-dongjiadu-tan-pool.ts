import { ShapeUtils, Vector2 } from 'three';
import { bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { datePalm } from './space-shanghai-banks31-dongjiadu-tan-palms';
import { tanWays } from './space-shanghai-banks31-dongjiadu-tan-paths';
import { poolKey, swim } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import {
  beds, deck, kerbs, ladders, link, loungers, pool, surface,
} from './space-shanghai-banks31-dongjiadu-tan-pool-plan';
import { pavilion, poolPalette, type Palette } from './space-shanghai-banks31-dongjiadu-tan-shelters';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, sides, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, post } from './space-shanghai-raffles-one-kit';
import type { Vec3 } from './space-state';

function poolEdge(k: Landscape, m: Palette) {
  const p = bayRect(deck), h = deck.h;
  const asVec = (plan: Plan) => plan.map(q => new Vector2(...q));
  // Cut the real void from the stone. A single continuous face follows
  // the neck between the lower play pool and the upper pavilion.
  const hole = [...pool].reverse();
  const points = [...p, ...hole];
  const at = (i: number): Vec3 => [points[i][0], h, points[i][1]];
  for (const [a, b, c] of ShapeUtils.triangulateShape(asVec(p), [asVec(hole)])) {
    k.paving.triangle(at(a), at(c), at(b), ...points[a], ...points[c], ...points[b]);
  }
  k.fill(m.water, pool, surface);
  k.pad(k.granite, bayRect(link), link.h);
  sides(p, ([x, z], [u, v], _i, w) => {
    k.granite.quad([x, h, z], [u, h, v], [u, -.404, v], [x, -.404, z], 0, 0, h + .404, w);
  });
  sides(pool, ([x, z], [u, v], _i, w) => {
    m.tiles.quad([x, h, z], [x, -.227, z], [u, -.227, v], [u, h, v], 0, 0, w, .227 + h);
    const dx = (u - x) / w, dz = (v - z) / w, n = Math.ceil(w / .243);
    for (let j = 1; j < n; j++) {
      const [a, b] = [x + dx * w * j / n - dz * .003, z + dz * w * j / n + dx * .003];
      k.paving.quad([a, h, b], [a, -.042, b], [a + dx * .01, -.042, b + dz * .01],
        [a + dx * .01, h, b + dz * .01]);
    }
  });
  const ring = [pool[pool.length - 1], ...pool, pool[0], pool[1]];
  const outer = k.parallel(ring, .25).slice(1, -1);
  const inner = k.parallel(ring, .032).slice(1, -1);
  const q = ([u, v]: Point): Vec3 => [u, h + .008, v];
  for (let i = 0; i < pool.length; i++) {
    k.granite.quad(q(inner[i]), q(inner[i + 1]), q(outer[i + 1]), q(outer[i]));
  }
}

function lounge(k: Landscape, b: Survey) {
  const f = localFace(...b.centre, b.angle), y = deck.h;
  for (const s of both) {
    const x = s * .294;
    for (const v of [-.479, .629]) {
      k.bark.strut(f(x, y + .294, v), f(x, y - .02, v + Math.sign(v) * .096), .068);
    }
    box(k.bark, x, y + .262, .117, .063, .088, 1.731, f);
    k.bark.strut(f(x, y + .278, -.365), f(x, y + .821, -1.017), .075);
  }
  for (let j = 0; j < 8; j++) box(k.paving, 0, y + .341, .882 - j * .161, b.w, .088, .148, f);
  for (let j = 0; j < 6; j++) {
    const height = y + .399 + .083 * j, z = -.404 - j * .104;
    const p = (t: number, h: number) => f(t * b.w / 2, height + h + .036, z - .044);
    const q = (t: number, h: number) => f(t * b.w / 2, height + h - .036, z + .044);
    k.paving.quad(p(1, 0), p(-1, 0), q(-1, 0), q(1, 0));
    k.paving.quad(q(1, -.048), q(-1, -.048), p(-1, -.048), p(1, -.048));
    k.paving.quad(q(-1, 0), q(-1, -.048), q(1, -.048), q(1, 0));
    k.paving.quad(p(1, 0), p(1, -.048), p(-1, -.048), p(-1, 0));
    k.paving.quad(p(1, 0), q(1, 0), q(1, -.048), p(1, -.048));
    k.paving.quad(q(-1, 0), p(-1, 0), p(-1, -.048), q(-1, -.048));
  }
}

// Ladder feet sit on the pool side of the curb. The upper part bends
// back toward the deck below the line of the loungers.
// https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368853065_000/1400x1050.jpg
function ladder(k: Landscape, b: Survey) {
  const f = localFace(...b.centre, b.angle);
  for (const s of both) {
    const x = s * .341;
    post(k.steel, x, .151, -.334, .077, .071, 10, .072, f);
    k.steel.chain([f(x, .109, -.334), f(x, .547, -.334), f(x, .797, -.181),
      f(x, .878, -.049), f(x, .927, .094), f(x, .933, .212), f(x, .912, .319),
      f(x, .858, .382), f(x, .774, .412), f(x, -.147, .412)], .052, 7);
  }
  box(k.steel, 0, .055, .409, .732, .061, .126, f);
}

function borders(k: Landscape, m: Palette) {
  for (const b of kerbs) {
    const [x, z] = b.centre;
    box(m.stone, x, b.h / 2, z, b.w, b.h, b.d);
    box(k.paving, x, b.h, z, b.w + .094, .104, b.d + .092);
    const length = Math.max(b.w, b.d), count = Math.ceil(length / 4);
    for (let j = 0; j < count; j++) {
      const dx = ((j + .5) / count - .5) * length;
      const u = x + (b.w > b.d ? dx : -Math.sign(x) * .232);
      const v = z + (b.w > b.d ? -Math.sign(z) * .23 : dx);
      box(k.steel, u, .422, v, .171, .156, .174);
      box(k.light, u, .412, v, .179, .086, .19);
    }
  }
  for (const b of beds) {
    const [x, z] = b.centre;
    box(m.stone, x, b.h / 2, z, b.w, b.h, b.d);
    box(k.paving, x, b.h, z, b.w + .091, .109, b.d + .099);
    box(k.bark, x, b.h + .044, z, b.w - .351, .057, b.d - .326);
    const cols = Math.ceil(b.w / 1.216), rows = Math.ceil(b.d / 1.241);
    for (let i = 0; i < cols; i++) {
      const u = x + ((i + .5) / cols - .5) * (b.w - .564);
      for (let j = 0; j < rows; j++) {
        const v = z + ((j + .5) / rows - .5) * (b.d - .642);
        k.crown(k.hedge, u, b.h + .347, v, .788, .494 + .203 * Math.cos(u + v * 7.93));
      }
    }
  }
  for (const [i, x, z, size] of [[0, -5.317, 1.894, 1.436], [0, -.816, 1.286, 1.573],
    [1, -2.317, 5.646, 1.767], [5, -12.252, -2.634, 1.645], [6, 11.849, 10.843, 1.592]]) {
    datePalm(k, m.green, [x, z], beds[i].h, size);
  }
}

export const tanPool: ShanghaiSite = {
  key: poolKey, ways: [], requires: tanWays,
  build(lots, material, _font, roads) {
    const k = landscape('Shanghai Tan swimming pool', swim.centre, swim.angle, lots, material, roads);
    const m = poolPalette(k);
    poolEdge(k, m);
    for (const b of loungers) lounge(k, b);
    for (const b of ladders) ladder(k, b);
    borders(k, m);
    pavilion(k, m);
    return k.build();
  },
};
