import { bake, colours, type Site } from './space-shanghai-banks31-dongjiadu-lanting';
import { footprint, lane, places, type Place } from './space-shanghai-banks31-dongjiadu-lanting-place';
import { ruyi } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import { course, type Paint } from './space-shanghai-banks31-dongjiadu-lanting-skin';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { zhongfuWay } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { block, front, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function service(m: Paint, f: Face, side: number, h: number, w: number) {
  const r = w / 2, high = h - .884;
  box(m.iron, 0, .241, .064, w + .096, .42, .183, f);
  box(m.bronze, 0, high, .113, w + .178, .214, .339, f);
  box(m.gold, 0, high - .09, .303, w + .077, .047, .041, f);
  box(m.stone, 0, h - .112, .06, w + .164, .297, .377, f);
  if (w < 2.541) return;
  const n = Math.max(1, Math.round((w - .413) / 2.679)), span = (w - .414) / n;
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * span;
    const g = turn(f, x, 0, 0);
    const door = w > 5.7 && i === Math.floor(n / 2) && side % 3 === 0;
    const lo = door ? .116 : i % 2 === 0 ? .946 : 1.746;
    const hi = high - .486, half = .427 * span;
    panel(m.iron, 0, (lo + hi) / 2, .117, half * 2 + .138, hi - lo + .121, g);
    sheet(m.louvre, g, lo, hi, -half, half, .142, 0, 0, half * 2, hi - lo);
    for (const s of both) jamb(m.bronze, g, s * half, lo - .11, hi + .11, .085, .204);
    if (door) {
      box(m.iron, 0, lo + 1.367, .176, half * 2 - .184, 2.676, .128, g);
      box(m.bronze, 0, lo + 1.378, .244, .058, 2.553, .064, g);
      box(m.gold, 0, lo + 2.785, .281, 2 * half, .082, .613, g);
      box(m.light, 0, lo + 2.716, .317, .597, .081, .138, g);
      for (const s of both) {
        box(m.gold, s * .135, lo + 1.23, .301, .047, .41, .063, g);
        panel(m.louvre, s * half * .484, lo + .754, .251, half - .249, .612, g);
      }
    } else {
      const steps = Math.max(2, Math.round((hi - lo) / .291));
      for (let j = 0; j < steps; j++) {
        const y = lo + (j + .5) * (hi - lo) / steps;
        panel(m.iron, 0, y, .198, half * 2, .085, g);
      }
    }
  }
  for (const s of both) {
    const u = s * (r - .275);
    jamb(m.bronze, f, u, .197, high, .076, .168);
    panel(m.gold, u, 2.225, .191, .039, 2.744, f);
  }
}

function collector(m: Paint, f: Face, y: number, n: number, w: number) {
  for (let i = 0; i < n; i++) {
    const a = turn(f, 0, 1.796 * (i - (n - 1) / 2), 0);
    const left = -w / 2, right = w / 2;
    const rear = y + .594, front = y + .259;
    m.iron.quad(a(left, front, .78), a(right, front, .78), a(right, rear, -.78), a(left, rear, -.78));
    for (const s of both) {
      const h = s > 0 ? front : rear;
      box(m.bronze, 0, h, .792 * s, w + .093, .084, .069, a);
      for (const t of both) {
        const x = .41 * t * w;
        box(m.iron, x, (h + y) / 2, s * .609, .088, h - y + .161, .106, a);
      }
    }
    const count = Math.ceil(w / 1.375);
    for (let j = 0; j <= count; j++) {
      const x = left + j * w / count;
      m.slab.strut(a(x, front, .788), a(x, rear, -.788), .039);
    }
  }
}

function station(k: Site, m: Paint, p: Place) {
  const h = p.plantHeight, points = p.equipment;
  k.g.extrude({ points }, -.381, h + .381, m.stone.material);
  k.g.extrude({ points }, h - .074, .151, m.slab.material);
  sides(points, (a, b, i, w) => {
    const f = front(a, b);
    service(m, f, i, h, w);
    box(m.stone, 0, h + .185, -.035, w + .103, .424, .279, f);
    box(m.bronze, 0, h + .402, -.026, w + .218, .083, .352, f);
  });
  if (p.west) {
    collector(m, localFace(-102.188, -58.181, 0), h, 8, 4.608);
    collector(m, localFace(-95.95, -58.181, 0), h, 8, 5.337);
  } else {
    collector(m, localFace(64.122, -103.438, 0), h, 3, 12.773);
    collector(m, localFace(80.764, -88.357, Math.PI / 2), h, 3, 17.987);
    collector(m, localFace(75.12, -98.258, 0), h, 3, 4.714);
  }
}

function door(m: Paint, f: Face) {
  sheet(m.lobby, f, .152, 3.684, -1.939, 1.939, .199, 0, 0, 4, 1);
  panel(m.iron, 0, 1.871, .217, .069, 3.487, f);
  for (const s of both) {
    jamb(m.bronze, f, s * 2.091, .097, 3.711, .302, .386);
    panel(m.iron, s * 1.011, 1.877, .222, .079, 3.564, f);
    box(m.gold, s * .143, 1.534, .263, .052, 1.053, .087, f);
    box(m.stone, s * 2.684, 1.91, .134, .798, 3.779, .391, f);
    box(m.light, s * 2.672, 1.803, .353, .097, 1.464, .126, f);
  }
  box(m.gold, 0, 3.033, .229, 4.194, .069, .128, f);
  box(m.bronze, 0, 3.842, .215, 6.232, .28, .54, f);
}

function club(k: Site, m: Paint, p: Place) {
  const { x, z, h, w } = p.club, centre: Point = [x, z], r = 1.157;
  const points = footprint(p.club, r), n = p.west ? 1 : 2;
  k.g.extrude({ points }, -.375, h + .375, m.stone.material);
  k.g.extrude({ points }, h - .093, .15, m.slab.material);
  sides(points, (a, b, i, span) => {
    const f = front(a, b), half = span / 2;
    const entry = i === points.length - 1;
    const u = x - p.hall.x;
    const bays = Math.ceil(span / 1.644);
    for (let j = 0; j < n; j++) {
      const y = j * 4.736, top = j === n - 1 ? h - .643 : y + 4.419;
      const low = y + (j ? .511 : .252);
      sheet(m.lobby, f, low, top, -half, half, .048, 0, j, bays, j + 1);
      for (let t = 0; t < bays; t++) {
        const x = span * (t / bays - .5);
        if (j === 0 && entry && Math.abs(x - u) < 3.151) continue;
        const pier = span > 3.414 && t % 4 === 1;
        jamb(pier ? m.stone : m.iron, f, x, low - .068, top + .093, pier ? .535 : .087, pier ? .328 : .139);
        if (pier) {
          panel(m.gold, x, (low + top) / 2, .361, .12, top - low, f);
          panel(m.glow, x, low + 1.942, .375, .072, 1.444, f);
        }
      }
    }
    if (entry) door(m, turn(f, u, 0, 0));
  });
  if (!p.west) course(p.club, 4.732, r, 5, [
    [-.061, -.339, m.iron], [-.365, -.32, m.slab], [-.432, -.256, m.gold],
    [-.434, .26, m.bronze], [-.353, .328, m.light], [.041, .349, m.stone],
  ], centre);
  course(p.club, h, r, 5, [
    [.041, -.741, m.slab], [-.413, -.741, m.slab], [-.419, -.68, m.light], [-.381, -.607, m.bronze],
    [-.571, -.477, m.iron], [-.571, -.136, m.stone], [-.614, -.079, m.gold],
    [-.614, .044, m.bronze], [.232, .044, m.slab], [.232, .375, m.stone],
    [.394, .381, m.bronze], [.394, -.033, m.stone],
  ], centre);
  // The aerial shows a green roof interrupted by the central equipment strip.
  const turf = new Members(k.g, bedding(k.finish('Low roof planting', 0x77834d, .041, .872, .113)));
  const f = localFace(x, z, 0), d = p.club.d / 2 - 1.112;
  for (const s of both) {
    const width = w / 2 - 5.452, u = s * (4.36 + width / 2);
    box(m.stone, u, h + .151, 0, width, .221, d * 2, f);
    top(turf, u - width / 2 + .158, u + width / 2 - .158, -d + .179, d - .179, h + .289, f);
    for (const v of both)
      box(m.bronze, u, h + .279, v * (d - .069), width, .093, .117, f);
  }
  turf.flush();
  collector(m, f, h, p.west ? 5 : 8, 7.168);
  if (p.west) {
    const u = x - w / 2 + 3.851;
    const frame = localFace(u, z, 0);
    box(m.stone, 0, h + .777, 0, 4.823, 1.543, 7.116, frame);
    box(m.iron, 0, h + 1.589, 0, 5.054, .138, 7.377, frame);
    for (let j = -1; j <= 1; j++) box(m.louvre, 0, h + 1.708, j * 2.101, 4.076, .191, 1.941, frame);
  }
  const pad: Plan = footprint({ x: p.hall.x, z: z - p.club.d / 2 - .51, w: 6.399, d: 1.14 });
  k.g.extrude({ points: pad }, -.362, .354 + lane + .017, m.stone.material);
}

export const lantingAnnexes: ShanghaiSite[] = places.map(p => ({
  key: p.annexKey, ways: [], requires: [zhongfuWay],
  build(lots, material) {
    const k = block('Lanting ' + (p.west ? 'west' : 'east') + ' services', ruyi.centre, lots, material);
    const m = colours(k);
    station(k, m, p);
    club(k, m, p);
    return bake(k, m, ruyi.angle);
  },
}));
