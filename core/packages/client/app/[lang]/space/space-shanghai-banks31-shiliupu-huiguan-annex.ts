import { front, sides, type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { grade, office, type Office } from './space-shanghai-banks31-shiliupu-kit';

const joint = 5.63, parapet = joint + 4.982;

function gallery(k: Office, bronze: Members, f: Face, w: number, entrance: boolean) {
  const { pier, glass, lobby, frame, dark, warm } = k;
  const n = 6, pitch = (w - .694) / n;
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * pitch;
    box(f, bronze, u, parapet / 2, .114, .564, parapet, .532);
    cap(f, frame, u, parapet / 2, .414, .247, parapet - .041, .138);
    if (i === n) continue;
    const l = u + .253, r = u + pitch - .253;
    sheet(glass, f, joint, parapet - .537, l, r, .047, 0, 0, 4, 1);
    const opening = entrance && (i === 2 || i === 3);
    if (!opening) {
      sheet(lobby, f, .585, joint - .456, l, r, .042, 0, 0, 4, 1);
      box(f, pier, u + pitch / 2, .427, .119, pitch - .533, .632, .386);
    } else sheet(lobby, f, 3.672, joint - .456, l, r, .046, 0, 0, 4, 1);
    for (const y of [4.233, 9.024]) box(f, dark, u + pitch / 2, y, .116, pitch - .44, .091, .177);
    for (let j = 1; j < 4; j++) {
      const x = u + j * pitch / 4;
      const base = opening ? 3.637 : .617;
      cap(f, dark, x, (parapet + base) / 2, .092, .103, parapet - base, .176);
    }
    box(f, bronze, u + pitch / 2, joint - .226, .164, pitch - .27, .54, .478);
    box(f, warm, u + pitch / 2, joint - .404, .417, pitch - .889, .067, .073);
  }
  if (entrance) {
    for (const s of [-1, 1]) k.entrance(f, pitch * .5 * s, .027, pitch - .639);
    k.canopy(f, 0, .117, 2 * pitch + 1.317, 4.165, 3.724, 7);
  }
  box(f, bronze, 0, parapet - .252, .219, w + .676, .603, .621);
  box(f, frame, 0, parapet - .085, .562, w + .731, .13, .149);
  box(f, warm, 0, parapet - .558, .368, w + .499, .064, .093);
}

// Short straight banks of rooftop cooling cells follow the southern
// parapet. The circular fan openings sit above the rectangular louvres.
function fan(k: Office, f: Face) {
  const { dark, frame, plant } = k;
  const y = parapet + 3.669;
  const p = (i: number, r: number, h: number) =>
    f(r * Math.cos(i * Math.PI / 7), h, r * Math.sin(i * Math.PI / 7));
  for (let i = 0; i < 14; i++) {
    const a = p(i, 1.479, y), b = p(i + 1, 1.479, y);
    const c = p(i, 1.331, y), d = p(i + 1, 1.331, y);
    frame.quad(a, b, p(i + 1, 1.591, y - .436), p(i, 1.591, y - .436));
    frame.quad(a, c, d, b);
    dark.quad(c, p(i, 1.331, y - .263), p(i + 1, 1.331, y - .263), d);
    dark.triangle(f(0, y - .234), p(i + 1, 1.339, y - .234), p(i, 1.339, y - .234));
    if (i % 2 === 0) {
      plant.quad(p(i, .193, y - .141), p(i + .53, .211, y - .117),
        p(i + 1.185, 1.271, y - .104), p(i + .442, 1.246, y - .181));
      frame.strut(p(i, .165, y + .036), p(i, 1.412, y + .027), .056);
    }
  }
  frame.strut(f(0, y - .232), f(0, y + .064), .456, 8);
}

function coolingBank(k: Office, f: Face) {
  const { roof, frame, dark, plant } = k;
  const y = parapet;
  for (let j = 0; j < 6; j++) {
    const u = (j - 2.5) * 4.254, line = shift(f, u, 10.513);
    box(line, roof, 0, y + .346, 0, 4.197, .483, 7.979);
    box(line, plant, 0, y + 1.857, 0, 3.964, 2.679, 7.573);
    box(line, frame, 0, y + 3.172, 0, 4.083, .217, 7.751);
    for (const s of [-1, 1]) {
      fan(k, shift(line, 0, s * 1.851));
      box(line, frame, s * 1.82, y + 1.849, 3.799, .099, 2.759, .182);
      box(line, dark, 0, y + 1.835, s * 3.814, 3.487, 2.187, .085);
      for (let t = 0; t < 6; t++)
        box(line, plant, 0, y + .907 + t * .366, s * 3.863, 3.557, .218, .156);
      const x = u + s * .762;
      frame.chain([f(x, y + 1.67, 6.78), f(x, y + 1.67, 5.814 + .286 * s),
        f(x, y + 1.007, 5.569 + .369 * s)], .167, 6);
    }
  }
  for (const s of [-1, 1]) frame.strut(f(-12.65, y + 1.007, 5.569 + .369 * s),
    f(12.65, y + 1.007, 5.569 + .369 * s), .251, 7);
  box(f, roof, -6.829, y + .351, -10.374, 16.234, .561, 7.835);
  for (let j = 0; j < 8; j++) for (const d of [-1.836, 1.836]) {
    const u = -13.778 + j * 1.978;
    box(f, frame, u, y + .707, -10.374 + d, 1.951, .22, 3.616);
    box(f, dark, u, y + .815, -10.374 + d, 1.818, .079, 3.464);
  }
  k.cooling(f, 8.314, -10.566, y + .191, 3, 3.243);
  k.cooling(f, 7.691, -1.146, y + .191, 3, 3.931);
  box(f, roof, -7.196, y + 1.562, -.785, 11.876, 2.858, 7.949);
  box(f, plant, -7.196, y + 3.016, -.785, 12.144, .307, 8.188);
}

export const bundAnnex: ShanghaiSite = {
  key: 'shiliupuBundAnnex', ways: [1455832162],
  build(lots, material, font) {
    const k = office('Golden Bund dining wing', [-335.45, 3102.75], lots, material, font, 0xb8b6ae, 0x325778);
    const bronze = k.add(exteriorFinish(k.finish('Champagne mullions', 0x9f9279, .536, .326, .071), 'bronze'));
    const plan = k.outline(1455832162);
    k.foundation(plan, grade + .061, k.roof);
    k.slab(plan, grade, parapet - grade, k.dark);
    k.slab(plan, parapet - .182, .395, k.roof);
    sides(plan, (a, b, i, w) => {
      const f = front(a, b);
      gallery(k, bronze, f, w, i === 0 || i === 1);
      box(f, k.pier, 0, parapet + 1.143, -.263, w + .065, 2.041, .483);
      for (let j = -8; j <= 8; j++)
        box(f, k.frame, j * (w - .514) / 16, parapet + 2.731, -.341, .119, 1.442, .167);
      for (let j = 0; j < 5; j++)
        box(f, k.plant, 0, parapet + 2.271 + j * .267, -.331, w, .177, .262);
    });
    coolingBank(k, shift(front(plan[2], plan[1]), 0, -15.862));
    return k.complete();
  },
};
