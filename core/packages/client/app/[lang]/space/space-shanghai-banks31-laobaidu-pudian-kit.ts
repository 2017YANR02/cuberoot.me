import type { PudianRow } from './space-shanghai-banks31-laobaidu-pudian-plan';
import { localFace, panel, planPoint, type block, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const, right = -Math.PI / 2;

export function pudianKit(site: ReturnType<typeof block>, row: Pick<PudianRow, 'heading' | 'first'>) {
  const { finish, g } = site;
  const frame = localFace(0, 0, row.heading);
  const at = (u: number, d: number, a = 0) => localFace(...planPoint(frame, u, d), row.heading + a);
  const colour = [0xc39992, 0xc7a39a, 0xcaa39b][row.first % 3];
  const materials = {
    paint: new Members(g, exteriorFinish(finish('Rose stucco', colour, .018, .866, .055), 'dash')),
    stone: new Members(g, finish('Grey stone', 0x7e7774, .041, .745, .033)),
    tile: new Members(g, exteriorFinish(finish('Maroon tiles', 0x692f31, .074, .764, .028), 'tile')),
    aluminium: new Members(g, finish('Aluminium', 0x858b8e, .276, .487, .038)),
    ivory: new Members(g, finish('Ivory trim', 0xe6ded1, .112, .665, .062)),
    charcoal: new Members(g, finish('Recesses', 0x323334, .186, .489, .019)),
    enamel: new Members(g, finish('Enamel', 0x194565, .232, .446, .05)),
    pane: new Members(g, curtain(finish('Windows', 0x46525c, .163, .306, .012), 'apartment')),
    lamp: new Members(g, finish('Landing lamps', 0xffda99, .069, .394, 1.248)),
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
export type PudianKit = ReturnType<typeof pudianKit>;

// The two casements are hinged at the jamb, projecting from the wall.
export function sash(k: PudianKit, f: Face, x: number, y: number, w: number, h: number,
  phase: number, open = false) {
  const { charcoal, pane, ivory, stone } = k;
  const a = x - w / 2, b = x + w / 2;
  sheet(charcoal, f, y - .048, y + h + .038, a - .047, b + .045, .014);
  sheet(pane, f, y, y + h, a, b, .038, phase + .032, 0, phase + 2.033, 1);
  sheet(ivory, f, y, y + h, x - .022, x + .022, .057);
  sheet(ivory, f, y - .034, y + .026, a - .062, b + .063, .068);
  const l = a - .073, r = b + .074;
  stone.quad(f(l, y - .081, .213), f(r, y - .081, .213), f(r, y, .213), f(l, y, .213));
  ivory.quad(f(l, y, .213), f(r, y, .213), f(r, y, .022), f(l, y, .022));
  sheet(stone, f, y + h + .033, y + h + .111, l, r, .101);
  if (open) {
    const swing: Face = (u, v, d = 0) => f(b + .71 * u, v, .069 - .704 * u + d);
    const edge = -.478 * w;
    sheet(pane, swing, y + .016, y + h, edge, 0, 0, phase, 0, phase + 1, 1);
    for (const u of [0, edge]) sheet(charcoal, swing, y, y + h, u - .032, u + .031, .041);
    for (const v of [y, y + h]) sheet(charcoal, swing, v - .025, v + .023, edge, 0, .039);
  }
}

export function drain(k: PudianKit, f: Face, x: number, h: number) {
  const { ivory, aluminium } = k;
  ivory.strut(f(x, .296, .136), f(x, h, .136), .119, 6);
  ivory.strut(f(x, .297, .136), f(x, .14, .273), .127, 6);
  for (const y of [.879, 4.376, h - 1.382]) aluminium.strut(f(x, y, .01), f(x, y, .224), .07);
}
