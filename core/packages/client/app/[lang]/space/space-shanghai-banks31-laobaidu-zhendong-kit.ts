import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { zhendong } from './space-shanghai-banks31-laobaidu-zhendong-plan';
import { localFace, panel, planPoint, type block, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';

export { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';

export const both = [-1, 1] as const;
export const frame = localFace(0, 0, zhendong.heading);
export function at(u: number, d: number, a = 0) {
  return localFace(...planPoint(frame, u, d), zhendong.heading + a);
}

export function palette(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    paint: add(finish('Grey render', 0xa9adb2, .048, .727, .039)),
    peach: add(finish('Apricot balconies', 0xd9b6a0, .075, .688, .056)),
    ivory: add(finish('Ivory frames', 0xe4dfce, .161, .549, .055)),
    aluminium: add(finish('Aluminium', 0x868384, .324, .487, .048)),
    charcoal: add(finish('Steel and shadow', 0x2d3031, .143, .619, .016)),
    tile: add(exteriorFinish(finish('Lobby tile', 0xb49e86, .064, .603, .064), 'brick')),
    jade: add(finish('Green steel', 0x1c495e, .214, .429, .019)),
    red: add(finish('Oxblood enamel', 0x772f2e, .211, .523, .028)),
    amber: add(finish('Amber light', 0xffcb6f, .127, .438, .863)),
    pane: add(curtain(finish('Windows', 0x37464b, .167, .285, .008), 'apartment')),
  };
  function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [x, y + h / 2, d], m.material);
  }
  function label(m: Members, f: Face, text: string, u: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [u, y, d], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, label, done, site };
}
export type Kit = ReturnType<typeof palette>;
