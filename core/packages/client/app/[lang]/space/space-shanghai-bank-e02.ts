import {
  front, planPoint, ribbon, sides, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import {
  anchor, expand, fillet, pitch, roof, shift, signs, taikooSite, type Site,
} from './space-shanghai-qiantan-taikoo-kit';
import { course } from './space-shanghai-qiantan-taikoo-loop';

// Central block of the Wood Zone. The thermal wood facing and green panels
// follow Koshii's completed facade photos. Setbacks, bays and plant are
// estimates within way 1206370540, on the 5+design L01 / RF registration.
// https://www.5plusdesign.com/architecture/taikoo-li-qiantan
// https://prtimes.jp/main/html/rd/p/000000002.000107271.html
const way = 1206370540;
const cornerSteps = 6;
const eastSide = 2 * (cornerSteps + 1) - 1;
const southSide = 3 * (cornerSteps + 1) - 1;
// The two optional bridge spans terminate on this existing strip.
export const woodBend = { start: 55.1, end: 98.74, half: 2.72, drop: .081, bearing: Math.atan2(-45.3, 255.1) };
export function woodPlan(points: Plan) {
  const c = Math.cos(woodBend.bearing), s = Math.sin(woodBend.bearing);
  return points.map(([x, z]): Point => [
    c * (x - anchor[0]) + s * (z - anchor[1]), c * (z - anchor[1]) - s * (x - anchor[0]),
  ]);
}
export function woodRoof(lot: Plan) {
  return fillet(expand(lot, -.51), 9.7, cornerSteps);
}

function entrance(k: Site, f: Face, low: number, high: number, half: number) {
  const { m, beam } = k;
  const depth = 1.28, spring = low + 3.62;
  for (const s of signs) {
    beam(f, s * half, (low + high) / 2, -.53, .26, high - low, 1.65, m.wood);
    for (let i = 0; i < 7; i++) {
      beam(f, s * (half + i * .19), (low + high) / 2, .18, .12, high - low, .39, m.teak);
    }
    beam(f, s * 1.34, (low + spring) / 2, -depth + .06, .086, spring - low, .14, m.dark);
    beam(f, s * .19, low + 1.32, -depth + .14, .048, 1.56, .064, m.teak);
    for (const y of [low + .59, low + 2.05]) {
      beam(f, s * .19, y, -depth + .07, .047, .047, .15, m.dark);
    }
  }
  beam(f, 0, (low + spring) / 2, -depth + .03, .064, spring - low, .082, m.dark);
  beam(f, 0, spring, -depth + .04, half * 2, .12, .19, m.dark);
  beam(f, 0, spring + .22, -.09, half * 2 + 2.59, .29, 2.45, m.wood);
  beam(f, 0, spring + .085, .99, half * 2 + 2.3, .054, .08, m.night);
  beam(f, 0, high - .44, -.47, half * 2, .89, 1.66, m.teak);
}

function shopFloor(k: Site, skin: Plan, level: number) {
  const { m, beam, g } = k;
  const low = pitch[level], high = pitch[level + 1] - .7;
  const h = high - low, y = (high + low) / 2;
  sides(skin, (a, b, i, w) => {
    const f = front(a, b);
    // Encode exactly one gallery curtain row per storey. Narrow portions of
    // the rounded corners keep a single pane between the vertical joints.
    const glazing = (x: number, end: number, recess = 0) => {
      const panes = Math.max(1, Math.round((end - x) / 1.56));
      const pane = (end - x) / panes;
      ribbon(g, [f(x, high, recess), f(end, high, recess)], [f(x, low, recess), f(end, low, recess)],
        m.shop, (u, v) => [1.49 * (i * 29 + u / pane), 10.299 + 5.136 * (level + 1 - v)]);
      if (recess) return;
      for (let n = 2; n < panes; n += 2) {
        const post = n % 6 === 0;
        beam(f, x + n * pane, y, .054, post ? .21 : .066, h, post ? .31 : .15, post ? m.wood : m.dark);
      }
      if (end - x > 5) {
        beam(f, (x + end) / 2, low + .119, .04, end - x - .04, .243, .109, m.dark);
        if (level < 3) {
          beam(f, (x + end) / 2, high - .36, .08, end - x - .04, .747, .19, m.wood);
          k.inlay(f, (x + end) / 2, high - .672, .178, end - x - .12, .049, m.night);
        }
      }
    };
    const door = level === 0 ? (i === southSide ? 4.5 : i === eastSide ? 3.07 : 0)
      : level === 3 && i === 4 * (cornerSteps + 1) - 1 ? 2.12 : 0;
    if (door) {
      glazing(-w / 2, -door);
      glazing(-door, door, -1.28);
      glazing(door, w / 2);
      entrance(k, f, low, high, door);
    } else {
      glazing(-w / 2, w / 2);
    }
    if (w < 5) {
      // Bent channel returns to the glazing at each radial joint. The slab
      // closes the ends and the shop glass closes its rear.
      const x = w / 2;
      const joint = (y: number) => [f(x - .066, y), f(x - .066, y, .106), f(x, y, .106), f(x, y)];
      ribbon(g, joint(high), joint(low), m.dark);
      if (level === 3 && i > eastSide) {
        const battens = Math.ceil(w / .49);
        for (let n = 0; n < battens; n++) {
          const u = w * ((n + .5) / battens - .5);
          beam(f, u, high - .456, .272, .116, .922, .181, m.teak);
        }
      }
      return;
    }
    if (w < 10) return;
    // Alternating planted infills and projecting cedar blades stop short
    // of the two recessed doorways on the wide and eastern elevations.
    const side = i === eastSide || level === 2 ? -1 : 1;
    const width = Math.min(w * .235, level === 0 ? 6 : 9.4);
    const centre = side * (w / 2 - width * .55);
    const planted = (level + i) % 3 === 0;
    beam(f, centre, y, .162, width, h, .338, planted ? m.turf : m.wood);
    const fins = Math.ceil(width / (planted ? 1.22 : .39));
    for (let n = 0; n < fins; n++) {
      const u = centre + width * ((n + .5) / fins - .5);
      beam(f, u, y, .385, .119, h, .205, m.teak);
    }
    beam(f, centre, low + .226, .34, width + .11, .452, .53, m.wood);
  });
}

function arcade(k: Site, lot: Plan) {
  const { m, plate, band, trim, g } = k;
  // Four 140 mm risers connect the -1 m external grade to the shared
  // -0.44 m gallery datum. Keep the same column axes on all three levels.
  const base = fillet(expand(lot, -1.36), 8.6, cornerSteps);
  plate(base, 0, .158, m.pearl);
  for (let i = 1; i <= 3; i++) {
    const tread = fillet(expand(lot, -1.36 + i * .41), 8.6, cornerSteps);
    plate(tread, -.14 * i, i === 3 ? .35 : .158, m.pearl);
  }
  for (let level = 0; level < 3; level++) {
    const y = pitch[level + 1];
    const edge = level === 2 ? woodRoof(lot) : fillet(expand(lot, [-.96, -.63][level]), [8.9, 10.7][level], cornerSteps);
    const wallLine = fillet(expand(lot, [-2.61, -3.88, -3.34][level]), 8.28, cornerSteps);
    shopFloor(k, wallLine, level);
    plate(edge, y, .7, m.pearl);
    // Thermowood fascia follows the curved slab with a splayed underside,
    // narrow shadow reveals and continuous lighting at its lower lip.
    wall(g, expand(edge, .026), y - .685, y - .31, m.wood, expand(edge, .228));
    band(edge, y - .31, y + .23, m.wood, .228);
    wall(g, expand(edge, .061), y - .63, y - .577, m.night, expand(edge, .09));
    band(edge, y - .292, y - .253, m.dark, .235);
    band(edge, y - .053, y + .004, m.teak, .237);
    trim(edge, y + .28, .101, .42, m.teak, .052);
    band(edge, y, y + .224, m.wood, -.114);
    band(edge, y + .27, y + 1.191, m.glass, -.045);
    trim(edge, y + 1.244, .085, .102, m.dark, -.045);
    sides(base, (a, b, i, w) => {
      if (w < 16) return;
      const f = front(a, b);
      const bays = Math.max(2, Math.round(w / 7.2));
      for (let j = 0; j < bays; j++) {
        const u = w * ((j + .5) / bays - .5);
        if (Math.abs(u) < 6 && (i === southSide || i === eastSide)) continue;
        k.beam(f, u, (pitch[level] + y - .7) / 2, -.419, .326, y - .7 - pitch[level], .455, m.pearl);
      }
    });
  }
}

// Only the supported bend of the north loop lies on this roof. Let both
// ends taper onto the deck before the guardrail at the edge of the lot.
function bend(k: Site) {
  const { m, g } = k;
  const { d, section } = course(true);
  const { start, end, half, drop } = woodBend;
  const stations = [start, ...d.filter(s => s > start && s < end), end];
  const line = (u: number, lift = 0) => stations.map((s, i) =>
    section(s, u, lift - (i === 0 || i === stations.length - 1 ? drop : 0)));
  ribbon(g, line(-half), line(half), m.rubber);
  for (const s of signs) {
    const edge = half * s;
    const a = line(edge), b = line(edge, -.084);
    ribbon(g, s > 0 ? a : b, s > 0 ? b : a, m.wood);
    for (const u of [s * .815, s * 2.457]) {
      ribbon(g, line(u - .038, .006), line(u + .038, .006), m.pearl);
    }
  }
}

function upperGarden(k: Site, south: Face) {
  const { m, beam, plate, trim } = k;
  const at = (u: number, v: number) => planPoint(south, u, -v);
  const plan = fillet([
    at(-25.5, 60.4), at(-.86, 60.4), at(18.9, 15.9), at(12.7, 10.4),
    at(1.3, 24.1), at(-9.7, 29.9), at(-26.5, 31.9),
  ], 6.25, cornerSteps);
  shopFloor(k, plan, 3);
  const top = pitch[4];
  trim(plan, top - .69, .99, .28, m.wood, .127);
  k.band(plan, top - 1.647, top - 1.583, m.night, .281);
  plate(expand(plan, .61), top, .7, m.wood);
  k.band(plan, top - .604, top - .552, m.night, .624);
  trim(plan, top + .17, .268, .33, m.teak, .47);
  plate(expand(plan, .25), top + .097, .119, m.turf);
  const plant = shift(south, -11.5, -49.3);
  beam(plant, 0, top + .54, 0, 19.2, 1.01, 6.3, m.wood);
  beam(plant, 0, top + 1.073, 0, 19.5, .143, 6.56, m.pearl);
  for (const u of [-6.42, 0, 6.42]) {
    beam(plant, u, top + 1.2, 0, 4.33, .17, 3.41, m.dark);
    for (let j = -5; j <= 5; j++) beam(plant, u, top + 1.297, j * .29, 4.17, .072, .098, m.pearl);
  }
  // The low planted crescent is inside the turn, clear of all three lanes.
  const garden = fillet([at(-26, 16.84), at(-15, 15.2), at(-6.91, 10.37),
    at(-2.6, 5.37), at(-25.47, 5.37)], 3.9, 5);
  plate(garden, roof + .44, .457, m.wood);
  plate(expand(garden, -.228), roof + .58, .172, m.turf);
  for (const [i, p] of expand(garden, -.76).entries()) {
    k.crown(p, roof + .586, .574, .237 + .091 * (i % 3), m.turf, i);
  }
  for (const [u, v, radius] of [[-22, 12.4, 1.43], [-15.8, 9.18, 1.1], [-9.67, 8.61, .82]]) {
    const p = at(u, v);
    k.pillar(p, roof + .53, 1.53, .109, m.wood);
    k.crown(p, roof + 2.41, radius, 1.04, m.turf, u);
    k.crown(at(u + .62, v + .41), roof + 2.97, radius * .78, .82, m.turf, v);
  }
}

export const bankE02: ShanghaiSite = {
  key: 'bankE02', ways: [way],
  build(lots, material, font) {
    const k = taikooSite(lots, material, font, true);
    const lot = woodPlan(lots.get('way/' + way)!.points.slice(0, -1));
    arcade(k, lot);
    upperGarden(k, front(lot[2], lot[3]));
    bend(k);
    const group = k.group();
    group.name = 'Taikoo Li Qiantan Wood Zone rooftop bend';
    return group;
  },
};
