import {
  bayPond, crossing, jetty, jettyEnd, landing, quaysideTrees, terrace,
} from './space-shanghai-banks31-dongjiadu-bay-garden-plan';
import { bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { length, localFace, type Point } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import { box, ellipse, loft, post, top } from './space-shanghai-raffles-one-kit';
import type { Vec3 } from './space-state';

// Waterline, warm short lanterns at the balustrade joints and tree
// supports on the stone heads. Keep these below the villa's sight line.
// https://5b0988e595225.cdn.sohucs.com/images/20200103/3f2cabd5bd854daabdd8f1bf57b1af84.jpeg
function pond(k: Landscape) {
  const water = k.paint('Garden pond', 0x354641, .334, .231, .001);
  reflectivePool(water.material);
  const p = bayPond.map(k.project);
  k.fill(water, p, .028);
  const ring = [p[p.length - 1], ...p, p[0]];
  const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
  const outer = k.parallel(ring, .447).slice(1, -1);
  const lip = k.parallel(ring, -.064).slice(1, -1);
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length, a = lip[i], b = lip[j], c = outer[i], d = outer[j];
    const w = length(a, b);
    k.granite.quad(at(a, -.064), at(b, -.064), at(b, .124), at(a, .124), 0, 0, w, .188);
    k.paving.quad(at(a, .124), at(b, .124), at(d, .124), at(c, .124), 0, 0, w, .511);
    k.granite.quad(at(c, .124), at(d, .124), at(d, -.064), at(c, -.064), 0, 0, w, .188);
  }
}

function footbridge(k: Landscape, b: Survey, trimmed: number) {
  const { bark, paving, granite, steel, light } = k;
  const f = localFace(...k.project(b.centre), b.angle);
  const { w, d, h } = b;
  const count = Math.ceil(w / .358);
  const half = w / 2;
  k.pad(granite, bayRect(b).map(k.project), h - .052);
  box(bark, 0, h - .038, 0, w, .076, d + .052, f);
  for (let i = 1; i < count; i++) {
    const u = i * w / count - half;
    top(steel, u - .008, u + .008, -d / 2, d / 2, h + .008, f);
  }
  const start = -half + (b === landing ? trimmed : 1.533);
  const stop = half - (b === jetty ? trimmed : 1.672);
  const width = stop - start, mid = (start + stop) / 2;
  const n = Math.round(width / 3.674);
  for (const s of both) {
    const v = s * (d / 2 - .141);
    box(granite, mid, h + .046, v, width + .135, .136, .279, f);
    box(bark, mid, h + .418, v, width + .218, .116, .173, f);
    box(bark, mid, h + .192, v, width + .218, .076, .107, f);
    for (let i = 0; i <= n; i++) {
      const u = start + width * i / n;
      box(steel, u, h + .183, v, .146, .422, .166, f);
      box(light, u, h + .251, v, .191, .16, .209, f);
      box(steel, u, h + .353, v, .233, .073, .241, f);
      if ((i === 0 && b !== landing) || (i === n && b !== jetty))
        box(paving, u, h + .146, v, .449, .428, .433, f);
    }
  }
}

function seat(k: Landscape, centre: Point) {
  const f = localFace(...k.project(centre), -.171), { bark, paving, steel } = k;
  post(steel, 0, .592, 0, .078, .806, 6, .067, f);
  post(paving, 0, .971, 0, .717, .098, 12, .743, f);
  for (const s of both) {
    box(bark, 1.17 * s, .622, 0, .501, .093, .738, f);
    box(bark, 1.393 * s, .882, 0, .079, .487, .736, f);
    box(steel, 1.177 * s, .387, 0, .214, .474, .359, f);
  }
}

function bankTree(k: Landscape, centre: Point, size: number) {
  const q = k.project(centre);
  const f = localFace(...q, .101), { granite, paving, lawn, bark, light } = k;
  const bed = ellipse(3.936, 3.873, 12);
  loft(granite, f, 0, 0, bed, [[-.221, .937], [.557, .947]]);
  loft(paving, f, 0, 0, bed, [[.534, 1], [.693, 1]]);
  loft(lawn, f, 0, 0, bed, [[.676, .832], [.708, .826]]);
  k.tree(q, size, .693);
  for (let i = 0; i < 3; i++) {
    const a = .179 + i * 2 * Math.PI / 3;
    const c = Math.cos(a), s = Math.sin(a);
    bark.strut(f(1.482 * c, .708, 1.482 * s), f(.038 * c, 3.536, .038 * s), .073, 5);
    box(light, 1.306 * c, .756, 1.306 * s, .193, .141, .197, f);
  }
}

export function bayWater(k: Landscape) {
  pond(k);
  for (const b of [crossing, landing, jetty]) footbridge(k, b, 3.183);
  const bend = localFace(...k.project(jettyEnd), -.219);
  loft(k.bark, bend, 0, 0, ellipse(6.542, 6.452, 18), [[-.116, .937], [.187, 1]]);
  for (let j = 0; j < 8; j++) {
    const a = -.304 - j * .334;
    box(k.steel, 3.059 * Math.cos(a), .296, 3.069 * Math.sin(a), .147, .451, .182, bend);
    box(k.light, 3.059 * Math.cos(a), .533, 3.069 * Math.sin(a), .171, .111, .193, bend);
  }
  const f = localFace(...k.project(terrace.centre), terrace.angle);
  box(k.granite, 0, -.074, 0, 12.778, .423, 13.113, f);
  box(k.bark, 0, terrace.h - .039, 0, terrace.w, .078, terrace.d, f);
  seat(k, [47.833, 3816.318]);
  seat(k, [48.889, 3820.361]);
  seat(k, [44.511, 3821.328]);
  for (const [p, h] of quaysideTrees) bankTree(k, p, h);
}
