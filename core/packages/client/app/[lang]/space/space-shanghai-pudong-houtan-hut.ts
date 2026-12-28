import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, localFace, panel, planPoint, ribbon, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { shrub, slattedSeat } from './space-shanghai-furnishing';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua greenway, south of Wangjiang Station 15. The only roof here
// belongs to bankAC08. The apron opens off its short south side and
// turns east through the planting towards the running lane in bankAH09.
// https://www.openstreetmap.org/way/865188861
// https://www.openstreetmap.org/node/8321211831
// Esri World Imagery, 121.464224 E 31.174861 N, 186 m field. The turn,
// paving, seat, drainage and eaves detailing are estimates under tree cover.
const restroomWay = 865188861;
const anchor: Point = [-3318.9, 8743.45];

export const pudongHoutanHut: ShanghaiSite = {
  key: 'pudongHoutanHut',
  ways: [],
  requires: [restroomWay],
  build(lots, material, font) {
    const site = block('Yaohua greenway entrance', anchor, lots, material);
    const { g, outline, finish, group } = site;
    const plan = outline(restroomWay);
    if (plan.length !== 4 || Math.abs(length(plan[2], plan[3]) - 14.07) > .09 ||
        Math.abs(length(plan[3], plan[0]) - 18.28) > .09 || plan[3][0] > 0 || plan[3][1] < 0)
      throw new Error('Recheck the south edge of the Yaohua greenway restrooms');

    // Follow the exact slab edge for the paving. The existing posts inside
    // that edge follow the north roof axis, slightly skewed by OSM rounding.
    const entry = front(plan[2], plan[3]);
    const axis = Math.atan2(plan[1][1] - plan[0][1], plan[1][0] - plan[0][0]);
    const roof = localFace(0, 0, axis);
    // Keep the host's grained screens and low night wash. The only lamp
    // here is the shielded one under the seat, below the porch diffusers.
    const surface = civicFinishes((role, color, metal, rough, light) => {
      if (role === 'warm-ash') return heritageFinish(finish(role, color, metal, rough, .067), 'wood');
      return finish(role, color, metal, rough, role === 'warm-linear' ? .46 : light);
    });
    const works = { ...site, surface, font };
    const stone = surface('warm-grey-paving'), steel = surface('charcoal');
    const timber = surface('warm-ash'), trim = surface('satin-steel');
    const floor = -.085;
    const paving = (points: Point[]) => points.map(([u, d]) => planPoint(entry, u, d));
    const inside = paving([[6.87, 2.21], [4.05, 2.57], [2.36, 3.69],
      [1.89, 5.22], [2.51, 6.7], [4.05, 7.55], [7.4, 7.55]]);
    const corner = paving([[-5.81, 8.2], [-6.87, 6.72], [-6.87, 0]]);
    const court = [planPoint(entry, 6.87), ...inside,
      ...paving([[7.4, 10.37], [2.84, 10.37], [-2.85, 9]]), ...corner];
    g.extrude({ points: court }, -.414, floor + .414, stone);

    // A continuous rise from the portico to the west kerb of OSM track
    // 730658599. End at the kerb, leaving its pale border and red lane clear.
    const west = [entry(7.4, floor, 7.55), entry(7.4, floor, 10.37)];
    const east = [entry(14.107, .036, 7.55), entry(14.137, .036, 10.37)];
    const near = [west[0], east[0]], far = [west[1], east[1]];
    ribbon(g, near, far, stone, (u, v) => [u, v * 2.82]);
    ribbon(g, [entry(7.4, -.41, 7.55), entry(14.107, -.41, 7.55)], near, stone);
    ribbon(g, far, [entry(7.4, -.41, 10.37), entry(14.137, -.41, 10.37)], stone);

    // Retain the deep overhang and AC08's original canopy lights. The
    // rainwater shoes flank the existing steel posts, outside both doors.
    const pipes = new Members(g, steel);
    // Stop the lip above the light sightline from the bankAC08 camera.
    panel(g, roof, [13.45, .06, .135], [0, 3.388, 8.804], timber);
    panel(g, roof, [13.49, .052, .09], [0, 3.509, 8.999], trim);
    for (const sign of [-1, 1]) {
      const x = sign * 5.722;
      panel(g, roof, [.147, .129, 17.51], [sign * 6.612, 3.351, -.03], timber);
      panel(g, roof, [.085, .056, 17.93], [sign * 6.89, 3.508, 0], trim);
      panel(g, roof, [.251, .224, .322], [x, 3.306, 8.35], steel);
      pipes.strut(roof(x, .125, 8.35), roof(x, 3.24, 8.35), .126, 8);
      for (const y of [.43, 1.84, 3.02])
        panel(g, roof, [.244, .046, .167], [x - sign * .046, y, 8.35], trim);
      panel(g, roof, [.207, .262, .229], [x, .037, 8.35], steel);
      // Leave AC08's 2.59 m light housings centred at +/-2.91 m clear.
      for (const u of [.47, 1.17, 4.43, 5.11, 6.13])
        panel(g, roof, [.088, .118, .868], [sign * u, 3.362, 8.319], timber);
    }
    pipes.flush();

    // Set the seat along the shaded west edge, clear of the door axes.
    const seat = front(planPoint(entry, -6.3, 2.14), planPoint(entry, -6.3, 5.43));
    slattedSeat(works, seat, 3.13, floor, 0);
    const bed = surface('park-grass');
    // Meet AH09's slanted lawn edge without covering the neighbouring
    // woodland. The east planting pocket follows the inside of the turn.
    g.extrude({ points: [...corner, ...paving([[-7.038, 0], [-7.054, -18.2],
      [-9.683, -18.2], [-10.649, 6.917], [-5.81, 8.467]])] }, -.415, .362, bed);
    g.extrude({ points: [...inside, planPoint(entry, 8.84, 5.31)] }, -.415, .363, bed);
    for (const [u, d, r] of [[-8.12, -9.46, 1.11], [-8.23, -.72, 1.27],
      [3.92, 4.93, 1.49], [5.53, 5.28, 1.09]])
      shrub(works, planPoint(entry, u, d), r * .21, r, r > 1.1 ? 'low-shrub' : 'boxwood');

    // Folded leaves break up the clipped silhouettes at walking height.
    const leaves = new Members(g, surface('boxwood'));
    const tips = new Members(g, surface('golden-boxwood'));
    for (const [u, d, h] of [[-8.23, -6.19, .72], [-7.72, -5.43, .56], [-7.67, 1.24, .77],
      [-7.43, 1.95, .64], [-7.85, 2.54, .45], [-7.49, 4.91, .59], [-8.16, 5.38, .82],
      [2.71, 5.91, .68], [6.68, 4.36, .81]]) {
      for (let i = 0; i < 7; i++) {
        const a = d + i * 2.4, c = Math.cos(a), s = Math.sin(a);
        const r = h * (.81 - .084 * i);
        const tip = entry(u + c * r, h * (.51 + .078 * i), d + s * r);
        const fold = entry(u + c * r * .46, h * .48, d + s * r * .46);
        const blade = i % 3 ? leaves : tips;
        blade.triangle(entry(u - .087 * s, -.08, d + .087 * c), tip, fold);
        blade.triangle(fold, tip, entry(u + .087 * s, -.08, d - .087 * c));
      }
    }
    leaves.flush();
    tips.flush();
    return group();
  },
};
