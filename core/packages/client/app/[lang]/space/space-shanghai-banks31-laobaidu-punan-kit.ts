import { punan } from './space-shanghai-banks31-laobaidu-punan-plan';
import { localFace, panel, planPoint, type block, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const, east = -Math.PI / 2;
export const frame = localFace(0, 0, punan.heading);
export const at = (u: number, d: number, a = 0) => localFace(...planPoint(frame, u, d), punan.heading + a);
export const edge = ([x, z]: Point, [u, v]: Point) => at((x + u) / 2, (z + v) / 2, Math.atan2(v - z, u - x));
export const clear = 6.304;

export function fuelKit(site: ReturnType<typeof block>) {
  const { finish, g } = site;
  const coat = (...args: Parameters<typeof finish>) => new Members(g, finish(...args));
  const materials = {
    aluminium: coat('Ground concrete', 0x938f88, .067, .757, .043),
    ivory: coat('Ivory columns', 0xebe8de, .179, .512, .054),
    enamel: coat('Blue roof', 0x3464a0, .231, .467, .071),
    red: coat('Red fascia', 0xbb2424, .214, .481, .246),
    yellow: coat('Amber trim', 0xffbb28, .155, .492, .298),
    charcoal: coat('Hoses', 0x292825, .16, .583, .023),
    lamps: coat('Soffit lighting', 0xffe3ac, .13, .384, 1.634),
    sign: coat('Canopy lettering', 0xfff6e2, .216, .383, 1.048),
    pane: new Members(g, curtain(finish('Storefront', 0x42655f, .219, .258, .02), 'entrance')),
  };
  function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [x, y + h / 2, d], m.material);
  }
  function slab(m: Members, plan: Plan, bottom: number, top: number) {
    g.extrude({ points: plan.map(([x, z]) => planPoint(frame, x, z)) }, bottom, top - bottom, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, at, box, frame, slab, site, done };
}
export type FuelKit = ReturnType<typeof fuelKit>;
