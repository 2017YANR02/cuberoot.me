import { block, front, length, offsetPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huishan, immediately west of SDIC. Retain the original footprint,
// estimated height and horizontal lighting of river-148 and bankN10.
// https://www.openstreetmap.org/way/1322937148
// Shanghai International Shipping Service Center, curtain walls and vents
// https://www.shgbc.org/Attach/Attaches/201509/201509091116148574.pdf#page=19
const way = 1322937148;
const base = 5.65, roof = 56, pitch = (roof - 2.3 - base) / 11;

// West, south and east, starting at the first office floor. Select
// unobstructed dark panels of the original grid. Opening positions and
// sections are estimates. Keep the glass closed and all existing lights.
const panels = [
  [[11], [1, 11], [1, 8], [1, 8, 11], [1, 6, 11], [3, 8, 11],
    [3, 6, 11], [1, 3, 11], [8, 11], [1, 11], [11]],
  [[6, 8, 13, 16, 18, 21, 31], [3, 6, 8, 18, 21, 23, 28, 31, 33],
    [1, 6, 18, 23, 28], [1, 3, 6, 8, 11, 13, 16, 21, 23, 26, 28, 31, 33, 36],
    [6, 8, 11, 18], [6, 11, 13, 16, 18, 21, 23, 31, 36], [3, 13, 21, 23, 33],
    [1, 8, 13, 28, 31, 33], [1, 3, 6, 8, 16, 18, 21, 23, 31, 33, 36],
    [6, 16, 26, 36], [8, 11, 18, 21, 28]],
  [[3, 8], [], [3], [6, 8, 11], [1, 3, 8], [8], [1, 6], [8, 11],
    [3, 6, 8], [3, 6, 8, 11], [1, 3, 6, 11]],
] as const;

function sash(at: Face, l: number, r: number, y: number, metal: Members, seal: Members) {
  // Return both bevels behind the existing indigo pane. The pressure
  // cap stays inside the deeper vertical mullions at either side.
  const loop = (inset: number, depth: number) => [
    at(l + inset, y + 1.322 + inset, depth), at(r - inset, y + 1.322 + inset, depth),
    at(r - inset, y + 3.536 - inset, depth), at(l + inset, y + 3.536 - inset, depth),
  ];
  const a = loop(0, -.008), b = loop(.014, .103);
  const c = loop(.056, .111), d = loop(.082, -.008);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    seal.quad(a[i], a[j], b[j], b[i]);
    metal.quad(b[i], b[j], c[j], c[i]);
    seal.quad(c[i], c[j], d[j], d[i]);
  }
}

export const westSdic26: ShanghaiSite = {
  key: 'north26WestSdic',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huishan south arm joints', [956.17664, 128.04955], lots, material);
    const source = outline(way);
    const plan = [source[0], ...source.slice(1).reverse()];
    const metal = new Members(g, finish('pewter trim', 0x68777e, .51, .37, .018));
    const seal = new Members(g, finish('recesses', 0x202c38, .25, .54, .009));
    const warm = new Members(g, finish('fin returns', 0xf3cb93, .09, .36, 1.3104));
    const dim = new Members(g, finish('balcony returns', 0xf3d2a2, .09, .36, .5712));
    const wash = new Members(g, finish('coping returns', 0xf3bf75, .09, .36, .7168));

    const edges = plan.slice(0, 5).map((a, i) => {
      const b = plan[i + 1], w = length(a, b), f = front(b, a);
      const at: Face = (u, y, d) => f(u - w / 2, y, d);
      return { at, w, count: Math.round(w / 1.62) };
    });
    for (let i = 1; i <= 4; i++) {
      const prev = edges[i - 1], next = edges[i];
      function apex(y: number, depth: number): Vec3 {
        const [x, z] = offsetPoint(plan, i, depth);
        return [x, y, z];
      }
      function turn(y: number, d: number, h: number, out: number, left: Members, right = left) {
        const a = apex(y, d), b = apex(h, out);
        left.quad(prev.at(prev.w, y, d), a, b, prev.at(prev.w, h, out));
        right.quad(a, next.at(0, y, d), next.at(0, h, out), b);
      }
      // The two external folds in bankN10 already turn the corner.
      // Close only the narrower channel between them. Follow each
      // original face's light level where a short side meets a long one.
      for (let j = 1; j <= 11; j++) {
        const y = base + pitch * j;
        const lamp = (w: number) => w > 16 && j % 3 ? warm : dim;
        turn(y - .303, .415, y - .19, .495, metal);
        turn(y - .19, .495, y + .28, .495, lamp(prev.w), lamp(next.w));
        turn(y + .28, .495, y + .306, .431, seal);
      }
      // The original wash ends below a separate folded coping. Tie
      // its end to the underside of the coping at the same depth.
      turn(roof - .81, .542, roof - .6485, .618, metal);
      turn(roof - .6485, .618, roof - .0275, .618, wash);
      turn(roof - .0275, .618, roof - .024, .531, seal);
      turn(base - .74, .46, base - .565, .47, seal);
      turn(base - .565, .47, base - .415, .47, warm);
      turn(base - .415, .47, base - .02, .46, seal);
    }
    panels.forEach((floors, side) => {
      const { at, count, w } = edges[side + 1], unit = w / count;
      floors.forEach((row, k) => {
        for (const j of row) {
          sash(at, j * unit + .156, (j + 1) * unit - .012, base + k * pitch, metal, seal);
        }
      });
    });
    for (const m of [metal, seal, warm, dim, wash]) m.flush();
    return group();
  },
};
