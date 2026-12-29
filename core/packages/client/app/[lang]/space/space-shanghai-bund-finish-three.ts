import { threeBays } from './space-bund-three';
import { pair, seq, shift, tau, threeKit, type Kit } from './space-bund-three-kit';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Looking into the two runs of arched shop windows from the cut corner:
// https://commons.wikimedia.org/wiki/File:Union_Building,_Shanghai_20250501.jpg
// Estimate the black side track at roughly a third of the rectangular display
// height. The short heads sit between the outer sash and the rear light strips.
function shopSpots({ box, quad, m }: Kit, f: Face, width: number) {
  const depth = -.508, height = 3.216;
  const tilt = .16, c = Math.cos(tilt), s = Math.sin(tilt);
  for (const hand of pair) {
    const jamb = hand * width / 2;
    box(f, jamb - hand * .014, height - .36, depth, .052, 1.074, .065, m.iron);
    // Tilt the barrel towards the pendant. The back of the pivot is buried
    // in the rail and the turned lip surrounds a recessed warm lens.
    const ring = (d: number, r: number) => seq(8).map(i => {
      const a = tau * i / 8, v = r * Math.sin(a);
      return f(jamb - hand * (c * d + s * v), height - s * d + c * v,
        depth + hand * r * Math.cos(a));
    });
    const rings = [
      ring(.015, .026), ring(.058, .026), ring(.071, .053),
      ring(.177, .053), ring(.187, .061), ring(.213, .061),
      ring(.213, .047), ring(.205, .039),
    ];
    for (let i = 1; i < rings.length; i++) {
      const back = rings[i - 1], front = rings[i];
      for (let j = 0; j < 8; j++) {
        const next = (j + 1) % 8;
        quad(back[j], back[next], front[next], front[j], i === 6 ? m.copper : m.iron);
      }
    }
    const lens = rings[rings.length - 1];
    for (const j of [1, 3, 5]) quad(lens[0], lens[j], lens[j + 1], lens[j + 2], m.lamp);
  }
}

export const threeFinish: ShanghaiSite = {
  key: 'threeFinish', ways: [], requires: [178408816],
  build(lots, material, font) {
    const k = threeKit(lots, material, font);
    k.g.group.name = 'Three on the Bund showcase spotlights';
    const [, , east, , north] = k.sides;
    const { riverBays, northBays } = threeBays(east.w, north.w);
    // Follow stores() on each side. Omit the river door, the round window
    // beside the portico and the plain windows west of the Guangdong Road door.
    for (const bay of riverBays) {
      if (bay.kind === 'field') shopSpots(k, shift(east.f, bay.x), 1.756);
    }
    for (const bay of northBays.slice(0, 7)) shopSpots(k, shift(north.f, bay.x), 1.714);
    return k.complete();
  },
};
