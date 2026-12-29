import { threeBays } from './space-bund-three';
import { pair, ring, shift, threeKit, type Kit } from './space-bund-three-kit';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Suicasmo, Union Building, 1 May 2025, both returns of the fourth-floor
// cornice. https://commons.wikimedia.org/wiki/File:Union_Building,_Shanghai_20250501.jpg
// The narrow dentils run below the widely spaced brackets. Estimate about
// 17 per 3.22 m bay. Stop at the two breaks above the central windows.
function dentils(k: Kit, f: Face, left: number, right: number) {
  const { m, relief } = k;
  const span = right - left;
  const count = Math.round(span / .19), step = span / count;
  const mid = (left + right) / 2;
  // Recess the backing at the ends so the rails have distinct return faces.
  relief(f, mid, 21.834, .35, span - .034, .212, .097, m.reveal);
  relief(f, mid, 21.964, .467, span, .066, .163, m.trim);
  relief(f, mid, 21.713, .393, span, .047, .144, m.granite);
  for (let i = 0; i < count; i++) {
    const x = left + (i + .5) * step;
    relief(f, x, 21.843, .445, step * .64, .187, .143, m.bead);
  }
}

// The triangular caps over the four hanging tablets have inward curls and
// a projecting ledge. Carve the scrolls into the existing 1.03 m stone.
function crest({ section, relief, m }: Kit, f: Face) {
  const curl: Plan = [
    [.009, .084], [.018, .141], [.061, .178], [.119, .171],
    [.217, .092], [.322, .054], [.377, .056], [.411, .081],
    [.409, .043], [.373, .022], [.306, .021], [.197, .054],
    [.104, .124], [.071, .129], [.054, .107], [.064, .086],
    [.083, .089], [.089, .108], [.115, .088], [.111, .061],
    [.078, .046], [.035, .053],
  ];
  relief(f, 0, 21.251, .405, 1.047, .056, .211, m.trim);
  relief(f, 0, 21.202, .369, .972, .053, .177, m.granite);
  for (const side of pair) {
    section(f, curl.map(([x, y]) => [side * x, 21.262 + y]), .395, .153, m.bead);
  }
}

export const threeEdge: ShanghaiSite = {
  key: 'threeEdge', ways: [], requires: [178408816],
  build(lots, material, font) {
    const k = threeKit(lots, material, font);
    k.g.group.name = 'Three on the Bund dentils and scroll caps';
    const [, , east, corner, north] = k.sides;
    const { riverBays } = threeBays(east.w, north.w);
    // Register each run to the mitre of the original moulding, leaving
    // a narrow joint between the projecting rails at each turn.
    const ends = ring(k.plan, .249);
    for (const i of [2, 3, 4]) {
      const { f } = k.sides[i];
      const [cx,,cz] = f(0, 0), [ux,,uz] = f(1, 0);
      const at = (j: number) => {
        const [x, z] = ends[j % ends.length];
        return (x - cx) * (ux - cx) + (z - cz) * (uz - cz);
      };
      const left = at(i) + .012, right = at(i + 1) - .012;
      if (i === 4) dentils(k, f, left, right);
      else {
        const centre = i === 2 ? riverBays[3].x : 0;
        dentils(k, f, left, centre - .887);
        dentils(k, f, centre + .887, right);
      }
    }
    for (const s of pair) crest(k, shift(corner.f, s * 3.022));
    crest(k, shift(east.f, east.w / 2 - .664));
    crest(k, shift(north.f, .562 - north.w / 2));
    return k.complete();
  },
};
