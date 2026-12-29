import { front, length, panel, type Face, type Point } from './space-shanghai-block';
import { arenaKit, radial, type Arena, type Skin } from './space-shanghai-expo-arena-kit';
import { deck } from './space-shanghai-expo-arena-plaza';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// AEG's Shanghai case study records twelve air curtains in the West Hall.
// The three units per open bay, profiles and grilles are estimates fitted
// to the four transom chords in expo-arena-plaza, not manufacturer drawings.
// https://aegworldwide.com/sites/default/files/concentration-file/2018-08/2018%20Sustainability%20Report.pdf#page=51
export const expoRoomsExpo: ShanghaiSite = {
  key: 'expoArenaWestAirCurtains',
  ways: [],
  requires: [137230485],
  build(lots, material, font) {
    const k = arenaKit(lots, material, font);
    k.g.group.name = 'Mercedes-Benz Arena West Hall air curtains';
    k.m.chalk.name = 'West Hall enamel fan covers';
    k.m.graphite.name = 'West Hall backplates and recessed vents';
    k.m.trim.name = 'West Hall end caps and guide vanes';
    k.m.white.name = 'West Hall fan indicators';

    const jamb = (a: number): Point => {
      const [x, , z] = radial(a, deck(a) + .032, 0);
      return [x, z];
    };
    for (let a = 204; a < 212; a += 2) {
      const left = jamb(a), right = jamb(a + 2);
      const inward = front(right, left);
      const pitch = (length(left, right) - .18) / 3;
      for (const offset of [-pitch, 0, pitch]) unit(k, inward, offset, pitch - .018);
    }
    return k.complete();
  },
};

type Section = [height: number, depth: number];
const profile: Section[] = [
  [3.625, .038], [3.625, .073], [3.625, .202], [3.625, .228],
  [3.648, .282], [3.69, .32], [3.715, .327], [3.915, .327],
  [3.956, .314], [3.982, .281], [3.997, .22], [3.997, .038],
];

function unit({ g, m, quad, tri }: Arena, face: Face, u: number, width: number) {
  const l = u - width / 2, r = u + width / 2;
  panel(g, face, [width - .068, .306, .056], [u, 3.81, .019], m.graphite);
  const strip = (mat: Skin, a: Section, b: Section) =>
    quad(mat, face(l, ...a), face(r, ...a), face(r, ...b), face(l, ...b));
  for (let i = 0; i < profile.length; i++) {
    const a = profile[i], b = profile[(i + 1) % profile.length];
    tri(m.trim, face(l, 3.81, .15), face(l, ...a), face(l, ...b));
    tri(m.trim, face(r, 3.81, .15), face(r, ...b), face(r, ...a));
    if (i === 1) {
      // Recessed discharge slot, with the vanes tilted toward the door.
      const p: Section = [3.665, a[1]], q: Section = [3.665, b[1]];
      strip(m.graphite, a, p);
      strip(m.graphite, p, q);
      strip(m.graphite, q, b);
      for (const z of [.126, .168]) strip(m.trim, [3.616, z - .018], [3.665, z]);
    } else if (i === 6) {
      // A cut-back intake leaves a real shadow behind the louvres.
      const p: Section = [a[0], .292], q: Section = [b[0], .292];
      strip(m.graphite, a, p);
      strip(m.graphite, p, q);
      strip(m.graphite, q, b);
      for (let j = 0; j < 6; j++) {
        const y = a[0] + .024 + .032 * j;
        // A short folded lip keeps the grille visible at eye level.
        strip(m.chalk, [y - .021, .325], [y - .014, .325]);
        strip(m.chalk, [y - .014, .325], [y, .292]);
      }
    } else strip(m.chalk, a, b);
  }
  panel(g, face, [.082, .032, .026], [r - .09, 3.696, .318], m.graphite);
  panel(g, face, [.025, .009, .008], [r - .076, 3.696, .334], m.white);
}
