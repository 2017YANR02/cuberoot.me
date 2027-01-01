import { zhangRain } from './space-shanghai-banks31-laobaidu-zhang-rain-plan';
import { localFace, panel, planPoint, type block, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const;
export function rainKit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const { heading } = zhangRain;
  const frame = localFace(0, 0, heading);
  const at = (x: number, z: number, a = 0) => localFace(...planPoint(frame, x, z), heading + a);
  const materials = {
    paint: new Members(g, finish('Cool render', 0xd2d7d7, .117, .772, .038)),
    ivory: new Members(g, finish('White enamel', 0xedece7, .18, .633, .059)),
    charcoal: new Members(g, finish('Dark steel', 0x333a40, .267, .522, .031)),
    aluminium: new Members(g, finish('Aluminium', 0x939690, .452, .413, .044)),
    pane: new Members(g, curtain(finish('Dark panes', 0x344354, .15, .286, .012), 'entrance')),
    skylight: new Members(g, finish('Glass skylights', 0x417668, .211, .277, .046)),
    lawn: new Members(g, bedding(finish('Roof sedum', 0x738235, .021, .886, .039))),
    hedge: new Members(g, bedding(finish('Privet', 0x435530, .017, .841, .018))),
    paving: new Members(g, finish('Courtyard stone', 0xaaa59d, .052, .779, .027)),
    road: new Members(g, exteriorFinish(finish('Approach', 0x55575b, .047, .784, .015), 'tarmac')),
    lamp: new Members(g, finish('Under canopy lamps', 0xffdfa7, .069, .443, 1.222)),
  };
  function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [x, y + h / 2, z], m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, at, frame, box, site, done };
}
export type RainKit = ReturnType<typeof rainKit>;
