import { localFace, panel, planPoint, type block, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const, right = -Math.PI / 2;

export function laneKit(site: ReturnType<typeof block>, heading: number, kind: 'school' | 'house' | 'club') {
  const { finish, g } = site;
  const frame = localFace(0, 0, heading);
  const at = (x: number, d: number, a = 0) => localFace(...planPoint(frame, x, d), heading + a);
  const school = kind === 'school', house = kind === 'house';
  const coat = (...args: Parameters<typeof finish>) => new Members(g, finish(...args));
  const materials = {
    paint: new Members(g, exteriorFinish(finish('Butter yellow render', house ? 0xdba047 : 0xe4c674,
      .048, .817, .056), 'dash')),
    trim: coat(school ? 'Lavender bands' : 'Pebble grey', school ? 0xa090a6 : 0x97979a, .094, .752, .039),
    stone: coat('Grey stone', 0x757271, .056, .762, .038),
    aluminium: coat('Window metal', 0x939594, .271, .489, .049),
    ivory: coat('Warm white', 0xe4dfd0, .113, .623, .059),
    charcoal: coat('Graphite', 0x373536, .175, .576, .023),
    terracotta: new Members(g, exteriorFinish(finish('Red facing tiles', house ? 0xba642e : 0xb45e45,
      .077, .608, .031), 'brick')),
    enamel: coat('Enamel', school ? 0x13755b : house ? 0x275265 : 0x296e63, .208, .469, .052),
    pane: new Members(g, curtain(finish('Windows', 0x4b5864, .186, .213, .012), house ? 'apartment' : 'entrance')),
    turf: new Members(g, bedding(finish('Grass terrace', 0x536a39, .021, .913, .021))),
    bulb: coat('Porch lighting', 0xffdf9e, .116, .47, 1.187),
  };
  function box(m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function slab(m: Members, plan: Plan, a: number, b: number) {
    g.extrude({ points: plan.map(([u, v]) => planPoint(frame, u, v)) }, a, b - a, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, at, box, slab, site, done };
}
export type LaneKit = ReturnType<typeof laneKit>;

// Recessed arch framing and translucent upper panels appear both over
// the entrance and above the small stair on the planted roof.
export function arcade(k: LaneKit, f: Face, y: number, width: number, rise: number,
  start: number, end: number, n: number, pane = k.ivory) {
  const at = (j: number, z: number, dy: number) => {
    const x = 2 * j / n - 1;
    return f(x * width / 2, y + rise * (1 - x * x) + dy, z);
  };
  for (let j = 1; j <= n; j++) {
    pane.quad(at(j - 1, start, 0), at(j - 1, end, 0), at(j, end, 0), at(j, start, 0));
    pane.quad(at(j, start, -.056), at(j, end, -.056), at(j - 1, end, -.056), at(j - 1, start, -.056));
    for (const z of [start, end]) k.aluminium.strut(at(j - 1, z, -.019), at(j, z, -.019), .082);
    k.aluminium.strut(at(j, start, -.067), at(j, end, -.067), .079);
  }
  k.aluminium.strut(at(0, start, -.067), at(0, end, -.067), .079);
}
