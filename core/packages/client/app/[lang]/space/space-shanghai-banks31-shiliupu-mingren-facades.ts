import type { Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';

export const transfer = 6.168, storey = 2.903;
export type Mingren = Office & { porcelain: Members; flat: Members; count: number; parapet: number };

// Each garden-facing balcony turns back to the darker window wall. The
// middle facet projects beyond the two returns, as on the paired stacks
// around the central stone passage. Keep their soffits visible from below.
function balcony(k: Mingren, f: Face, centre: number, span: number, y: number, enclosed: boolean) {
  const { porcelain, dark, flat } = k;
  const outer = (i: number, h: number) => f(centre + span * [-.5, -.351, .356, .5][i], h,
    i === 0 || i === 3 ? 1.139 : 1.534);
  const inner = (s: number, h: number) => f(centre + s * span / 2, h, .015);
  const rail = enclosed ? flat : k.clear();
  const low = y - .139, high = y + .128, head = y + (enclosed ? storey - .123 : 1.185);
  for (let i = 0; i < 3; i++) {
    const a = (h: number) => outer(i, h), b = (h: number) => outer(i + 1, h);
    porcelain.quad(b(low), b(high), a(high), a(low));
    rail.quad(b(high), b(head), a(head), a(high), i === 1 ? 4 : 1, 0, 0, 1);
    if (!enclosed) dark.quad(b(head), b(head + .079), a(head + .079), a(head));
  }
  for (const s of [-1, 1]) {
    const a = (h: number) => s < 0 ? inner(-1, h) : outer(3, h);
    const b = (h: number) => s < 0 ? outer(0, h) : inner(1, h);
    porcelain.quad(b(low), b(high), a(high), a(low));
    rail.quad(b(high), b(head), a(head), a(high));
    if (!enclosed) dark.quad(b(head), b(head + .079), a(head + .079), a(head));
  }
  porcelain.quad(inner(-1, high), outer(0, high), outer(3, high), inner(1, high));
  porcelain.quad(outer(0, high), outer(1, high), outer(2, high), outer(3, high));
  porcelain.quad(inner(1, low), outer(3, low), outer(0, low), inner(-1, low));
  porcelain.quad(outer(3, low), outer(2, low), outer(1, low), outer(0, low));
}

export function gardenFace(k: Mingren, f: Face, seed: number) {
  const { count, flat, dark, porcelain, pier, frame, plant, parapet } = k;
  const mid = (parapet + transfer) / 2;
  for (const s of [-1, 1]) {
    const flank = 16.298 * s;
    box(f, porcelain, flank, mid + .631, .582, 1.986, parapet - transfer + 1.409, 1.274);
    cap(f, frame, flank + .966 * s, mid, 1.235, .064, parapet - transfer, .083);
    sheet(dark, f, transfer, parapet, flank - 1.178, flank + 1.174, .076);
    // A narrow service bay and the two projecting windows between the
    // pale vertical blade and the outermost apartment.
    for (const x of [18.955 * s, 22.357 * s]) {
      box(f, pier, x, mid, .263, 2.785, parapet - transfer, .639);
      sheet(flat, f, transfer, parapet, x - 1.229, x + 1.229, .619, 0, 0, 3, count);
    }
    for (let j = 0; j < count; j++) {
      const y = transfer + j * storey;
      const centre = 20.638 * s;
      sheet(plant, f, y + .367, y + 2.36, centre - .35, centre + .35, .156);
      if (j % 4 !== 1) {
        box(f, frame, centre, y + 1.489, .44, .631, .739, .579);
        sheet(dark, f, y + 1.198, y + 1.773, centre - .249, centre + .249, .746);
      }
      box(f, porcelain, centre, y + .169, .321, 6.837, .521, .795);
    }
    for (const [x, span] of [[4.031, 6.981], [11.543, 6.765], [27.342, 6.632]]) {
      const u = x * s;
      sheet(flat, f, transfer, parapet, u - span / 2, u + span / 2, .039, 0, 0, 5, count);
      for (let j = 0; j < count; j++) {
        const enclosed = Math.cos(seed * 3.271 + j * 1.89 + u * 2.33) > .788;
        balcony(k, f, u, span, transfer + j * storey, enclosed);
      }
      box(f, porcelain, u, parapet + .063, .638, span + .117, .416, 1.634);
    }
    cap(f, pier, 7.82 * s, mid, .433, .365, parapet - transfer, .936);
  }
  box(f, porcelain, 0, (parapet + transfer) / 2, .726, .905, parapet - transfer + .108, 1.62);
}

export function streetFace(k: Mingren, f: Face, span: number) {
  const { count, pier, flat, frame, porcelain, parapet } = k;
  const mid = (transfer + parapet) / 2;
  // The two stair cores align with the two separate rooftop machine rooms.
  for (const s of [-1, 1]) {
    const u = 15.427 * s;
    box(f, porcelain, u, mid, .606, 6.194, parapet - transfer, 1.334);
    for (const x of [u - 2.889, u + 2.889])
      cap(f, pier, x, mid, 1.313, .236, parapet - transfer, .149);
    for (let j = 0; j < count; j++) {
      const y = transfer + j * storey;
      sheet(k.glass, f, y + .351, y + 2.623, u - .724, u + .724, 1.306, 0, 0, 2, 1);
    }
    for (const [x, w] of [[1.896, 2.81], [5.193, 2.818], [9.683, 3.273],
      [20.281, 1.397], [23.87, 3.287], [28.137, 2.857]]) {
      const near = Math.abs(x - 16) < 7;
      const centre = x * s, out = near ? .038 : .336;
      if (!near) box(f, pier, centre, mid, .119, w + .139, parapet - transfer, .374);
      for (let j = 0; j < count; j++) {
        const y = transfer + j * storey;
        sheet(flat, f, y + .615, y + 2.542, centre - w / 2, centre + w / 2, out, 0, 0, w > 2 ? 3 : 1, 1);
        if (x > 12 && j % 3 !== 0)
          sheet(frame, f, y + 1.905, y + 1.963, centre - w / 2, centre + w / 2, out + .029);
        if (!near) sheet(frame, f, y + .457, y + .652, centre - w / 2 - .106, centre + w / 2 + .106, out + .032);
      }
    }
  }
  box(f, pier, 0, parapet + .394, -.139, span + .119, .991, .373);
}

export function sideWindows(k: Mingren, f: Face, span: number) {
  const { count, pier, flat, frame, parapet } = k;
  for (const x of [-5.138, -2.392, 3.949]) {
    const w = x < 0 ? .972 : 1.831;
    for (let j = 0; j < count; j++) {
      const y = transfer + j * storey;
      sheet(flat, f, y + .847, y + 2.419, x - w / 2, x + w / 2, .032, 0, 0, 2, 1);
      sheet(frame, f, y + .751, y + .857, x - w / 2 - .086, x + w / 2 + .086, .063);
    }
  }
  for (const i of [0, 10, 20, count])
    box(f, pier, 0, transfer + i * storey, .068, span + .152, .246, .278);
  box(f, pier, 0, parapet + .371, -.121, span, .916, .352);
}
