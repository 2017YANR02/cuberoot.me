import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { jingcheng } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { localFace, panel, planPoint, type block, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const, right = -Math.PI / 2;
export const frame = localFace(0, 0, jingcheng.heading);
export const at = (u: number, v: number, a = 0) => localFace(...planPoint(frame, u, v), jingcheng.heading + a);

export function jcKit(site: ReturnType<typeof block>, font: Font) {
  const { finish, g } = site;
  const materials = {
    paint: new Members(g, exteriorFinish(finish('Apricot tile', 0xc5a691, .068, .717, .054), 'brick')),
    trim: new Members(g, finish('Salmon bands', 0xaa826c, .079, .669, .049)),
    ivory: new Members(g, finish('Buff caps', 0xe5d5bb, .097, .634, .058)),
    charcoal: new Members(g, finish('Graphite rails', 0x302c2b, .161, .623, .029)),
    aluminium: new Members(g, finish('Brushed steel', 0x878787, .243, .479, .044)),
    stone: new Members(g, finish('Grey plinth', 0x776f69, .123, .74, .033)),
    pane: new Members(g, curtain(finish('Apartment glass', 0x354048, .129, .283, .009), 'apartment')),
    rooms: new Members(g, curtain(finish('Hotel rooms', 0x526370, .237, .232, .008), 'room')),
    clear: new Members(g, architecturalGlass(finish('Door glass', 0x5f7b7d, .158, .193, .008))),
    lamp: new Members(g, finish('Warm lobby light', 0xffd48e, .093, .417, 1.366)),
    sign: new Members(g, finish('White lettering', 0xf0f5ff, .106, .376, 1.394)),
    blade: new Members(g, finish('Corner lettering', 0xe3efff, .097, .387, 1.587)),
    brass: new Members(g, finish('Brass letters', 0xd2a35c, .417, .472, .416)),
    enamel: new Members(g, finish('Cobalt canopy', 0x254e79, .236, .442, .053)),
    leaves: new Members(g, bedding(finish('Privet', 0x435a37, .017, .893, .018))),
  };
  function box(m: Members, f: Face, u: number, y: number, v: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [u, y + h / 2, v], m.material);
  }
  function slab(m: Members, plan: Plan, bottom: number, top: number) {
    g.extrude({ points: plan.map(([u, v]) => planPoint(frame, u, v)) }, bottom, top - bottom, m.material);
  }
  function label(m: Members, f: Face, text: string, u: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [u, y, d], w, h, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, at, box, slab, label, done, site };
}
export type JcKit = ReturnType<typeof jcKit>;

// Repeated windows share an uninterrupted glass strip per bay to keep
// their silhouette when only the large panels remain.
export function windowStrip(k: JcKit, f: Face, x: number, y: number, width: number,
  h: number, n: number, phase: number, d = .044) {
  const l = x - width / 2, r = x + width / 2;
  sheet(k.pane, f, y, y + h, l, r, d, phase, 0, phase + n, 1);
  for (let j = 1; j < n; j++) {
    const x = l + j * width / n;
    sheet(k.charcoal, f, y, y + h, x - .035, x + .035, d + .042);
  }
  if (n > 1) sheet(k.charcoal, f, y + h - .49, y + h - .429, l, r, d + .058);
}

// Compact outdoor unit for repetitive upper storeys.
export function bracket(k: JcKit, f: Face, u: number, y: number, base: number, i: number) {
  const m = i % 4 ? k.ivory : k.aluminium;
  const x = u - .428, r = u + .428, z = base + .461, t = y + .624;
  m.quad(f(x, y, z), f(r, y, z), f(r, t, z), f(x, t, z));
  m.quad(f(x, t, z), f(r, t, z), f(r, t, base), f(x, t, base));
  m.quad(f(x, y, base), f(r, y, base), f(r, y, z), f(x, y, z));
  m.quad(f(r, y, z), f(r, y, base), f(r, t, base), f(r, t, z));
  m.quad(f(x, y, base), f(x, y, z), f(x, t, z), f(x, t, base));
  sheet(k.stone, f, y + .081, t - .079, x + .067, r - .211, z + .017);
  sheet(m, f, y + .278, y + .316, x + .057, r - .12, z + .03);
}

export function rail(k: JcKit, f: Face, x: number, y: number, d: number, w: number, n: number,
  sharedLeft = false) {
  for (const h of [.057, .729]) sheet(k.charcoal, f, y + h, y + h + .067, x - w / 2, x + w / 2, d);
  for (let j = sharedLeft ? 1 : 0; j <= n; j++) {
    const u = x + w * (j / n - .5);
    sheet(k.charcoal, f, y, y + .747, u - .025, u + .025, d + .019);
  }
}
