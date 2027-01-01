import { front, sides, type Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { grade, office, type Office } from './space-shanghai-banks31-shiliupu-kit';
import { gardenFront, longWingRoof, longWingShell } from './space-shanghai-banks31-shiliupu-south-wing';

const longWing = 505655123;
const corner = 505655124;

// Both buildings keep the flat roof and plan of their individual shells.
// A continuous sill course ties the pairs of small windows together. The
// surveyed residential footprints do not assign a use to the yard.
function windows(k: Office, f: Face, span: number, n: number, levels: number, entry: boolean) {
  const { glass, pier, frame, dark } = k;
  const pitch = (span - .74) / n;
  const half = Math.min(pitch * .327, 1.164);
  const portal = Math.floor(n / 2);
  for (let i = 0; i < levels; i++) {
    const y = i * 3.2 + 1.151;
    if (!entry || i > 0) box(f, pier, 0, y - .077, .054, span, .147, .213);
    for (let j = 0; j < n; j++) {
      if (i === 0 && entry && j === portal) continue;
      const u = (j + .5 - n / 2) * pitch;
      const l = u - half, r = u + half;
      sheet(glass, f, y, y + 1.752, l, r, .033, 0, 0, 2, 1);
      sheet(frame, f, y, y + 1.765, u - .036, u + .036, .056);
      sheet(frame, f, y + 1.24, y + 1.307, l, r, .067);
      if (i === 0 && entry) box(f, pier, u, y - .09, .062, half * 2 + .178, .165, .21);
    }
  }
  if (entry) {
    const u = (portal + .5 - n / 2) * pitch;
    sheet(k.lobby, f, grade, 3.039, u - 1.152, u + 1.152, .058, 0, 0, 4, 1);
    box(f, frame, u, 2.573, .107, 2.36, .089, .113);
    box(f, dark, u, .369, .11, 2.301, .167, .106);
    for (const s of [-1, 1]) sheet(frame, f, 1.284, 1.371,
      u + s * .586 - .523, u + s * .586 + .523, .088);
    for (const dx of [-1.18, 0, 1.18]) cap(f, frame, u + dx, 1.66, .102, dx === 0 ? .078 : .154, 2.94, .216);
    box(f, pier, u, 3.2, 1.129, 3.849, .28, 2.34);
    box(f, k.warm, u, 3.08, 1.87, 2.556, .07, .071);
    k.pavingBlock(f, k.roof, u, .294, 1.045, 3.213, 2.168);
    for (const dx of [-1.54, 1.54]) box(f, pier, u + dx, 1.641, 2.013, .24, 3.046, .24);
  }
}

export const waimaCourt: ShanghaiSite = {
  key: 'shiliupuWaimaCourt', ways: [longWing, corner],
  build(lots, material, font) {
    const k = office('Waima Road south yard', [133.5, 3381.85], lots, material, font, 0xcfd0c8, 0x4c5b62);
    const { pier, plant, roof, dark, frame } = k;
    const ochre = k.add(k.finish('Ochre parapets', 0xb98e70, .058, .74, .076));
    for (const way of [longWing, corner]) {
      const plan = k.outline(way);
      const long = way === longWing;
      const n = long ? 6 : 4, y = n * 3.2;
      k.foundation(plan, .536, roof);
      if (long) longWingShell(k, plan);
      else {
        k.slab(plan, .512, y - .865, pier);
        k.slab(plan, y - .37, .116, ochre);
      }
      sides(plan, (a, b, i, span) => {
        const f = front(a, b);
        const entry = long ? i === 3 : i === 0;
        if (long && i === 1) {
          gardenFront(k, f, span);
          return;
        }
        const cols = span > 28 ? 13 : i % 2 ? 4 : 3;
        if (!long || i !== 2) windows(k, f, span, cols, n, entry);
        box(f, long ? pier : ochre, 0, y - .136, -.079, span + .075, .631, .274);
        box(f, frame, 0, y + .179, -.097, span + .114, .087, .361);
        if (span > 28) for (const s of [-1, 1]) {
          const u = (span / 2 - 1.05) * s;
          plant.strut(f(u, .24, .217), f(u, y - .011, .217), .126, 6);
        }
      });
      if (long) longWingRoof(k, plan);
      else {
        const f = front(plan[0], plan[3]);
        for (let i = -1; i <= 1; i++) {
          box(f, plant, -2.121, y + .327, -7.43 + i * 1.66, 5.76, 1.287, 1.32);
          box(f, dark, -2.121, y + 1.001, -7.43 + i * 1.66, 5.154, .119, .959);
        }
      }
    }
    return k.complete();
  },
};
