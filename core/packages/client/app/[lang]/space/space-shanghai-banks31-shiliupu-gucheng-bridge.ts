import { localFace, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { Members } from './space-shanghai-tower-members';
import {
  gateAngle, gateRails, inscriptionAt, northGate, sideApproach,
} from './space-shanghai-banks31-shiliupu-gucheng-bridge-plan';
import { foundationBottom, type Office } from './space-shanghai-banks31-shiliupu-kit';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';

function marker(k: Office, f: Face, red: Members) {
  const stone = k.add(exteriorFinish(k.finish('Name stone', 0x987451, .031, .888, .082), 'dash'));
  // Keep the inscribed band planar. Taper and tilt the weathered crown
  // independently of the contact ring so the letters stay on the rock.
  const bed = [[-1.424, .813], [-1.796, .247], [-1.596, -.526], [-.423, -.874],
    [1.181, -.753], [1.817, -.274], [1.667, .417], [1.383, .856]];
  const ledge = [[-1.46, .773], [-1.544, .426], [-1.481, -.46], [-.461, -.742],
    [1.337, -.506], [1.478, -.288], [1.516, .276], [1.383, .773]];
  const head = [[-1.359, .773], [-1.532, .259], [-1.118, -.466], [-.407, -.682],
    [.892, -.371], [1.372, .049], [1.323, .236], [1.176, .773]];
  const heights = [1.79, 1.657, 1.683, 1.991, 2.088, 1.976, 1.86, 1.736];
  const p = (i: number, t: number) => {
    const [u, d] = (t === 0 ? bed : t === 1 ? ledge : head)[i];
    return f(u, t === 0 ? foundationBottom : t === 1 ? .974 : heights[i], d);
  };
  for (let i = 0; i < bed.length; i++) {
    const j = (i + 1) % bed.length;
    for (const t of [0, 1]) stone.quad(p(i, t), p(i, t + 1), p(j, t + 1), p(j, t));
    stone.triangle(p(j, 2), p(i, 2), f(.16, 1.999, .151));
    stone.triangle(p(i, 0), p(j, 0), f(0, foundationBottom));
  }
  handLetter(red, f, '古', -.886, 1.379, .784, .437, .571);
  for (const [i, letter] of Array.from('城公园').entries()) {
    k.sign(f, red, letter, -.344 + .536 * i, 1.403 + i * .014, .784, .421, .392);
  }
}

function rails(k: Office, f: Face, m: Members) {
  const { start, end, side } = gateRails;
  const y = northGate.grade + .65, w = end - start;
  for (const s of [-side, side]) {
    for (const dy of [.152, .876, 1.119]) {
      box(f, m, (start + end) / 2, y + dy, s, w, dy > 1 ? .126 : .088, .126);
    }
    for (let i = 0; i <= 88; i++) {
      const u = start + w * i / 88;
      if (i % 11) {
        box(f, m, u, y + .514, s, .067, .732, .069);
      } else {
        box(f, m, u, y + .593, s, .174, 1.224, .158);
        box(f, m, u, y + 1.216, s, .224, .093, .211);
        box(f, k.roof, u, y + .035, s, .251, .103, .263);
      }
    }
  }
}

function deck(k: Office, anchor: Point, { section }: typeof northGate) {
  const at = (i: number, left: boolean, low = false) => {
    const { left: l, right: r, y } = section[i];
    const [a, b] = left ? l : r;
    return [a - anchor[0], low ? foundationBottom : y + .65, b - anchor[1]] as [number, number, number];
  };
  for (let i = 0; i < section.length - 1; i++) {
    const j = i + 1;
    const a = at(i, true), b = at(i, false), c = at(j, false), d = at(j, true);
    const e = at(i, true, true), g = at(i, false, true), h = at(j, false, true), l = at(j, true, true);
    k.roof.quad(a, b, c, d);
    k.pier.quad(e, a, d, l);
    k.pier.quad(h, c, b, g);
    k.pier.quad(e, l, h, g);
    if (!i) k.pier.quad(e, g, b, a);
    if (j === section.length - 1) k.pier.quad(l, d, c, h);
  }
}

export function gateBridge(k: Office, anchor: Point, ink: Members) {
  const [x, z] = northGate.points[1];
  const f = localFace(x - anchor[0], z - anchor[1], gateAngle);
  deck(k, anchor, sideApproach);
  deck(k, anchor, northGate);
  rails(k, f, ink);
  for (let i = 0; i < 18; i++) {
    box(f, k.plant, -.837 - .943 * i, northGate.grade + .652, 0, .022, .009, 3.511);
  }
  k.pavingBlock(f, k.pier, inscriptionAt[0], .072, inscriptionAt[1] + .246, 6.316, 4.998);
  marker(k, shift(f, ...inscriptionAt, -Math.PI / 2), ink);
}
