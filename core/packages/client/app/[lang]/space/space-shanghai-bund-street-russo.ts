import { pivot, rounded, signKit } from './space-bund-avenues-signs-kit';
import { both } from './space-bund-russo-kit';
import { between, block, front, panel, ribbon, type Face } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The May 2025 photograph shows a wall plate across the setback north of
// the entrance, distinct from the freestanding Jiujiang Road sign.
// https://commons.wikimedia.org/wiki/File:Former_Russo-Chinese_Bank_Building,_Shanghai_20250501.jpg
// https://sghexport.shobserver.com/html/toutiao/2022/03/05/675696.html
const bank = 178405875;

export const russoStreet: ShanghaiSite = {
  key: 'russoStreet', ways: [], requires: [bank],
  build(lots, material, font) {
    const [,, south, north] = lots.get('way/' + bank)!.points;
    const { g, finish, group, outline } = block('Bund 15 wall sign and lintel lights',
      between(south, north, .5), lots, material);
    g.group.position.y = -.44;
    const [,, se, ne] = outline(bank);
    const street = front(ne, se);
    const { plate, box, ink, print, alloy, white, blue, rubber } = signKit(g, finish, font);
    const lens = finish('warm diffusers', 0xffdf9c, .087, .37, 2.7);

    // Size and position from the 34.69 m frontage. The bank projects
    // 236 mm at the centre, so only the north bracket needs a long return.
    const sign = pivot(street, 8.88, 3.25, .292);
    for (const s of both) {
      const depth = s < 0 ? .038 : .274;
      box(sign, [.08, .391, depth], [s * .743, 0, -.015 - depth / 2], alloy);
    }
    plate(sign, [1.88, .55, .038], .033, [0, 0, 0], alloy);
    ink(sign, rounded(1.869, .539, .028), [0, 0, .021], white);
    ink(sign, rounded(1.865, .362, .026, 0), [0, .087, .024], blue);
    print(sign, signs.bundZhongshan, 1.207, .223, [0, .093, .029], white);
    print(sign, 'Zhongshan Rd. (E-1)', 1.139, .097, [0, -.178, .026], rubber);
    for (const [x, name, number, direction] of [
      [-.762, '南', '14', 'S'], [.762, '北', '15', 'N'],
    ] as const) {
      print(sign, name, .132, .123, [x, .172, .029], white);
      print(sign, number, .16, .098, [x, .007, .029], white);
      print(sign, direction, .116, .102, [x, -.175, .026], rubber);
    }

    // Narrow channels below the English lettering and on the two outer
    // ledges. The lenses tip back towards the masonry. Sections and light
    // output are visual estimates. The existing model owns the ground lamps.
    for (const s of both) {
      // Keep the smaller middle channels below the sightline from the
      // projecting lip to the bottom of the gilt English capitals.
      for (const [x, ledge, out, width, scale] of [
        [.847, 4.318, .797, 1.597, .5], [2.816, 4.3215, 1.063, 1.808, 1],
      ]) {
        const bar: Face = (u, y, d = 0) => street(s * x + u, ledge + scale * y, out + scale * d);
        panel(g, bar, [width - .044, .044, .123], [0, .032, 0], alloy);
        panel(g, bar, [width - .048, .022, .033], [0, .061, .046], rubber);
        for (const end of both) {
          panel(g, bar, [.028, .072, .13], [end * (width / 2 - .014), .042, 0], alloy);
          panel(g, bar, [.074, .027, .113], [end * width * .375, .003, 0], rubber);
        }
        const edge = (y: number, d: number) => both.map(dir => bar(dir * (width / 2 - .03), y, d));
        ribbon(g, edge(.053, -.052), edge(.072, .033), lens);
      }
      // A small square fitting on the inner side of each address block
      // faces across the lower lettering. Keep the number itself exposed.
      box(street, [.026, .138, .122], [s * 2.081, 3.478, .695], alloy);
      const fitting = pivot(street, s * 2.046, 3.478, .702, s * .73);
      box(fitting, [.091, .091, .099], [0, 0, 0], alloy);
      box(fitting, [.069, .069, .013], [0, 0, .052], white);
    }
    return group();
  },
};
