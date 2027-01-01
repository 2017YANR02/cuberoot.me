import { DoubleSide } from 'three';
import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { schoolName } from './space-shanghai-banks31-shiliupu-shiba-kit';
import { foot, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function fence(k: Street, f: Face, width: number, rust: Members) {
  const { dark, pier } = k;
  k.pavingBlock(f, pier, 0, .562, 0, width, .302);
  const n = Math.ceil(width / 3.994), w = width / n;
  for (let i = 0; i <= n; i++) {
    const x = i * w - width / 2;
    box(f, pier, x, 1.368, 0, .33, 2.345, .33);
    box(f, rust, x, 2.523, 0, .409, .189, .412);
    if (i === n) continue;
    for (const h of [.821, 2.187, 2.44])
      box(f, dark, x + w / 2, h, .066, w, .047, .072);
    const bars = Math.ceil(w / .201);
    for (let j = 1; j < bars; j++) {
      const a = x + j * w / bars;
      sheet(dark, f, .56, 2.567, a - .021, a + .021, .027);
      if (j % 2 === 1)
        dark.quad(f(a - .017, 2.424, .021), f(a + .017, 2.424, .021), f(a + .017, 2.713, .139), f(a - .017, 2.713, .139));
    }
  }
}

function lodge(k: Street, f: Face, rust: Members, white: Members) {
  const { dark, frame, pier } = k;
  k.pavingBlock(f, pier, 0, 2.962, -1.524, 3.427, 3.368);
  for (const g of [shift(f, 0, .161), shift(f, 1.721, -1.562, -Math.PI / 2)]) {
    box(g, dark, 0, 1.748, .058, 2.659, 1.527, .157);
    sheet(k.roof, g, 1.047, 2.441, -1.264, 1.264, .173, 0, 0, 3, 1);
    for (const x of [-.428, .428]) box(g, frame, x, 1.711, .199, .057, 1.373, .089);
    box(g, rust, 0, .956, .167, 2.866, .17, .513);
  }
  for (const z of [.638, -3.554]) {
    const side = z > 0 ? 1 : -1;
    white.triangle(f(-1.993 * side, 2.875, z), f(1.993 * side, 2.875, z), f(0, 3.973, z));
    box(f, pier, 0, 2.848, z, 4.121, .165, .247);
  }
  for (const s of [-1, 1]) {
    const p = (z: number) => f(2.119 * s, 2.842, z);
    const q = (z: number) => f(0, 4.071, z);
    const a = -1.479 + 2.294 * s, b = -1.479 - 2.294 * s;
    rust.quad(p(a), p(b), q(b), q(a), 0, 0, 4.524, 2.533);
    for (let i = 0; i <= 22; i++) {
      const d = -.1 + i / 22 * 4.432 - 3.606;
      pier.strut(p(d), q(d), .063);
    }
    box(f, dark, s * 2.107, 2.836, -1.476, .096, .109, 4.527);
  }
}

function portal(k: Street, white: Members, rust: Members) {
  const f = shift(k.f, 56.853, 3.031, -Math.PI / 2);
  k.pavingBlock(f, rust, 0, 2.849, 0, 9.638, .451);
  box(f, k.dark, 0, .37, .062, 9.743, .281, .604);
  box(f, rust, 0, 2.894, -.029, 9.784, .167, .571);
  schoolName(k, f, k.dark, .831, 1.794, .25, .798, 1.139);
  schoolName(k, f, white, .794, 1.836, .292, .798, 1.139);
  k.sign(f, white, 'SHANGHAI SHIBA JUNIOR HIGH SCHOOL', .788, 1.135, .296, 6.491, .291);
  // The round emblem occupies the left of the photographed name wall.
  const p = (r: number, i: number) => f(-3.491 + r * Math.cos(i * Math.PI / 13),
    1.659 + r * Math.sin(i * Math.PI / 13), .293);
  for (let j = 0; j < 26; j++) for (const r of [.781, .649])
    white.quad(p(r, j), p(r, j + 1), p(r - .064, j + 1), p(r - .064, j));
  k.sign(f, white, '八', -3.491, 1.717, .304, .639, .571);
  for (const s of [-1, 1]) {
    const x = -3.491 + s * .411;
    for (const y of [1.244, 1.316]) {
      const a = f(-3.491, y - .044, .303), b = f(x, y + .078, .303);
      const c = f(x, y + .115, .303), q = f(-3.491, y - .008, .303);
      if (s > 0) white.quad(a, b, c, q);
      else white.quad(q, c, b, a);
    }
  }
  lodge(k, shift(f, -15.101, -.218), rust, white);
  for (const x of [-12.925, -5.098]) {
    k.pavingBlock(f, rust, x, 2.927, -.026, .442, .64);
    box(f, white, x, 2.873, -.046, .582, .123, .768);
    box(f, k.warm, x, 2.612, .326, .287, .172, .146);
  }
  const drive = shift(f, -12.672, .079);
  for (let i = 0; i <= 6; i++) {
    const u = i * .397;
    box(drive, k.dark, u, foot + .118, 0, .162, .221, .433);
    box(drive, k.frame, u, 1.011, 0, .081, 1.584, .211);
    if (i === 6) continue;
    for (const s of [-1, 1])
      k.frame.strut(drive(u, 1.053 - s * .63, s * .109), drive(u + .397, 1.053 + s * .63, s * .109), .065);
  }
  box(drive, k.dark, 2.516, .948, 0, .29, 1.466, .463);
  box(drive, k.warm, 2.522, 1.425, .242, .158, .163, .041);
}

export function gates(k: Street, white: Members, rust: Members) {
  const { f } = k;
  k.dark.material.side = DoubleSide;
  portal(k, white, rust);
  fence(k, shift(f, 56.853, -11.671, -Math.PI / 2), 19.766, rust);
  fence(k, shift(f, 56.853, 26.373, -Math.PI / 2), 12.61, rust);
  fence(k, shift(f, 23.34, -28.411, Math.PI), 55.461, rust);
  fence(k, shift(f, 53.969, -24.992, Math.PI * 1.277), 8.996, rust);
  fence(k, shift(f, -4.37, 2.134, Math.PI / 2), 61.123, rust);
  fence(k, shift(f, 26.214, 32.666), 61.227, rust);
}
