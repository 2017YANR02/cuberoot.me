import { yanlord } from './space-shanghai-banks31-laobaidu-yanlord-plan';
import { localFace, panel, planPoint, type block, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const, east = -Math.PI / 2;
const { heading } = yanlord, c = Math.cos(heading), s = Math.sin(heading);
export const frame = localFace(0, 0, heading);
export const at = (x: number, z: number, a = 0) => localFace(...planPoint(frame, x, z), heading + a);
export const edge = ([a, b]: Point, [u, v]: Point) => at((a + u) / 2, (b + v) / 2, Math.atan2(v - b, u - a));
export const local = ([x, z]: Point): Point => [x * c + z * s, z * c - x * s];
export const deck = 13.314, ground = .187;
export type Tower = {
  name: 'NW' | 'NE' | 'SW' | 'SE';
  levels: number;
  pitch: number;
  first: number;
  pink: number;
  axis: Point;
  yaw: number;
  bays: number[];
  vents: number[];
  balcony: number[];
  hall: number;
  side: number;
};

export function yanlordKit(site: ReturnType<typeof block>) {
  const { finish, g } = site;
  const coat = (...args: Parameters<typeof finish>) => new Members(g, finish(...args));
  const materials = {
    paint: new Members(g, exteriorFinish(finish('White tiled wall', 0xd8d3cd, .118, .621, .041), 'brick')),
    pink: new Members(g, exteriorFinish(finish('Rose tiled wall', 0xae777f, .103, .657, .045), 'brick')),
    red: coat('Dark blush stone', 0x78494a, .146, .582, .045),
    ivory: coat('Porcelain frame', 0xeae4dc, .174, .53, .049),
    aluminium: coat('Aluminium rails', 0x919492, .29, .476, .043),
    charcoal: coat('Bronze reveals', 0x322e2b, .208, .535, .027),
    stone: coat('Paving granite', 0x99918b, .083, .718, .035),
    enamel: coat('Grey shutters', 0x334754, .298, .417, .042),
    pane: new Members(g, curtain(finish('Living rooms', 0x41515d, .199, .224, .011), 'apartment')),
    glass: new Members(g, curtain(finish('Deep green curtain', 0x486669, .223, .251, .016), 'entrance')),
    brass: coat('Brass trim', 0xcaa460, .471, .438, .463),
    light: coat('Ceiling lights', 0xffdb9c, .187, .438, 1.342),
    hedge: new Members(g, bedding(finish('Low planting', 0x485e36, .037, .867, .018))),
  };
  function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [x, y + h / 2, z], m.material);
  }
  function slab(m: Members, plan: Plan, a: number, b: number) {
    g.extrude({ points: plan.map(([x, z]) => planPoint(frame, x, z)) }, a, b - a, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, at, box, slab, site, done };
}
export type YanlordKit = ReturnType<typeof yanlordKit>;
