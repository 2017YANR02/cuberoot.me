import { expoKit, lobby, type Expo } from './space-shanghai-expo-center-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Red Hall conference equipment. The installation report lists digital
// microphones and DCN-FVU units for the dais. Fit only the places actually
// set out in expoRedHall, independent of the venue's equipment inventory.
// https://www.imaschina.com/article/11563.html
// https://www.imaschina.com/article/13294.html
export const expoRoomsCenter: ShanghaiSite = {
  key: 'expoCenterDaisConsoles',
  ways: [],
  requires: [301872135],
  build(lots, material, font) {
    const kit = expoKit(lots, material, font);
    for (let row = 0; row < 3; row++) {
      const x = 85.73 + row * 2.119, half = 14 - row * 1.584;
      const top = lobby + 1.106 + row * .265 + .761 + .098 / 2;
      for (let z = -half + .615; z < half; z += 1.089) {
        microphone(kit, x + .031, top, z - .197);
        votingUnit(kit, x + .246, top, z);
      }
    }
    const group = kit.group();
    group.name = 'Shanghai Expo Center Red Hall dais consoles';
    return group;
  },
};

// The casing below the 100 x 40 mm face is inside the oak desktop.
// Five keys with amber lenses and a blue activity light face the chair.
// https://cdn.commerce.boschsecurity.com/public/documents/DCN_FVU__Data_sheet_enUS_9007201048698635.pdf
function votingUnit({ m }: Expo, x: number, y: number, z: number) {
  const p = (u: number, d: number, h: number): Vec3 => [x + d, y + h, z + u];
  const rim = (w: number, d: number, h: number) =>
    [p(-w, -d, h), p(w, -d, h), p(w, d, h), p(-w, d, h)] as const;
  const base = rim(.05, .02, 0), face = rim(.048, .018, .004);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.metal.quad(base[i], base[j], face[j], face[i]);
  }
  m.silver.quad(...face);
  for (let i = -2; i <= 2; i++) {
    const a = i * .017 - .0063, b = a + .0126;
    const key = (u: number) => [p(u, -.003, .004), p(u, .005, .006), p(u, .014, .004)] as const;
    const l = key(a), r = key(b);
    m.recess.quad(l[0], r[0], r[1], l[1]);
    m.recess.quad(l[1], r[1], r[2], l[2]);
    m.recess.triangle(...l);
    m.recess.triangle(r[2], r[1], r[0]);
    m.bronze.quad(p(a + .003, -.013, .004), p(b - .003, -.013, .004),
      p(b - .003, -.008, .005), p(a + .003, -.008, .005));
  }
  m.blue.quad(p(.042, -.013, .004), p(.046, -.013, .004), p(.046, -.009, .005), p(.042, -.009, .005));
}

// Estimated neck bend and capsule dimensions. Sweep connected sections
// from the desk to the speaker, clear of the existing white name card.
function microphone({ m }: Expo, x: number, y: number, z: number) {
  const profile = [
    [0, 0, .029, 0], [0, .022, .027, 0], [0, .038, .007, 0],
    [.006, .163, .006, .37], [.151, .317, .006, .92],
    [.184, .338, .014, 1.05], [.193, .343, .018, 1.05], [.246, .373, .019, 1.05],
  ];
  const sections = profile.map(([u, h, r, bend]) => Array.from({ length: 5 }, (_, i): Vec3 => {
    const a = i * Math.PI * 2 / 5, d = r * Math.cos(a);
    return [x + u + d * Math.cos(bend), y + h - d * Math.sin(bend), z + r * Math.sin(a)];
  }));
  const finish = [m.metal, m.silver, m.recess, m.metal, m.recess, m.silver, m.recess];
  const tip: Vec3 = [x + .258, y + .38, z];
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    for (const [k, part] of finish.entries()) {
      const a = sections[k], b = sections[k + 1];
      part.quad(a[i], b[i], b[j], a[j]);
    }
    const end = sections[sections.length - 1];
    m.recess.triangle(end[i], tip, end[j]);
  }
}
