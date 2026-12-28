import { CylinderGeometry } from 'three';
import { between, block, front, panel, planPoint, scaled, sides, wall, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The south petal of Shanghai Junkang Financial Plaza. All five polygons
// share one relation. A Lot lookup alone would give the last petal only.
// https://www.openstreetmap.org/relation/14895239
// CCTN site plan, ground, third and ninth floor drawings, elevations and photos:
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// Structure and storeys: https://m.fx361.com/news/2021/0415/20110165.html
// Alternating 2.2 / 0.8 m lites, round tubes, perforated soffits:
// https://www.forcitis.com/case/legacy-office-hotel-201-zh
const origin: Point = [-3052, 8974];
const northWest: Point = [-14.7, -14.1], northEast: Point = [5.8, -20];
const west: Point = [-20.7, 2.9], east: Point = [21.2, -7.2];
const centre: Point = [-1, -5];
const storey = 4.5, roof = 9 * storey;

function arc(a: Point, b: Point, c: Point, d: Point): Plan {
  return Array.from({ length: 8 }, (_, i) => {
    const t = i / 7;
    const p = between(a, b, t), q = between(b, c, t), r = between(c, d, t);
    return between(between(p, q, t), between(q, r, t), t);
  });
}

// Keep both bridge planes and the court wall plumb. From 4F the point
// facing Yaoyuan Road grows farther than either of the two rounded cheeks.
// Positions in the ninth-floor outline are local to the OSM south polygon.
function petal(t: number): Plan {
  const move = (low: Point, high: Point) => between(low, high, t);
  return [
    northWest, northEast,
    ...arc(between(northEast, east, .795 + .045 * t),
      move([19.1, -8.95], [22.6, -6.04]), move([19.1, -3.66], [21.94, -2.38]),
      move([15.19, -1.04], [19.6, .4])),
    move([2.86, 7.47], [4.8, 17.9]),
    ...arc(move([-11.23, 7.51], [-16.75, 10.78]),
      move([-17.02, 7.51], [-20.43, 9.56]), move([-20.75, 3.04], [-22.03, 6.67]),
      between(northWest, west, .79 + .21 * t)),
  ];
}

// The west end of the two links lands on the same stationary G03 face.
// Offset both ends 40 cm into their receiving wall. The outer face is
// concave in plan, leaving a clear path beneath the lower link at street level.
function link(): Plan {
  const a = front([-35.8, -28.2], [-41.1, -14.2]), b = front(west, northWest);
  const from = planPoint(b, 4.15, -.4), to = planPoint(a, -5.45, -.4);
  const curve = between(from, to, .5);
  curve[0] += 1.17;
  curve[1] -= 2.5;
  return [planPoint(a, 5.45, -.4), planPoint(b, -6.75, -.4),
    ...arc(from, curve, curve, to)];
}

export const bankG05: ShanghaiSite = {
  key: 'bankG05', ways: [], requires: ['relation/14895239'],
  build(lots, material) {
    const { g, finish, group } = block('Junkang Financial Plaza south petal', origin, lots, material);
    g.group.position.y = -.44;
    const glass = architecturalGlass(finish('blue curtain glass', 0x476675, .31, .21));
    const champagne = finish('champagne aluminium', 0xd6c5a9, .55, .32, .084);
    const nickel = finish('round verticals', 0xa59b8d, .58, .33, .052);
    const seal = finish('graphite frit', 0x253b49, .28, .38, .017);
    const blind = finish('unlit recesses', 0x456373, .19, .5, .036);
    const daylight = finish('workroom light', 0xabbcc0, .14, .44, .57);
    const warm = finish('warm blinds', 0xcab597, .1, .54, .64);
    const led = finish('recessed strip', 0xffdfae, .12, .38, 1.42);
    const sedum = finish('planted terraces', 0x596b39, .01, .92, .016);
    const pipes = new Members(g, nickel), gaskets = new Members(g, seal);
    const coves = new Members(g, led), shades = new Members(g, blind);
    const desks = new Members(g, daylight), curtains = new Members(g, warm);

    function glazing(plan: Plan, floor: number, podium = false) {
      const y = (floor - 1) * storey, ceiling = y + storey - .25;
      // Each room has physical depth between the glass, lowered roller
      // shades, partitions and rear wall. Keep neighbouring lites in groups.
      const back = scaled(plan, podium ? .78 : .86, centre);
      wall(g, plan, y, ceiling, glass);
      wall(g, scaled(plan, .995, centre), ceiling - .42, ceiling, seal);
      sides(plan, (a, b, edge, span) => {
        const f = front(a, b), n = Math.max(1, Math.round(span / 3));
        const pitch = span / n, next = (edge + 1) % plan.length;
        const cheek = !podium && ((edge >= 2 && edge <= 8) || (edge >= 11 && edge <= 17));
        const at = (u: number, h: number): Vec3 => {
          const [x, z] = between(back[edge], back[next], u / n);
          return [x, y + h, z];
        };
        for (let i = 0; i < n; i++) {
          const u = span / 2 - pitch * i;
          const zone = (cheek ? Math.floor(edge / 3) : edge * 7) + Math.floor(i / 3) + floor * 17;
          const tint = (zone * 7 + floor * floor) % 19;
          const doorway = floor === 1 && ((edge === 0 && Math.abs(u - pitch / 2) < 3.3)
            || (edge === 3 && Math.abs(Math.abs(u - pitch / 2) - 12) < 3.3));
          const rooms = doorway ? curtains : tint < 5 ? shades : tint < 12 ? desks : curtains;
          rooms.quad(at(i, 0), at(i, 4.32), at(i + 1, 4.32), at(i + 1, 0));
          if (rooms !== shades) {
            const start = u - pitch * .17, end = u - pitch * .68;
            const lamp = ceiling - .54 - (zone % 3) * .038;
            coves.quad(f(start, lamp, -.78), f(start, lamp + .061, -.78),
              f(end, lamp + .061, -.78), f(end, lamp, -.78));
            if (!podium && (zone + i) % 3 !== 0) {
              const h = y + .84 + (i % 4) * .095;
              shades.quad(f(u, y + .62, -.76), f(u, h, -.76),
                f(u - pitch, h, -.76), f(u - pitch, y + .62, -.76));
            }
          }
          if (!doorway && (zone + i) % 4 === 0) {
            const drop = ceiling - .6 - ((i * 5 + floor * 11 + edge) % 17) * .108;
            shades.quad(f(u, drop, -.26), f(u, ceiling, -.26),
              f(u - pitch, ceiling, -.26), f(u - pitch, drop, -.26));
          }
          if (!doorway && i % 3 === 0) {
            gaskets.quad(f(u, y, -.18), f(u, ceiling, -.18), at(i, 4.26), at(i, 0));
          }
          // Projecting tube and folded pressure cap across a wide/narrow
          // pair. The cheeks are already split into short chords.
          if (span > 2.4 || edge % 2 === 0) {
            pipes.strut(f(u, y + .03, .096), f(u, ceiling, .096), podium ? .123 : .106, 6);
          }
          if (pitch > 2.4) {
            const j = u - pitch * 2.2 / 3;
            pipes.quad(f(j + .04, y, .015), f(j + .04, ceiling, .015),
              f(j, ceiling, .084), f(j, y, .084));
            pipes.quad(f(j, y, .084), f(j, ceiling, .084),
              f(j - .04, ceiling, .015), f(j - .04, y, .015));
          }
        }
      });
    }

    // The north door opens into the court. The two separate south shop
    // entrances follow the straight commercial frontage on the ground plan.
    const base: Plan = [northWest, northEast, [17.83, -10], [23.74, 5.01],
      [-22.29, 22.73], [-25.36, 14.77]];
    const outside = scaled(base, 1.038, centre);
    g.extrude({ points: outside }, -.74, .75, nickel);
    for (const floor of [1, 2]) {
      glazing(base, floor, true);
      const y = floor * storey;
      g.extrude({ points: outside }, y - .38, .38, champagne);
      wall(g, scaled(outside, 1.001, centre), y - .32, y - .25, led);
    }
    const door = (a: Point, b: Point, u: number, width: number) => {
      const f = front(a, b);
      panel(g, f, [width + .65, .17, 1.78], [u, 3.44, .74], nickel);
      panel(g, f, [width + .47, .056, .053], [u, 3.374, 1.649], led);
      panel(g, f, [width + .4, .09, .86], [u, .05, .32], champagne);
      for (const k of [-1, 0, 1]) {
        panel(g, f, [.088, 3.3, .14], [u + k * width / 2, 1.72, .101], nickel);
      }
      for (const k of [-1, 1]) {
        panel(g, f, [.033, .96, .06], [u + k * .152, 1.18, .18], champagne);
      }
    };
    for (const u of [-12.2, 11.5]) door(base[3], base[4], u, 3.9);
    door(northWest, northEast, 0, 4.94);
    const circular = (p: Vec3, radius: number, height: number, m: typeof nickel) =>
      g.add(new CylinderGeometry(radius, radius, height, 16), m, p);
    const lobby = front(northWest, northEast);
    circular(lobby(0, 3.12, .12), 1.55, .21, champagne);
    circular(lobby(0, 1.56, .12), 1.49, 2.92, glass);
    circular(lobby(0, 1.56, .12), .082, 2.92, nickel);
    for (const x of [-.73, .73]) panel(g, lobby, [1.46, 2.88, .055], [x, 1.56, .12], glass);
    panel(g, lobby, [.055, 2.88, 2.91], [0, 1.56, .12], glass);

    const garden: Plan = [[-7.88, 8.24], [4.48, 7.73], [17.78, -.56],
      [19.89, 4.69], [-6.14, 14.72]];
    g.extrude({ points: garden }, 9, .29, sedum);
    wall(g, base, 9, 10.16, glass);
    const handrail = scaled(base, .992, centre);
    g.extrude({ points: base, holes: [handrail] }, 10.15, .09, nickel);
    const street = front(base[3], base[4]);
    for (let i = -11; i <= 11; i++) {
      pipes.strut(street(i * 2.15, 9, -.06), street(i * 2.15, 10.16, -.06), .053);
    }
    // Straight expansion joints on the stone roof terrace stop before
    // the planted area and the curved corner of the third floor.
    for (let i = 0; i < 8; i++) {
      const u = -21.35 + i * 1.82;
      panel(g, street, [.038, .017, 7.2], [u, 9.003, -3.82], nickel);
    }

    for (let floor = 3; floor <= 9; floor++) {
      const profile = petal((floor - 3) / 6), y = (floor - 1) * storey;
      const outer = scaled(profile, 1.042, centre);
      glazing(profile, floor);
      // Two rolled edges with an exposed strip of dark glass between them.
      // The broader soffit also closes the underside of the next cantilever.
      g.extrude({ points: outer }, y - .258, .34, champagne);
      g.extrude({ points: scaled(profile, 1.035, centre) }, y + .536, .117, champagne);
      wall(g, scaled(outer, 1.001, centre), y - .191, y - .142, led);
      wall(g, scaled(profile, .995, centre), y + .08, y + .536, seal);
    }

    // Each connector has its own flat courtyard wall, curved outer glazing
    // and a recessed planted roof. Leave the 1F passage completely open.
    const span = link(), mid: Point = [-27.55, -14.2];
    for (const [low, high] of [[storey, 9], [31.5, roof]]) {
      g.extrude({ points: span }, low - .54, .72, champagne);
      g.extrude({ points: span }, high - .37, .49, nickel);
      g.extrude({ points: scaled(span, .88, mid) }, high + .11, .16, sedum);
      wall(g, span, low + .18, high - .37, glass);
      g.extrude({ points: span, holes: [scaled(span, .957, mid)] }, high + .12, .41, champagne);
      sides(span, (a, b, index, w) => {
        if (index === 1 || index === span.length - 1) return;
        const f = front(a, b), count = Math.max(1, Math.round(w / 1.78));
        for (let i = 0; i < count; i++) {
          const u = w * (.5 - i / count);
          pipes.strut(f(u, low + .17, .025), f(u, high - .36, .025), .073);
        }
        for (let h = low; h < high; h += storey) {
          panel(g, f, [w, .071, .38], [0, h + 3.88, -.62], led);
          panel(g, f, [w, .057, .061], [0, h + 3.37, .009], nickel);
        }
      });
      if (low > 9) g.extrude({ points: scaled(span, .99, mid) }, 35.86, .2, seal);
    }

    const crown = petal(1);
    g.extrude({ points: scaled(crown, 1.044, centre) }, roof - .27, .36, champagne);
    g.extrude({ points: crown, holes: [scaled(crown, .96, centre)] }, roof + .09, .76, champagne);
    g.extrude({ points: crown, holes: [scaled(crown, .969, centre)] }, 43.09, .31, champagne);
    const screen = scaled(crown, .981, centre);
    sides(screen, (a, b, _, w) => {
      const count = Math.max(1, Math.round(w / 3.65));
      for (let i = 0; i < count; i++) {
        const [x, z] = between(a, b, i / count);
        pipes.strut([x, 41.34, z], [x, 43.1, z], .175);
      }
    });
    // Roof equipment follows the core in the 9F drawing. Fan counts and the
    // service yard are estimated from the aerial, clear of the open crown.
    const core = front([-11.1, -7.9], [6.6, -13]);
    panel(g, core, [17.68, 4.76, 8.16], [0, 42.97, -4.08], nickel);
    panel(g, core, [1.56, 2.47, .055], [1.28, 41.83, .031], seal);
    panel(g, core, [1.32, 2.34, .035], [1.28, 41.79, .071], blind);
    panel(g, core, [1.87, .095, .61], [1.28, 43.16, .29], champagne);
    for (const u of [-7.6, -4.8, -2, 3.8, 6.6]) {
      panel(g, core, [.071, 4.68, .118], [u, 42.95, .047], champagne);
    }
    for (const sign of [-1, 1]) {
      panel(g, core, [6.32, 2.32, .16], [sign * 4.62, 43.07, -8.16], seal);
      for (let i = 0; i < 8; i++) {
        panel(g, core, [6.47, .092, .27], [sign * 4.62, 42.1 + i * .269, -8.2], nickel);
      }
      panel(g, core, [1.62, .48, 4.63], [sign * 4.62, 41.08, -10.41], nickel);
      for (const d of [-9, -10.5, -12]) {
        panel(g, core, [1.72, .56, .09], [sign * 4.62, 41.08, d], seal);
      }
      for (let i = 0; i < 3; i++) {
        const x = sign * (3.54 + 2.41 * i);
        panel(g, core, [2.17, 1.52, 2.2], [x, 41.35, -13.51], nickel);
        circular(core(x, 42.17, -13.51), .883, .14, seal);
        circular(core(x, 42.255, -13.51), .232, .08, nickel);
        for (const d of [-.37, 0, .37]) {
          pipes.strut(core(x + d, 42.27, -14.28), core(x + d, 42.27, -12.74), .043);
        }
      }
    }
    for (const batch of [pipes, gaskets, coves, shades, desks, curtains]) batch.flush();
    const model = group();
    model.userData.reconstruction = {
      source: 'OSM relation/14895239 south polygon, CCTN floor plans and elevations, FORCITIS facade study',
      storeys: 9, floorHeight: storey, roof, screen: 43.4, plantRoom: 45.35,
      estimated: ['intermediate floor offsets', 'bridge curvature', 'roof services', 'room lighting'],
    };
    return model;
  },
};
