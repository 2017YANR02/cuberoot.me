import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { bureau } from './space-shanghai-banks31-laobaidu-bureau-plan';
import { localFace, panel, planPoint, type Face, type block } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const right = -Math.PI / 2;
export const both = [-1, 1] as const;

export function bureauKit(site: ReturnType<typeof block>, font: Font, heading = bureau.heading) {
  const { finish, g } = site;
  const frame = localFace(0, 0, heading);
  const at = (x: number, z: number, angle = 0) => localFace(...planPoint(frame, x, z), heading + angle);
  const materials = {
    paint: new Members(g, exteriorFinish(finish('Porcelain tile', 0xc5b9ad, .121, .727, .057), 'brick')),
    ivory: new Members(g, finish('Ivory trim', 0xe3dcd1, .162, .698, .071)),
    charcoal: new Members(g, finish('Granite', 0x343238, .253, .453, .016)),
    aluminium: new Members(g, finish('Anodized aluminium', 0x80827d, .345, .462, .041)),
    pane: new Members(g, curtain(finish('Sage glazing', 0x546364, .155, .273, .012), 'entrance')),
    lamp: new Members(g, finish('Portico lighting', 0xffd496, .032, .499, 1.463)),
    enamel: new Members(g, finish('Crimson enamel', 0x972d37, .182, .468, .306)),
  };
  function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [x, y + h / 2, d], m.material);
  }
  function label(m: Members, f: Face, text: string, x: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [x, y, d], w, h, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, at, site, box, label, done };
}
export type BureauKit = ReturnType<typeof bureauKit>;

export function portal(k: BureauKit, f: Face, width: number) {
  const { box, charcoal, ivory, aluminium, lamp, pane } = k;
  box(charcoal, f, 0, .018, -.035, width, 3.284, .145);
  const pitch = width / 4;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * pitch;
    for (const [a, b] of [[.131, 2.463], [2.568, 3.131]])
      sheet(pane, f, a, b, x - pitch * .459, x + pitch * .459, .061, i, 0, i + 1, 1);
    box(aluminium, f, x, 1.123, .117, pitch - .074, .048, .047);
  }
  for (const s of both) {
    const x = s * (width + .206) / 2;
    box(ivory, f, x, -.305, .066, .239, 3.58, .307);
    box(aluminium, f, s * .127, .727, .231, .061, 1.128, .058);
    for (const y of [.799, 1.757]) box(aluminium, f, s * .127, y, .137, .067, .071, .189);
    box(lamp, f, s * width * .266, 3.206, .218, .461, .127, .264);
  }
  box(ivory, f, 0, 3.313, .254, width + .622, .23, .813);
  box(charcoal, f, 0, -.377, .173, width + .549, .496, .481);
}
