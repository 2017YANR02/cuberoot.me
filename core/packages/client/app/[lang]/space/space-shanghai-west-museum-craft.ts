import { block, localFace, panel, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { edge } from './space-shanghai-west-museum-kit';
import { angle, apron, at, lowerDoor, origin, park, pavement, piano, soffit, wing } from './space-shanghai-west-museum-plan';

// David Chipperfield Architects, West Bund Museum, drawings 1053_06_D_PG_750
// and 1053_06_D_P1_750 (pp. 3, 5). The square supports measure about a fifth
// of a 2.5 m bay. Fit them to the built model's mullions. Shoes and joints
// are estimated from the depth between each support and the existing pane.
// https://cdn.archilovers.com/projects/afba78e3-f80c-4db0-95eb-eebd47a1a99b.pdf
export const westMuseumCraft: ShanghaiSite = {
  key: 'westMuseumCraft',
  ways: [],
  requires: [745277168],
  build(lots, material) {
    const { g, finish, group } = block('West Bund Museum window piers', origin, lots, material);
    const plaster = finish('lime plaster', 0xecece7, .036, .76, .097);
    const cap = finish('anodised shoes', 0xc4cecc, .55, .342, .077);
    const joint = finish('mullion return', 0x758088, .24, .48, .047);
    const axes = localFace(0, 0, angle);
    const row = (a: Point, b: Point) => edge(at(axes, ...a), at(axes, ...b));

    // The existing glass and capping stay in place at offset zero. A narrow
    // web connects the rear of each mullion to its independently seated pier.
    function pier(f: Face, x: number, floor: number, ceiling: number, engaged = false) {
      const base = pavement + floor, height = ceiling - floor;
      // At the straight lobby wall only the outer portion of each pier
      // projects into the terrace. Keep the shoulder room at the west end
      // and align this shallower return with the café support below.
      const reveal = engaged ? .117 : .19, depth = engaged ? .225 : .48;
      const centre = -reveal - depth / 2;
      panel(g, f, [.48, height - .055, depth], [x, base + height / 2 + .049, centre], plaster);
      panel(g, f, [.493, .118, depth + .013], [x, base + .027, centre], cap);
      panel(g, f, [.057, height - .213, reveal - .051], [x, base + height / 2, -(reveal + .074) / 2], joint);
    }

    // Look back into each gallery from its end wall. The park wing's
    // service partition already occupies the last two window axes.
    for (const { f, w, d } of wing) {
      const end = row(at(f, d, w), at(f, d, -w));
      const bays = f === park ? 10 : 11;
      const last = f === park ? 7 : bays - 1;
      for (let i = 1; i <= last; i++) pier(end.f, end.w * i / bays, piano, 14.11);
    }

    // Follow the raked café front and the two straight rows facing the
    // terrace. Stop one bay before each jamb to leave the sliding leaves,
    // handles and the full height of all three entrances clear.
    function entrance(a: Point, b: Point, left: number, right: number, bays: number,
      floor: number, ceiling: number, engaged = false) {
      const { f, w } = row(a, b);
      for (const [start, end] of [[0, left], [right, w]]) {
        const count = Math.round((end - start) * bays / w);
        for (let i = 1; i < count; i++) pier(f, start + (end - start) * i / count, floor, ceiling, engaged);
      }
    }
    entrance([-23.8, apron(-23.8) + .68], [11.5, apron(11.5) + .68], 22.099, 25.964, 15, -.019, 5.558);
    for (const [floor, ceiling] of [[0, 5.558], [piano, soffit]]) {
      entrance(lowerDoor, [11.5, -15], 9.38, 13.54, 9, floor, ceiling, true);
    }
    return group();
  },
};
