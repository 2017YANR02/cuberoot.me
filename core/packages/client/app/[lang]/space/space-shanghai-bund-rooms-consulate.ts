import { SphereGeometry, TorusGeometry } from 'three';
import { hallKit, pi, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The Lobby, first table to the right of the central aisle. Pale green
// china and the glazed domes follow the hotel's tea photograph. The split
// scone and cream are based on the earlier account of the traditional tea.
// https://www.peninsula.com/zh-cn/shanghai/special-offers/dining/an-afternoon-tea-journey-through-four-cities
// https://hightea.com/afternoon-tea-at-the-peninsula-shanghai-hotel
type Palette = Hall['m'];

function setting(f: Frame, m: Palette) {
  // Centre a 19 cm plate over the original folded napkin. The foot rests
  // on the linen and the curved rim clears the feet of the three-tier rack.
  const p = f.at(-.102, 0, .296);
  p.disc(m.china, 0, .008, 0, .055, .0084, .075, 24);
  p.turn(m.rim, 0, 0, 0, [[.056, .005], [.08, .009], [.095, .017],
    [.095, .021], [.092, .022], [.079, .016], [.072, .012]], 32);
  p.add(m.steel, new TorusGeometry(.093, .0011, 5, 32).rotateX(pi / 2), 0, .0216, 0);
  p.add(m.rim, new TorusGeometry(.066, .0013, 5, 28).rotateX(pi / 2), 0, .012, 0);

  // Give the two flat silver strips in the original service real thickness,
  // a rounded grip and a distinct blade or fork crown at the far end.
  for (const s of sides) {
    const x = -.092 + s * .178;
    f.box(m.steel, x, .005, .331, .017, .0064, .108);
    f.oval(m.steel, x, .006, .379, .011, .004, .018, 1);
    f.bar(m.steel, [x, .006, .282], [x, .009, .231], .009, .007);
    if (s < 0) {
      f.box(m.steel, x, .009, .237, .03, .004, .018);
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * .008;
        f.bar(m.steel, [u, .009, .232], [u, .013, .189], .0034, .003);
      }
    } else {
      f.box(m.steel, x - .003, .009, .234, .02, .0034, .089);
      f.oval(m.steel, x - .003, .009, .191, .01, .0018, .008);
    }
  }
  return p;
}

function scone(p: Frame, m: Palette) {
  for (const s of sides) {
    const half = p.at(s * .034, .012, .004 * s, s * .37);
    half.disc(m.biscuit, 0, .009, 0, .028, .018, .032, 14);
    for (let i = 0; i < 12; i++) {
      const t = i * pi / 6;
      half.oval(m.biscuit, .028 * Math.cos(t), .01, .028 * Math.sin(t), .005, .009, .005);
    }
    if (s < 0) {
      half.oval(m.biscuit, 0, .017, 0, .031, .008, .031, 1);
      continue;
    }
    half.oval(m.china, 0, .021, 0, .029, .009, .028, 1);
    for (let i = 0; i < 6; i++) {
      const t = i * pi / 3;
      half.oval(m.china, .019 * Math.cos(t), .022, .019 * Math.sin(t), .011, .007, .01);
    }
    half.oval(m.red, -.002, .031, 0, .018, .006, .016, 1);
  }
}

export const consulateRooms: ShanghaiSite = {
  key: 'consulateRooms', ways: [], requires: [177929846],
  build(lots, material, font) {
    const h = hallKit(lots, material, font);
    const { m } = h;
    // Use the exact station and top datum of afternoonTea in hall-service.
    // All serving dimensions and positions on that table are estimates.
    const top = h.main.at(h.cx + 2.002, .014 + .764, -16.494, -.073);
    scone(setting(top, m), m);
    const far = setting(top.at(0, 0, 0, pi), m);
    far.disc(m.ash, 0, .019, 0, .03, .014, .034, 16);
    far.add(m.red, new SphereGeometry(.032, 18, 7, 0, 2 * pi, 0, pi / 2), 0, .025, 0);
    far.oval(m.china, .004, .057, 0, .009, .006, .009, 1);

    // The original preserves occupy the two places closer to the stand.
    const cream = top.at(-.467, 0, .167);
    cream.disc(m.rim, 0, .002, 0, .036, .0064, .038, 20);
    cream.turn(m.china, 0, 0, 0, [[.035, .002], [.046, .015],
      [.049, .039], [.045, .039], [.042, .017], [.036, .005]], 20);
    cream.disc(m.china, 0, .019, 0, .037, .028, .046, 18);
    for (let i = 0; i < 7; i++) {
      const t = i * 2.4, r = .009 * Math.sqrt(i);
      cream.oval(m.china, r * Math.cos(t), .041 - .0015 * i, r * Math.sin(t), .02, .015, .018, 1);
    }
    const group = h.complete();
    group.name = 'Peninsula Lobby afternoon tea place settings';
    for (const mesh of group.children) mesh.name = mesh.name.replace('The Peninsula Shanghai Lobby', group.name);
    return group;
  },
};
