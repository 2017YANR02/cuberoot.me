import { expoKit, lobby, type Expo } from './space-shanghai-expo-center-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The transparent insulating wall faces Expo Park and the Huangpu.
// Use the built glass lines and stone upstands for the sill sections.
// The depth of the folds and seals is estimated from the existing rails.
// https://www.secc.com.cn/
// https://news.sohu.com/20091227/n269241064.shtml
export const expoEdgeCenter: ShanghaiSite = {
  key: 'expoCenterNorthSills',
  ways: [],
  requires: [301872135],
  build(lots, material, font) {
    const kit = expoKit(lots, material, font);
    const pitch = 40 / 13;
    // Gate 4 is viewed from the north, so the bay order is reversed.
    // Keep the three open bays clear, including the recessed door leaves.
    for (let i = 0; i < 13; i++) {
      if (i === 3 || i === 6 || i === 9) continue;
      const x = -7 + i * pitch, mid = x + pitch / 2;
      const halfStile = .052 + .089 / 2;
      // The projecting west return ends at x = -6.8945.
      shoe(kit, x + (i === 0 ? .108 : .003), mid - halfStile, true);
      shoe(kit, mid + halfStile, x + pitch - .003, false);
    }
    wing(kit, -171, -7, -49.895, -49.928);
    wing(kit, 33, 156, -43.81, -43.825);
    const group = kit.group();
    group.name = 'Shanghai Expo Center riverside glazing sills';
    return group;
  },
};

function shoe({ m }: Expo, left: number, right: number, west: boolean) {
  const p = (x: number, h: number, d: number): Vec3 => [x, lobby + h, -43.47 - d];
  // The existing kick plate spans 53–199 mm above the threshold.
  // Turn its edges back to the pane without duplicating its front face.
  const strip = (part: typeof m.silver, h: number, d: number, t: number, e: number) =>
    part.quad(p(left, h, d), p(right, h, d), p(right, t, e), p(left, t, e));
  strip(m.recess, .227, 0, .227, .018);
  strip(m.recess, .227, .018, .211, .018);
  strip(m.silver, .211, .018, .199, .047);
  strip(m.metal, .053, .047, .044, .034);
  strip(m.metal, .044, .034, .026, .034);
  strip(m.silver, .026, .034, .014, .071);
  strip(m.silver, .014, .071, 0, .071);
  strip(m.metal, 0, .071, 0, 0);
  // At the centre the stile already closes the section. Cap the other
  // end against the glass, leaving a 6 mm joint between adjacent shoes.
  const x = west ? left : right;
  const end = (h: number, d: number) => p(x, h, d);
  m.recess.quad(end(.227, 0), end(.227, .018), end(.211, .018), end(.211, 0));
  m.recess.quad(end(.211, 0), end(.211, .018), end(.199, .047), end(.199, 0));
  m.metal.quad(end(.199, 0), end(.199, .047), end(.053, .047), end(.053, 0));
  m.metal.quad(end(.053, 0), end(.053, .047), end(.044, .034), end(.044, 0));
  m.metal.quad(end(.044, 0), end(.044, .034), end(.026, .034), end(.026, 0));
  m.metal.quad(end(.026, 0), end(.026, .034), end(.014, .071), end(.014, 0));
  m.metal.quad(end(.014, 0), end(.014, .071), end(0, .071), end(0, 0));
}

function wing({ m }: Expo, a: number, b: number, glass: number, stone: number) {
  const bays = Math.round((b - a) / 2.55), pitch = (b - a) / bays;
  // The horizontal frame projects 72.5 mm past the glass. Slip the
  // flashing under its lip and bring it back onto the stone base.
  const section = (x: number): Vec3[] => [
    [x, 1.806, glass - .0725], [x, 1.779, glass - .185],
    [x, 1.768, glass - .192], [x, 1.713, glass - .192],
    [x, 1.713, glass - .167], [x, 1.732, glass - .167],
    [x, 1.732, stone],
  ];
  for (let i = 0; i < bays; i++) {
    const x = a + i * pitch;
    const l = section(x + (i === 0 ? .27 : .004));
    const r = section(x + pitch - (i === bays - 1 ? .27 : .004));
    for (let j = 1; j < l.length; j++) {
      const part = j === 2 ? m.silver : j < 4 ? m.metal : m.recess;
      part.quad(l[j - 1], r[j - 1], r[j], l[j]);
    }
    // Folded ends leave an 8 mm shadow joint at each mullion.
    for (const e of [l, r]) {
      const q: Vec3 = [e[0][0], 1.732, glass - .0725];
      m.recess.quad(e[0], e[1], e[5], q);
      m.recess.quad(e[1], e[2], e[3], e[5]);
      m.recess.triangle(e[3], e[4], e[5]);
      m.recess.quad(q, e[6], [q[0], 1.7485, stone], [q[0], 1.7485, q[2]]);
    }
  }
}
