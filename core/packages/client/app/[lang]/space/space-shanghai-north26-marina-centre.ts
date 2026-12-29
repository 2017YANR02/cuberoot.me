import {
  box, facing, glassLine, jiayu, level, library, nave, pane, peak, platform, range, type Jiayu,
} from './space-shanghai-bund-marina-centre-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiayu, B14. Perkins Eastman, printed pp. 56–60. The south guard
// stands outboard of the suspended wall and of the low indoor rail.
// https://www.perkinseastman.com/wp-content/uploads/2022/02/PE-Red-Book.pdf#page=31
function libraryGuard({ m }: Jiayu) {
  const y = library, z = .182, pitch = 2 * nave / 7;
  const width = 2 * nave - .116;
  box(m.frame, 0, y + .049, z, width, .107, .137);
  box(m.steel, 0, y + 1.136, z, width, .068, .103);
  box(m.frame, 0, y + 1.091, z, width, .031, .067);
  for (const i of range(7)) {
    const a = -nave + pitch * i;
    pane(m.glass, facing, a + (i === 0 ? .065 : .012), a + pitch - (i === 6 ? .065 : .012),
      y + .088, y + 1.105, z);
  }
  for (const i of range(8)) {
    const x = Math.max(-nave + .135, Math.min(nave - .135, -nave + pitch * i));
    // The two rows of small fasteners are on the return of each post.
    // Estimate their section from the seven existing structural bays.
    box(m.steel, x, y + .575, z - .066, .052, 1.076, .064);
    box(m.silver, x, y + .168, z - .064, .118, .156, .116);
    for (const h of [y + .342, y + .916]) {
      box(m.steel, x, h, z - .017, .173, .078, .081);
      const rim = (i: number, r: number, d: number): Vec3 => {
        const t = i * Math.PI / 4;
        return [x + r * Math.cos(t), h + r * Math.sin(t), z + d];
      };
      const cap = (i: number) => rim(i, .043, .058);
      for (let i = 0; i < 8; i++) {
        m.silver.quad(rim(i, .053, .016), rim(i + 1, .053, .016), cap(i + 1), cap(i));
        if (i > 0 && i < 7) m.silver.triangle(cap(0), cap(i), cap(i + 1));
      }
    }
  }
}

// The brace is set back 144 mm from the pier. Turn its cladding over
// that step at each floor node. Use the actual first leg of the folded
// diagonal, including the thinner diagonal below the book hall.
function shoulders({ m }: Jiayu) {
  const left = 5.675, right = 14.09;
  const levels = [platform - .08, library, ...range(6).map(i => level(3 * (i + 1))), peak - .175];
  for (let j = 1; j < levels.length - 1; j++) {
    const side = j % 2 ? 1 : -1, x = side === 1 ? left : right;
    for (const up of [-1, 1]) {
      const rise = Math.abs(levels[j + up] - levels[j]);
      const slope = .229 * rise / (.17 * (right - left));
      const r = j === 1 && up === -1 ? .4 : .47;
      const scale = Math.hypot(1, slope);
      const end = (u: number, z: number, offset: number): Vec3 =>
        [x + side * u, levels[j] + up * (u * slope + offset * scale), z];
      const quad = (mat: Members, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
        if (up === side) mat.quad(a, b, c, d);
        else mat.quad(d, c, b, a);
      };
      // Fold just the two edges, leaving the existing 752 mm luminous
      // centre unobstructed as the view moves along the opposite quay.
      const section = [[.598, 1.412], [.598, 1.444], [.667, 1.444], [.816, 1.342], [.816, 1.273]];
      for (const [lo, hi] of [[-r - .018, -.393], [.393, r + .018]]) {
        for (let i = 1; i < section.length; i++) {
          const [a, z] = section[i - 1], [b, w] = section[i];
          quad(m.silver, end(a, z, lo), end(b, w, lo), end(b, w, hi), end(a, z, hi));
          if (a === b) continue;
          quad(m.steel, end(a, z, hi), end(b, w, hi), end(b, 1.274, hi), end(a, 1.274, hi));
          quad(m.steel, end(a, 1.274, lo), end(b, 1.274, lo), end(b, w, lo), end(a, z, lo));
        }
      }

      // In the basin panorama each alternating junction interrupts the
      // white column wash. Only the seated pier gets this splice cover.
      const reach = Math.min(1.52, .112 * rise), y = levels[j] + up * (reach + .022) / 2;
      box(m.silver, x, y, 1.479, .967, reach - .022, .128);
      pane(m.wash, facing, x - .459, x + .459, y - reach / 2 + .034, y + reach / 2 - .034, 1.57);
    }
    box(m.frame, x, levels[j], 1.477, .967, .052, .108);
  }
}

// The night photograph shows a bright recessed ceiling in the upper
// winter gardens. Keep the library and all its structural glass clear.
// https://www.perkinseastman.com/wp-content/uploads/2022/02/PE-Red-Book.pdf#page=29
function soffits({ m }: Jiayu) {
  const back = -4.16, x = nave - .146;
  for (const bay of [1, 2, 3]) {
    const h = level(3 * (bay + 1)), y = h - .656;
    const a = back + .045, b = glassLine - .818;
    m.wash.quad([-x, y, a], [x, y, a], [x, y, b], [-x, y, b]);
    // Behind the glass, above the upper walkway. The deeper middle
    // reflection follows the occupied bay in the night panorama.
    pane(m.wash, facing, -x, x, h - (bay === 2 ? 2.89 : 1.57), y, a);
  }
}

export const marinaCentre26: ShanghaiSite = {
  key: 'jiayuRiverBraceReturns26',
  ways: [],
  requires: [1318770895],
  build(lots, material, font) {
    const k = jiayu(lots, material, font), { m, g } = k;
    const name = 'Jiayu west basin brace returns';
    for (const part of [m.frame, m.steel, m.silver, m.glass, m.wash])
      part.material.name = part.material.name.replace(g.group.name, name);
    g.group.name = name;
    m.wash.material.opacity = .31;
    libraryGuard(k);
    shoulders(k);
    soffits(k);
    return k.complete();
  },
};
