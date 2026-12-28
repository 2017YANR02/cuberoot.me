import { palaceFinish } from './space-bund-palace-finish';
import { axis } from './space-bund-palace-kit';
import { block, localFace, ribbon } from './space-shanghai-block';
import { datum, survey } from './space-shanghai-bund-palace-residence-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Palace Hotel, north entrance. The oblique view shows the overhang above
// 1906 and the frontal view gives the fillet widths relative to the digits.
// https://commons.wikimedia.org/wiki/File:Palace_Hotel_Shanghai_(2023)_-_IMG_02.jpg
// https://commons.wikimedia.org/wiki/File:Peace_Hotel_-_The_Swatch_Art_Peace_Hotel_20251127.jpg
export const peaceFinish: ShanghaiSite = {
  key: 'peaceFinish', ways: [], requires: [177998982],
  build(lots, material) {
    const { angle, project } = survey(lots);
    const [x, y, z] = project(datum[0], -.34, datum[1]);
    const [dx, , dz] = project(axis, 0);
    const door = localFace(dx - x, dz - z, angle);
    const { g, finish, group } = block('Palace Hotel 1906 cartouche', [x, z], lots, material);
    g.group.position.y = y;
    const stone = palaceFinish(finish('limestone fillets', 0xc9bba1, .025, .78, .027), 'carve');
    const recess = palaceFinish(finish('weathered coves', 0x86715b, .027, .84, .016), 'carve');

    // The original 1.103 x .509 m tablet ends at +1.0865 m. Both edges
    // return into that bed, leaving the whole gilded date visible.
    const border = (inset: number, depth: number) => {
      const a = .548 - inset, b = .251 - inset;
      return [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]]
        .map(([u, v]) => door(u, 6.13 + v, depth));
    };
    let outer = border(0, 1.079);
    for (const [inset, depth, surface] of [
      [.006, 1.111, recess], [.015, 1.12, stone], [.026, 1.12, stone],
      [.03, 1.111, stone], [.038, 1.1, recess], [.049, 1.095, recess],
      [.054, 1.102, stone], [.061, 1.102, stone], [.065, 1.079, recess],
    ] as const) {
      const inner = border(inset, depth);
      ribbon(g, inner, outer, surface);
      outer = inner;
    }

    // Fold each moulding around both ends. The upper drip spans the two
    // scrolls, the narrower foot sits between their projecting bases.
    function ledge(halfWidth: number, base: number, height: number, back: number, projection: number) {
      const run = (h: number, d: number) => {
        const level = base + h * height;
        return [door(-halfWidth, level, back), door(-halfWidth, level, d),
          door(halfWidth, level, d), door(halfWidth, level, back)];
      };
      let lower = run(0, back + .004);
      for (const [h, fraction, surface] of [
        [.15, .52, recess], [.37, .63, stone], [.49, .78, recess],
        [.57, 1, recess], [.81, 1, stone], [.91, .91, stone], [1, .042, stone],
      ] as const) {
        const upper = run(h, back + fraction * projection);
        ribbon(g, upper, lower, surface);
        lower = upper;
      }
    }
    ledge(.927, 6.516, .064, 1.142, .079);
    ledge(.544, 5.774, .079, 1.014, .129);
    return group();
  },
};
