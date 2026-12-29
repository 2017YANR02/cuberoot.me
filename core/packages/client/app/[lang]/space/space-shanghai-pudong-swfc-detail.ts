import type { Mesh } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import roof from './space-shanghai-swfc-roof.json';
import { swfcDepth, swfcDiagonal, swfcRadius, swfcYaw } from './space-shanghai-swfc-suite-windows';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const swfcDetail: ShanghaiSite = {
  key: 'swfcDetail', ways: [], requires: [10691100],
  build(lots, material) {
    const { g, finish, group } = block('SWFC crown and skywalk fittings', [371, 1871], lots, material);
    const steel = finish('Brushed steel', 0xb8c1c7, .56, .31, .025);
    const dark = finish('Graphite joints', 0x323d45, .44, .42, .014);

    // The six grilles sit down in the inspection channel. Use their actual
    // outlines and keep the existing X braces above the estimated 26 cm pitch.
    for (const slab of roof.slabs) {
      if (slab.finish !== 'smoked grille') continue;
      const xs = slab.xz.map(([x]) => x);
      const left = Math.min(...xs), right = Math.max(...xs);
      const width = right - left, count = Math.round(width / .26);
      const y = slab.y[1];
      for (const side of [-1, 1]) {
        g.box([width - .04, .056, .07], [(left + right) / 2, y + .02, side * 1.23], steel);
      }
      for (let i = 0; i < count; i++) {
        g.box([.055, .044, 2.42], [left + width * (i + .5) / count, y + .016, 0], steel);
      }
    }

    // Quan et al. (2013), Fig. 2–3, doi:10.1155/2013/902643. Two ultrasonic
    // instruments 72 m apart at +495 m on beams fixed to the lightning rods.
    // Gill WindMaster Pro 1561-0012 Issue 8 gives the 750 × Ø240 mm envelope.
    // Mast, flange, arm and sensor cage proportions are visual estimates.
    for (const [x, y, z] of roof.mounts) {
      const side = Math.sign(x), mast = x - side * .42, head = side * 36;
      const base = y + .65; // Top of the existing round plinth in financialCenter().
      g.beam([mast, base - .01, z], [mast, base + .1, z], .55, dark, .55, true);
      g.beam([mast, base + .08, z], [mast, 495.3, z], .145, steel, .145, true);
      g.beam([mast, 495.28, z], [mast, 495.91, z], .044, steel, .044, true);
      g.beam([mast, 494.31, z], [mast, 494.51, z], .22, dark, .22, true);
      g.box([Math.abs(head - mast) + .08, .11, .1], [(head + mast) / 2, 494.4, z], steel);
      g.beam([mast, 493.99, z], [head, 494.39, z], .049, dark);
      g.beam([head, 494.45, z], [head, 494.81, z], .057, steel, .057, true);
      const tip = (i: number, h: number): Vec3 => {
        const a = swfcYaw - Math.PI / 2 + i * 2 * Math.PI / 3;
        return [head + .11 * Math.cos(a), h, z + .11 * Math.sin(a)];
      };
      for (let i = 0; i < 3; i++) {
        g.beam([head, 494.79, z], tip(i, 494.88), .02, steel);
        g.beam(tip(i, 494.87), tip(i, 495.2), .016, steel);
        g.beam(tip(i, 495.19), tip(i + 1, 495.19), .018, dark);
      }
    }

    // KPF P3 and IMA photo 4 (design/space/references/swfc-top.md) show
    // rectangular soffit panels. Match the 2.5 m authored floor bays, with
    // estimated trim depths. Split every joint at all three glass strips.
    for (const side of [-1, 1]) {
      for (const [inner, outer] of [[.4, 1.6], [2.4, 4.6]]) {
        for (const z of [inner + .06, outer - .06]) {
          g.box([54.98, .071, .056], [0, 471.573, side * z], steel);
        }
        for (let i = -10; i <= 10; i++) {
          g.box([.045, .047, outer - inner - .16], [i * 2.5, 471.584, side * (inner + outer) / 2], dark);
        }
      }
    }

    // The incremental Blender importer expects a translation-only root.
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(swfcYaw);
    return result;
  },
};

// Mori's 2008 press photos show the gridded end of the aperture above
// the 97F rafters and the mid-height transoms in the 100F tilted windows.
// https://www.mori.co.jp/en/img/article/090828e.pdf (p. 13)
// The bay counts, trim depths and connection details are estimates.
function portalReturns(glass: Members, seals: Members, alloy: Members) {
  // Match the two existing sloping reveals. Stop at the 97F roof ridge
  // and the 100F soffit, well clear of the three strips of floor glass.
  // Keep the glazing recessed behind the 320 mm corner tubes, but
  // separate it from the dark backing at the cruise camera's near clip.
  const foot = 443.9, head = 471.6, stand = .14;
  const rows = [foot, ...roof.courses.filter(h => h > foot && h < head), head];
  for (const side of [-1, 1]) {
    const jamb = (h: number) => 23.86 + (h - 436.2) * 6.31 / 42.3;
    const at = (h: number, z: number): Vec3 => [side * (jamb(h) - stand), h, side * z];
    const corner = (h: number, sign: number) => at(h, sign * (swfcDepth(h) - .012));
    for (const [i, h] of rows.entries()) {
      const end = h === foot || h === head;
      (end ? alloy : seals).strut(corner(h, -1), corner(h, 1), end ? .09 : .076, 4, end ? .146 : .084);
      if (!i) continue;
      const low = rows[i - 1];
      glass.quad(corner(low, 1), corner(h, 1), corner(h, -1), corner(low, -1));
    }
    // Fixed-width panels die into the narrowing outside corners. Solve
    // for each last station on the cylindrical cut used by the tower.
    const count = Math.floor(swfcDepth(foot) / 1.2);
    for (let i = -count; i <= count; i++) {
      const z = i * 1.2, u = swfcDiagonal - Math.abs(z);
      const top = Math.min(head, 51.335 + Math.sqrt(u * (2 * swfcRadius - u)));
      seals.strut(at(foot, z), at(top, z), .076, 4, .072);
    }
  }
}

function skywalkWindows(alloy: Members, seals: Members) {
  // The 18 mm panes retained in the Blender hall have a change of
  // slope at +476 m. Follow both chords, including the shallow sill.
  const depth = (h: number) => 4.3131 - (h - 476) * (h < 476 ? .261 / 1.82 : .2912 / 1.8);
  const transom = 476.11;
  for (const side of [-1, 1]) {
    const at = (x: number, h: number, out = 0): Vec3 => [x, h, side * (depth(h) + out)];
    // Four window modules in a five-metre structural bay. These caps
    // also fit over the narrower rods in the procedural tower.
    for (let i = -20; i <= 20; i++) {
      const x = i * 1.25;
      for (const [a, b] of [[474.18, transom], [transom, 477.8]]) {
        seals.strut(at(x, a), at(x, b), .138, 4, .063);
        alloy.strut(at(x, a, -.031), at(x, b, -.031), .104, 4, .193);
      }
    }
    seals.strut(at(-25, transom), at(25, transom), .063, 4, .134);
    alloy.strut(at(-25, transom, -.024), at(25, transom, -.024), .165, 4, .104);
    for (const h of [474.18, 477.8]) {
      alloy.strut(at(-25, h, -.089), at(25, h, -.089), .143, 4, .139);
    }

    // Tie the 40 original wall plates back to the steel at each pier,
    // behind the continuous 42 mm handrail and outside the clear aisle.
    for (let i = -5; i <= 5; i++) {
      for (const s of [-1, 1]) {
        const x = i * 5, plate = x + s * .66;
        if (Math.abs(plate) > 25) continue;
        alloy.strut([plate, 475.06, side * 3.865], at(x, 475.06, -.064), .042, 4, .055);
      }
    }
  }
}

function gallerySeats(white: Members, alloy: Members, seals: Members) {
  // swfcTransfer owns the sloping white posts, paired tubes, downlights
  // and grilles. Fit the window rebates and folded haunches to that work.
  const floor = 439.024;
  for (const s of [-1, 1]) {
    const at = (x: number, h: number, z: number): Vec3 => [x, floor + h, s * z];
    alloy.strut(at(-23.94, .048, 4.785), at(23.94, .048, 4.785), .135, 4, .09);
    seals.strut(at(-23.94, .091, 4.785), at(23.94, .091, 4.785), .052, 4, .028);
    for (let i = -9; i <= 9; i++) {
      const x = i * 2.4;
      for (const edge of [-1, 1]) {
        const rebate = (h: number) => at(x + edge * .16, h, 4.58 - (h - 1.359) * Math.tan(.154));
        seals.strut(rebate(.076), rebate(2.41), .046, 4, .072);
      }
      alloy.strut(at(x, 1.096, 4.731), at(x, 1.096, 4.91), .052, 4, .046);
      // Each cheek meets the underside of the 322 mm longitudinal tube.
      const seat = (dx: number) => [
        at(x + dx, 2.367, 3.242), at(x + dx, 2.613, 3.05),
        at(x + dx, 2.795, 3.277), at(x + dx, 2.628, 3.393),
      ];
      const a = seat(s * .284), b = seat(-s * .284);
      white.quad(a[0], a[1], a[2], a[3]);
      white.quad(b[3], b[2], b[1], b[0]);
      white.quad(a[0], b[0], b[1], a[1]);
      alloy.quad(a[1], b[1], b[2], a[2]);
    }
  }
}

export const swfcFacadeDetail: ShanghaiSite = {
  key: 'swfcFacadeDetail', ways: [], requires: [10691100],
  build(lots, material) {
    const { g, finish, group } = block('SWFC observatory window frames', [371, 1871], lots, material);
    const glass = new Members(g, finish('Smoked blue returns', 0x687f94, .43, .236, .034));
    const seals = new Members(g, finish('Dark glazing rebates', 0x303942, .32, .421, .055));
    const alloy = new Members(g, finish('Satin aluminium', 0xb3c0c6, .47, .334, .208));
    const white = new Members(g, finish('Enamelled bearing plates', 0xe5e9e7, .246, .41, .411));
    portalReturns(glass, seals, alloy);
    skywalkWindows(alloy, seals);
    gallerySeats(white, alloy, seals);
    for (const batch of [glass, seals, alloy, white]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(swfcYaw);
    return result;
  },
};
