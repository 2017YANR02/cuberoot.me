import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Kit = {
  pane: Members;
  charcoal: Members;
  aluminium: Members;
  paint: Members;
  ivory: Members;
  box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number): void;
};
const both = [-1, 1] as const;

// Grouping the glass of each apartment into one UV strip also keeps
// the main window rhythm legible after removal of thin aluminium frames.
export function windowBay(k: Kit, f: Face, x: number, y: number, w: number,
  h: number, panes: number, phase: number, trim: Members, transom = false) {
  const { pane, charcoal, aluminium } = k;
  const a = x - w / 2, b = x + w / 2, top = y + h;
  sheet(charcoal, f, y - .054, top + .065, a - .052, b + .052, .026);
  sheet(pane, f, y, top, a, b, .049, phase, 0, phase + panes, 1);
  for (const u of [a + .031, b - .031]) sheet(trim, f, y, top, u - .032, u + .032, .087);
  for (let i = 1; i < panes; i++) {
    const u = a + w * i / panes;
    sheet(trim, f, y, top, u - .026, u + .026, .093);
  }
  for (const v of [y, top - .082]) sheet(trim, f, v, v + .078, a, b, .103);
  if (transom) sheet(trim, f, top - .391, top - .338, a, b, .115);
  aluminium.quad(f(a, y, .184), f(b, y, .184), f(b, y, .022), f(a, y, .022));
  sheet(trim, f, y - .093, y, a, b, .184);
}

// Ribbed covers over wall-mounted air conditioners are a prominent
// feature on all four elevations. Several residents leave the grille open.
export function cooler(k: Kit, f: Face, x: number, y: number, style: number, w = 1.151) {
  const { box, paint, charcoal, aluminium, ivory } = k;
  const trim = style % 5 === 0 ? ivory : style % 5 <= 2 ? paint : aluminium;
  const l = x - w / 2, r = x + w / 2, h = .811;
  box(aluminium, f, x, y, .281, w, h, .557);
  sheet(charcoal, f, y + .052, y + h - .053, l + .041, r - .041, .572);
  const n = style % 9 === 0 ? 3 : 6;
  for (let i = 0; i < n; i++) {
    const a = y + .105 + i * .667 / n;
    sheet(trim, f, a, a + .072, l + .029, r - .029, .591);
  }
  for (const s of both) aluminium.strut(f(x + s * .351, y - .037, .02),
    f(x + s * .351, y - .037, .532), .064);
}

export function cage(k: Kit, f: Face, x: number, y: number, w: number, h: number) {
  const { aluminium, ivory } = k;
  const n = Math.ceil(w / .161), l = x - w / 2, r = x + w / 2, b = y + h;
  for (let j = 0; j <= n; j++) {
    const a = l + w * j / n;
    sheet(ivory, f, y, b, a - .022, a + .022, .435);
  }
  for (const v of [y, y + .384, b - .376, b]) sheet(aluminium, f, v - .039, v + .039, l, r, .451);
  for (const a of [l, r]) for (const v of [y, b])
    aluminium.strut(f(a, v, .029), f(a, v, .456), .061);
}
