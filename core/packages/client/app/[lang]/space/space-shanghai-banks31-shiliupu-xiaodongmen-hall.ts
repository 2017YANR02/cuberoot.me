import { front, length, type Face, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { office } from './space-shanghai-banks31-shiliupu-kit';
import { balconies, cornice, gallery } from './space-shanghai-banks31-shiliupu-xiaodongmen-balconies';
import { gabledRoof } from './space-shanghai-banks31-shiliupu-xiaodongmen-cupola';
import { historic, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { lianyiPlan } from './space-shanghai-banks31-shiliupu-xiaodongmen-plan';

const anchor: Point = [-562.1, 3022.1];

function shops(k: Historic, f: Face, width: number) {
  const { trim, plinth, dark, relief, lobby } = k;
  const w = width / 7;
  for (let i = 0; i < 7; i++) {
    const g = shift(f, w * (i - 3), .024);
    const h = i === 0 || i === 3 ? 1.208 : 1.421;
    if (i === 3 || i === 0 || i === 6) {
      k.doorway(g, h * 2, 3.679, i === 3 ? 1.084 : .552);
      sheet(k.warm, g, 3.573, 3.623, -h, h, .221);
    } else {
      sheet(lobby, g, .934, 3.663, -h, h, .053, 0, 0, 3, 1);
      for (let j = 0; j <= 3; j++) {
        const x = h * (2 * j / 3 - 1);
        cap(g, dark, x, 2.371, .074, .074, 2.697, .121);
      }
      for (const y of [.937, 3.119, 3.648]) box(g, dark, 0, y, .104, 2 * h, .093, .176);
      box(g, plinth, 0, .398, .101, 2 * h + .286, 1.022, .261);
      for (const y of [.393, .804]) box(g, trim, 0, y, .133, 2 * h + .288, .093, .247);
    }
    box(g, trim, 0, 4.451, .102, w - .047, 1.419, .386);
    box(g, relief, 0, 4.473, .294, w - .136, 1.209, .084);
    box(g, plinth, 0, 3.654, .156, w, .113, .407);
    box(g, plinth, 0, 4.964, .218, w, .088, .391);
    for (const s of [-1, 1]) {
      const x = s * (w - .408) / 2;
      cap(g, relief, x, 1.863, .084, .391, 3.684, .309);
      for (let j = 1; j < 8; j++) sheet(plinth, g, j * .436, j * .436 + .018, x - .193, x + .193, .242);
    }
  }
  const door = shift(f, w * .504, 0);
  const address = k.add(k.finish('Blue green street signs', 0x175f68, .189, .553, .095));
  box(door, address, 0, 2.276, .327, .406, .271, .079);
  k.sign(door, relief, '55', 0, 2.323, .372, .263, .139);
  box(door, trim, 0, 1.664, .338, .528, .498, .089);
  sheet(k.gold, door, 1.497, 1.827, -.223, .223, .389);
  for (const y of [1.558, 1.623, 1.751]) sheet(k.sash, door, y, y + .024, -.178, .178, .396);
}

export const lianyiHall: ShanghaiSite = {
  key: lianyiPlan.key, ways: [lianyiPlan.way],
  build(lots, material, font) {
    const base = office('Zhonghua Road 55 Lianshi association', anchor, lots, material, font, 0xcecbc4, 0x525359);
    const k = historic(base, 0xb6afa4, 0xddd8ce);
    const p = lianyiPlan.ring(k.outline(lianyiPlan.way));
    const [a, , , b] = p;
    k.body(p, cornice);
    const f = front(b, a), w = length(b, a);
    shops(k, f, w);
    balconies(k, f, w);
    gabledRoof(k, f);
    for (let i = 1; i < p.length; i++) {
      const g = front(p[i - 1], p[i]);
      k.party(g, length(p[i - 1], p[i]), cornice, [1.387, 6.879, 10.614], i === 2 ? 8 : 3);
      box(g, k.trim, 0, gallery - .178, .078, length(p[i - 1], p[i]), .31, .212);
      for (const s of [-1, 1]) k.plinth.strut(g(s * 3.513, .141, .114), g(s * 3.513, 14.681, .114), .116, 6);
    }
    return k.complete();
  },
};
