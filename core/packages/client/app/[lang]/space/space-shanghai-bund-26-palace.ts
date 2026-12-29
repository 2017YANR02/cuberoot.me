import { palaceFinish } from './space-bund-palace-finish';
import { axis } from './space-bund-palace-kit';
import { datum, survey } from './space-shanghai-bund-palace-residence-plan';
import { block, localFace, ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Bund 19, western attic and Nanjing Road portico. Keep the slate, brick
// gables and all fourteen openings in space-bund-palace-roof.ts.
// https://commons.wikimedia.org/wiki/File:Peace_Hotel_-_The_Swatch_Art_Peace_Hotel_20251127.jpg
export const palace26: ShanghaiSite = {
  key: 'palace26', ways: [], requires: [177998982],
  build(lots, material) {
    const { angle, project } = survey(lots);
    const [x, y, z] = project(datum[0], -.34, datum[1]);
    const { g, finish, group } = block('Palace Hotel eaves and carved entrance', [x, z], lots, material);
    g.group.position.y = y;
    const terra = palaceFinish(finish('rubbed terracotta', 0xae6d56, .026, .81, .023), 'terra');
    const copper = palaceFinish(finish('folded copper', 0x357f7b, .271, .537, .075), 'verdigris');
    const [dx, , dz] = project(axis, 0, 0);
    const centre = localFace(dx - x, dz - z, angle);

    // The roof is 77 to 89 mm above the brickwork. Bridge to the back
    // of the projecting verge at +72 mm, then fold under both side eaves.
    const head = 30.132, half = .561;
    for (const side of [-1, 1]) {
      for (const u of [41.744, 45.022, 49.032, 53.016, 57.541, 62.201, 66.841]) {
        const [cx, , cz] = project(u, 0, -8.51 + side * (8.654 - .868));
        const face = localFace(cx - x, cz - z, angle + (side < 0 ? Math.PI : 0));
        const verge = (h: number, d: number) => [
          face(-half, head + h, d), face(0, head + .439 + h, d), face(half, head + h, d),
        ];
        const heel = verge(.012, .009);
        ribbon(g, heel, verge(-.011, -.008), terra);
        ribbon(g, verge(-.005, .102), heel, terra);
        for (const hand of [-1, 1]) {
          const eave = (d: number) => [
            face(hand * .55, head - .014, d), face(hand * .572, head + .041, d),
            face(hand * .646, head - .017, d), face(hand * .7, head - .051, d),
            face(hand * .7, head - .035, d),
          ];
          const a = eave(.103), b = eave(-3.28);
          if (hand > 0) ribbon(g, a, b, terra);
          else ribbon(g, b, a, terra);
        }
      }

      // The central saddle has a single-sided copper skin. Close its
      // 206 mm overhang under the standing seams, including both end cuts.
      const edge = (u: number, h: number, d: number) => centre(side * u, h, d);
      const bed = [[4.822, 31.89], [4.929, 31.89], [5.01, 31.847], [5.036, 31.847]];
      const underside = (d: number) => bed.map(([u, h]) => edge(u, h, d));
      const cap = (d: number) => bed.map(([u]) => edge(u, 34.466 - 2.54 * u / 5.036, d));
      const front = .192, back = -20.63;
      for (const d of [front, back]) {
        const a = cap(d), b = underside(d);
        if ((d === front) === (side > 0)) ribbon(g, a, b, copper);
        else ribbon(g, b, a, copper);
      }
      const fold = (d: number) => [...underside(d), edge(5.036, 31.926, d)];
      if (side > 0) ribbon(g, fold(front), fold(back), copper);
      else ribbon(g, fold(back), fold(front), copper);
    }
    // The narrow lights flank Nanjing Road 23. Leave the existing granite
    // wedges and both impost blocks visible. Radii follow mainEntrance().
    // https://commons.wikimedia.org/wiki/File:Palace_Hotel_Shanghai_(2023)_-_IMG_02.jpg
    const stone = palaceFinish(finish('carved limestone', 0xb7a88f, .025, .811, .029), 'carve');
    for (const hand of [-1, 1]) {
      const at = hand * 3.374;
      const jamb = (r: number, d: number) => [
        centre(at + r, .753, d),
        ...Array.from({ length: 13 }, (_, i) => {
          const a = Math.PI * i / 12;
          return centre(at + r * Math.cos(a), 2.695 + r * Math.sin(a), d);
        }),
        centre(at - r, .753, d),
      ];
      let inner = jamb(.347, .078);
      for (const [radius, d] of [
        [.354, .098], [.368, .111], [.382, .111], [.39, .093],
        [.433, .093], [.441, .108], [.457, .108], [.466, .078],
      ]) {
        const outer = jamb(radius, d);
        ribbon(g, inner, outer, stone);
        inner = outer;
      }
    }

    // Follow the two exposed leaf pairs on each 623 mm deep corbel.
    // The next pair is buried in the cap. End the arrises at its soffit.
    for (const u of [-4.684, -2.199, 2.199, 4.684]) {
      for (const hand of [-1, 1]) {
        for (const y of [4.269, 4.371]) {
          const leaf = (offset: number, lo: number, hi: number, depth: number) => {
            const at = u + hand * offset;
            return [centre(at, y + lo, .62), centre(at, y + lo * .4 + hi * .6, depth),
              centre(at, y + hi, .62)];
          };
          let section = leaf(.017, .003, .018, .622);
          for (const [offset, low, high, depth] of [
            [.045, .016, .079, .661], [.093, .052, .112, .667],
            [.138, .082, .137, .651], [.154, .123, .149, .621],
          ]) {
            const next = leaf(offset, low, high, depth);
            if (hand > 0) ribbon(g, section, next, stone);
            else ribbon(g, next, section, stone);
            section = next;
          }
        }
      }
      // Tie the pendant's original flat centre to the stone foot.
      const boss = (r: number, d: number, relief = 0) => Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * i / 6, radius = r + (i % 2 ? -relief : relief);
        return centre(u + radius * Math.cos(a), 1.96 + radius * 1.06 * Math.sin(a), d);
      });
      const rim = boss(.067, .361, .003), petal = boss(.054, .379, .007);
      ribbon(g, rim, boss(.079, .302), stone);
      ribbon(g, petal, rim, stone);
      ribbon(g, boss(.032, .365, .003), petal, stone);
    }
    return group();
  },
};
