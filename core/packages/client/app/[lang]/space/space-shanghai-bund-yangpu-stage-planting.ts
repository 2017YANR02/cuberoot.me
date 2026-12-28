import { avenueTree, type Crown } from './space-shanghai-avenue';
import { anchor, grade, type Yard } from './space-shanghai-bund-yangpu-stage-kit';
import type { Vec3 } from './space-state';

// Keep the central opening to the river clear. The planted edge and its
// shadows continue around the outside of the east corner of the workshop.
export function screens({ g, court, batch, m }: Yard) {
  const root = grade + .1;
  const tree = (x: number, z: number, clear: number, h: number, major: number, minor: number, type: number) => {
    const crown: Crown = [x - anchor[0], root, z - anchor[1], clear, h, major, minor, .14, type];
    avenueTree(g, crown, m.bark, m.canopy);
  };
  tree(1873.22, 225.71, 2.61, 4.047, 1.89, 1.49, 2);
  tree(1900.81, 226.56, 2.18, 4.71, 1.721, 1.81, 1);
  tree(1901.38, 234.91, 2.28, 4.41, 2.034, 2.48, 2);
  tree(1903.74, 240.36, 2.14, 5.37, 2.42, 2.16, 1);
  tree(1910.61, 239.71, 2.37, 4.93, 2.653, 2.24, 2);
  tree(1917.89, 239.48, 2.24, 4.59, 2.67, 2.23, 1);
  tree(1924.62, 240.44, 2.27, 5.017, 2.592, 2.075, 2);

  // Tufts carry folded blades. Seed heads rise above the denser clumps.
  function rush(x: number, z: number, height: number, extent: number, count: number, seed: number) {
    for (let i = 0; i < count; i++) {
      const phase = seed + 2.39996 * i;
      const c = Math.cos(phase), s = Math.sin(phase);
      const h = height * (.872 + .201 * Math.sin(phase * 5.1));
      const r = extent * (.31 + .69 * i / count);
      const pt = (d: number, w: number, y: number): Vec3 =>
        court.at(x + d * c - s * w, root + y, z + d * s + c * w);
      const stalk = pt(r * .133, 0, -.039);
      const a = pt(r * .47, -.084 * extent, h * .654);
      const b = pt(r * .47, .084 * extent, h * .654);
      const fold = pt(r * .39, 0, h * .771);
      const tip = pt(r, .022, h * (1.02 - .41 * i / count));
      const face = batch(i % 4 === 0 ? m.sun : m.leaf);
      face.triangle(stalk, a, fold);
      face.triangle(fold, a, tip);
      face.triangle(stalk, fold, b);
      face.triangle(fold, tip, b);
      face.triangle(stalk, b, tip);
      face.triangle(stalk, tip, a);
      if (i === 1 && count > 8) {
        const end = pt(r * .469, .045, h * 1.227);
        batch(m.sun).strut(fold, end, .013);
        batch(m.reed).strut(end, pt(r * .681, .02, h * 1.47), .042, 5);
      }
    }
  }
  for (let i = 0; i < 51; i++) {
    const s = i * 2.377;
    rush(1870.095 + i * .553, 227.055 + Math.sin(s) * .159, .537 + .331 * Math.sin(s) ** 2, .59, 11, s);
    rush(1870.155 + i * .55, 226.114 + Math.cos(s) * .229, 1.011 + .427 * Math.sin(s * 2) ** 2, .823, 8, s * 1.811);
  }
  for (let i = 0; i < 27; i++) {
    const s = i * 2.63;
    rush(1900.04 + .224 * Math.cos(s), 225.37 + .607 * i, .731 + .37 * Math.sin(s) ** 2, .678, 9, s);
  }
  for (let i = 0; i < 45; i++) {
    const s = i * 2.827;
    rush(1901.636 + .61 * i, 242.551 + .26 * Math.sin(s), .48 + .489 * Math.cos(s) ** 2, .671, 10, s);
    rush(1901.948 + .601 * i, 241.344 + .32 * Math.cos(s), 1.073 + .458 * Math.sin(s) ** 2, 1.062, 8, s + .82);
  }
}
