import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { baifuda } from './space-shanghai-banks31-laobaidu-baifuda-plan';
import { localFace, panel, planPoint, type block, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const;
export const frame = localFace(0, 0, baifuda.heading);
export function at(u: number, d: number, a = 0) {
  return localFace(...planPoint(frame, u, d), baifuda.heading + a);
}

export function palette(site: ReturnType<typeof block>, font: Font, tower = true) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    paint: add(tower ? exteriorFinish(finish('Pink ceramic facing', 0xc09a96, .083, .649, .041), 'brick')
      : exteriorFinish(finish('White stone', 0xe1ded5, .056, .658, .057), 'cladding')),
    ivory: add(finish('Ivory trim', 0xe4ded1, .154, .526, .067)),
    stone: add(exteriorFinish(finish('Sandstone', 0xbdab91, .092, .714, .059), 'cladding')),
    aluminium: add(finish('Grey metal', 0x827d76, .241, .578, .028)),
    charcoal: add(finish('Graphite', 0x2e3032, .204, .469, .021)),
    dark: add(finish('Blue frames', 0x223745, .219, .421, .019)),
    red: add(finish('Terracotta', tower ? 0x9e342c : 0x923627, .124, .633, .052)),
    gold: add(finish('Gold enamel', 0xd59c43, .273, .439, .429)),
    lamp: add(finish('Porch lights', tower ? 0xeac078 : 0xffdfaf, .056, .519, tower ? .783 : 1.347)),
    pane: add(curtain(finish('Windows', tower ? 0x46565f : 0x608194, .161, .266, .009),
      tower ? 'apartment' : 'entrance')),
  };
  function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [x, y + h / 2, d], m.material);
  }
  function label(m: Members, f: Face, text: string, u: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [u, y, d], w, h, m.material);
  }
  function strip(m: Members, f: Face, l: number, r: number, a: number, b: number, y: number) {
    m.quad(f(l, y, b), f(r, y, b), f(r, y, a), f(l, y, a));
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, label, strip, done, site };
}
export type Kit = ReturnType<typeof palette>;
