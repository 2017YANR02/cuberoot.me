import { block, counterclockwise, front, length } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The 2021 retrofit separates the western strip display from the roughly
// 2,000 m² crown grille. The former is already on the office curtain wall.
// https://www.joywayled.cn/news/374.html
// https://www.jgzm.net/light/gongcheng/202209/77.html
export const citiFacade: ShanghaiSite = {
  key: 'citiCrownGrille', ways: [], requires: [446935273],
  build(lots, material) {
    const { g, outline, finish, group } = block('Citigroup crown grille', [-307.95, 1958], lots, material);
    const ring = counterclockwise(outline(446935273));
    const carrier = new Members(g, finish('Graphite housings', 0x38494f, .53, .38, .018));
    const blue = new Members(g, finish('Blue diodes', 0x355b82, .32, .36, .38));
    const azure = new Members(g, finish('Azure diodes', 0x477fa1, .27, .33, .64));
    const cyan = new Members(g, finish('Cyan diodes', 0x78bfd0, .24, .31, .78));

    // Fit 21.25 m of grille to the two adjoining river elevations (94.1 m
    // developed). Row spacing, tilt and colour are visual estimates. Leave
    // the original fins and signs in front and the glass visible between rows.
    const rows = 42;
    let distance = 0;
    for (const [side, bays] of [[2, 26], [3, 23]]) {
      const a = ring[side], b = ring[(side + 1) % ring.length];
      const face = front(a, b), span = length(a, b), half = span / 2;
      // Continue the lower screen's blue palette around the corner.
      // Keep the brightest band beneath both existing wordmarks.
      const crests = Array.from({ length: bays }, (_, j) => {
        const s = distance + (j + .5) * span / bays;
        return 162.25 + 1.65 * Math.sin(s * .13) + .55 * Math.sin(s * .22);
      });
      for (let row = 0; row < rows; row++) {
        const y = 158.43 + (row + .5) * 21.25 / rows;
        const lo = y - .061, hi = y + .061;
        // One continuous extrusion, capped by the terminal fins. The tilted
        // lenses form its fourth side and face down towards the promenade.
        carrier.quad(face(-half, lo, .73), face(-half, hi, .73), face(half, hi, .73), face(half, lo, .73));
        carrier.quad(face(-half, hi, .73), face(-half, hi, .91), face(half, hi, .91), face(half, hi, .73));
        carrier.quad(face(-half, lo, .8), face(-half, lo, .73), face(half, lo, .73), face(half, lo, .8));
        const lenses = crests.map(h => {
          const gap = Math.abs(y - h);
          return gap < .72 ? cyan : gap < 2.25 ? azure : blue;
        });
        let right = half;
        for (const [j, lens] of lenses.entries()) {
          if (lens === lenses[j + 1]) continue;
          const left = half - (j + 1) * span / bays;
          lens.quad(face(left, lo, .8), face(right, lo, .8), face(right, hi, .91), face(left, hi, .91));
          right = left;
        }
      }
      distance += span;
    }
    for (const batch of [carrier, blue, azure, cyan]) batch.flush();
    return group();
  },
};
