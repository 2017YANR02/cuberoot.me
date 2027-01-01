import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { figure, vessel } from './space-shanghai-banks31-dongjiadu-tan-figure';
import {
  back, columns, flowerbeds, islandEdge, meadow, palms, piers, raise, seats, slide, tiers, trace,
  trees, upper,
} from './space-shanghai-banks31-dongjiadu-tan-garden-plan';
import { bracedTree, gardenSeat } from './space-shanghai-banks31-dongjiadu-tan-grove';
import { datePalm } from './space-shanghai-banks31-dongjiadu-tan-palms';
import { tanWays } from './space-shanghai-banks31-dongjiadu-tan-paths';
import { island, lawn, plaza, sculptureKey } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { between, sides, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, loft, plain, top } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

function sunkenSquare(k: Landscape) {
  k.pad(k.paving, bayRect(plaza).map(k.project), plaza.h);
  for (const [i, step] of tiers.entries()) {
    k.fill(k.granite, bayRect(step), step.h);
    if (i % 4) continue;
    // Only the exposed risers are needed between the adjoining treads.
    for (const s of both) {
      if (s < 0 && i > 8 || s > 0 && i < 8) continue;
      const offset = s < 0 ? -step.d : 0, y = step.h;
      const w = step.w / 2 + offset, d = -step.centre[1] + step.d / 2 + offset;
      const outline: Plan = [[-w, -d], [w, -d], [w, d], [-w, d]];
      sides(outline, (a, b, _j, span) => {
        const [x, z] = s > 0 ? a : b, [u, v] = s > 0 ? b : a;
        k.granite.quad([x, y, z], [u, y, v], [u, y - raise, v], [x, y - raise, z],
          0, 0, raise, span);
      });
      const a = w - .069 * s, b = d - .069 * s;
      for (const t of both) {
        top(k.paving, -a, a, b * t - .016, b * t + .016, y + .008);
        top(k.paving, a * t - .016, a * t + .016, -b + .016, b - .016, y + .008);
      }
    }
  }
  // Pale stone inlays separated by rings of grass.
  const at = (i: number, r: number): Vec3 =>
    [r * Math.cos(i * Math.PI / 32), .052, r * Math.sin(i * Math.PI / 32)];
  for (let j = 0; j < 8; j++) {
    const r = .951 + j * .332;
    for (let i = 0; i < 64; i++) k.lawn.quad(at(i, r), at(i + 1, r), at(i + 1, r + .162), at(i, r + .162));
  }
}

function colonnade(k: Landscape) {
  for (const b of columns) {
    const [x, z] = b.centre, h = b.h, stem = h - .698;
    box(k.paving, x, upper + .129, z, b.w, .266, b.d);
    box(k.granite, x, (stem + upper) / 2, z, .451, stem - upper, .454);
    for (const s of both) {
      for (const t of both)
        box(k.paving, x + s * .182, (stem + upper) / 2, z + t * .182, .244, stem - upper, .246);
    }
    box(k.granite, x, stem, z, .687, .183, .689);
    box(k.paving, x, stem + .113, z, .825, .092, .83);
    const shape: Plan = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    loft(k.paving, plain, x, z, shape, [[stem + .117, .27], [h - .158, .39], [h, .412],
      [h + .017, .389], [h - .086, .299]]);
  }
  for (const b of [...back, ...piers]) {
    const [x, z] = b.centre;
    box(k.steel, x, (b.h + upper) / 2, z, b.w, b.h - upper + .04, b.d);
    box(k.paving, x, b.h, z, b.w + .089, .123, b.d + .127);
    box(k.granite, x, upper + .172, z, b.w + .081, .371, b.d + .093);
  }
}

// Paired shallow red slides at the edge of the change in level.
function children(red: Members) {
  const [x, z] = slide.centre, top = slide.h - .251, foot = plaza.h + .054;
  const a = z - slide.d / 2, b = z + slide.d / 2;
  const middle = a + .582;
  box(red, x, (top + upper) / 2, a + .291, slide.w, top - upper, .582);
  red.strut([x, top - .063, middle], [x, foot, b], slide.w, 4, .13);
  for (const s of [-1, 0, 1]) {
    const u = x + s * (slide.w / 2 - .064);
    red.strut([u, top + .037, middle], [u, foot + .091, b], .127, 4, .256);
    box(red, u, top + .041, a + .301, .129, .321, .594);
    box(red, u, foot + .087, b, .126, .277, .076);
  }
  box(red, x, foot, b, slide.w, .133, .048);
  // The support tops follow the slope of the pan and stop within
  // its thickness. Neither support should project above the slide.
  for (const v of [middle + .587, b - .491]) {
    const y = foot + (top - .063 - foot) * (b - v) / (b - middle);
    for (const s of both) box(red, x + .491 * s, (plaza.h + y) / 2, v, .096, y - plaza.h, .113);
  }
}

function azaleas(k: Landscape, bronze: Members) {
  for (const b of flowerbeds) {
    const [x, z] = b.centre;
    box(k.granite, x, .059, z, b.w + .116, .139, b.d + .124);
    box(k.lawn, x, .129, z, b.w, .031, b.d);
    for (let row = -2; row <= 2; row++) {
      for (let j = -2; j <= 2; j++) {
        const u = x + .51 * j, v = z + .434 * row + .079 * Math.cos(u * 14);
        k.crown(k.hedge, u, .321, v, .421, .321 + .081 * Math.sin(u * v));
      }
    }
  }
  const [x, z] = k.project(island.centre), y = island.h;
  const edge = (r: number) => islandEdge(r).map(k.project);
  const rim = edge(island.w / 2);
  k.pad(k.granite, rim, y - .096);
  k.fill(k.paving, rim, y);
  sides(rim, ([x, z], [u, v]) =>
    k.paving.quad([x, y, z], [u, y, v], [u, y - .096, v], [x, y - .096, z]));
  k.fill(k.lawn, edge(island.w / 2 - .293), y + .017);
  const trim = edge(island.w / 2 + .017);
  for (let i = 0; i < trim.length; i++) {
    const [u, v] = trim[i], [a, b] = trim[(i + 1) % trim.length];
    bronze.strut([u, y - .176, v], [a, y - .176, b], .041);
  }
  k.tree([x, z], 10.37, y);
  for (let i = 0; i < 41; i++) {
    const a = i * 2.39996, r = .436 + 3.286 * Math.sqrt(i / 41);
    const h = .487 + .94 / (r + .891);
    k.crown(k.hedge, x + r * Math.cos(a), y + .54 * h, z + r * Math.sin(a), .823, h);
  }
}

function grass(k: Landscape, green: Members) {
  // Two close, worn tracks around the lawn. Smooth only the inside of
  // each bend. Keep the ends on the brick walks at either end.
  const centre: Plan = [trace[0]];
  for (let i = 1; i + 1 < trace.length; i++) {
    const a = between(trace[i - 1], trace[i], .68);
    const b = between(trace[i], trace[i + 1], .32);
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      centre.push(between(between(a, trace[i], t), between(trace[i], b, t), t));
    }
  }
  centre.push(trace[trace.length - 1]);
  const line = centre.map(meadow).map(k.project);
  for (const s of both) k.strip(k.paving, line, .136, lawn.h, s * .127);
  const at = (x: number, z: number): Point => k.project(meadow([x, z]));
  for (const [x, z, h] of trees) bracedTree(k, at(x, z), h);
  for (const [x, z, h] of palms) datePalm(k, green, at(x, z), -.039, h);
  for (const b of seats) gardenSeat(k, k.project(meadow(b.centre)), b.angle + lawn.angle - plaza.angle);
  for (const s of both) {
    const run = s > 0 ? [-14.677, 4.274, -7.196] : [13.426, 4.427, -7.279];
    for (let i = 0; i < 15; i++) {
      const [u, v] = at(run[0] + .312 * Math.cos(i * .513), run[2] + run[1] * i / 14);
      k.crown(k.hedge, u, .218, v, .51, .431);
    }
  }
}

// https://img3.soufunimg.com/viewimage/agents/2013_11/21/M05/08/DB/wKgFqFKNfG6ITOGfAAJaXrG35t4AAN15QA6keYAAlp2531/1400x1050.jpg
export const tanGarden: ShanghaiSite = {
  key: sculptureKey, ways: [], requires: tanWays,
  build(lots, material, _font, roads) {
    const k = landscape('Shanghai Tan sculpture garden', plaza.centre, plaza.angle, lots, material, roads);
    const bronze = k.paint('Weathered bronze', 0x435148, .614, .497, .119);
    const green = k.paint('Small date palms', 0x476444, .062, .891, .052);
    sunkenSquare(k);
    colonnade(k);
    azaleas(k, bronze);
    figure(k, bronze);
    vessel(k, bronze);
    children(k.paint('Rust red slides', 0x93452f, .248, .463, .187));
    grass(k, green);
    return k.build();
  },
};
