import { CatmullRomCurve3, CylinderGeometry, LatheGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { pair, pavement, pi, seq, wing } from './space-bund-shanghai-club-kit';
import { between, block, localFace, onFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Shanghai Club, No. 2. The first two SIADR photographs show the black
// ropes and dentils under the entrance arch, and the extra square lights
// on the concave returns between the lanterns' four higher crown lights.
// https://www.siadr.com/projectdetails/5d9f348ee4d1cc023747fd7f/
const club = 178410325;

export const waldorfEdge: ShanghaiSite = {
  key: 'waldorfEdge', ways: [], requires: [club],
  build(lots, material) {
    const [,,,, a, b] = lots.get('way/' + club)!.points;
    const { g, finish, group } = block('Shanghai Club portico and tower fittings', between(a, b, .5), lots, material);
    const f = localFace(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const nickel = finish('polished nickel', 0xd2cfc8, .71, .21, .23);
    const rope = finish('black velvet', 0x20191c, .015, .92, .074);
    const bronze = finish('aged bronze', 0x775639, .44, .41, .16);
    const iron = finish('painted steel', 0x282b2d, .43, .43, .063);
    const lens = finish('warm lens', 0xffdfa2, .051, .27, 2.29);

    // Estimate stanchion centres from the 3.046 m entrance mat. The
    // outboard ends of the ropes are out of shot. End them under the eave.
    const section = [[.02, -.006], [.154, -.006], [.154, .017], [.143, .027], [.087, .039],
      [.053, .052], [.035, .077], [.027, .105], [.025, .814], [.035, .837],
      [.035, .858], [.024, .868], [.024, .901], [.043, .908], [.043, .925], [.021, .931]];
    for (const side of pair) {
      const x = side * 1.745;
      const path = (t: number) => f(x, pavement + .885 - .298 * 4 * t * (1 - t), 1.135 + 1.91 * t);
      for (const end of [0, 1]) {
        const z = 1.135 + end * 1.91;
        g.add(new LatheGeometry(section.map(([r, y]) => new Vector2(r, y)), 16), nickel, f(x, pavement, z));
        g.add(new CylinderGeometry(.022, .029, .014, 16), nickel, f(x, pavement + .931, z));
        const toward = (t: number) => path(end ? 1 - t : t);
        g.beam(toward(0), toward(.046), .031, nickel, .031, true);
        g.beam(toward(.035), toward(.109), .055, nickel, .055, true);
      }
      const cord = new CatmullRomCurve3(seq(15).map(i => new Vector3(...path(.093 + i * .814 / 14))));
      g.add(new TubeGeometry(cord, 20, .023, 9), rope);
    }

    // Beaded transom over the glazed doors. Stop short of both jambs,
    // between the existing horizontal bronze strip and the fanlight.
    panel(g, f, [3.039, .084, .075], [0, 3.489, -2.327], iron);
    for (const side of pair) {
      panel(g, f, [3.045, .023, .083], [0, 3.489 + side * .048, -2.319], bronze);
    }
    for (const i of seq(41)) {
      panel(g, f, [.045, .057, .049], [(i - 20) * .073, 3.489, -2.283], bronze);
    }

    // Keep the lights on the arch crowns. These two lower heads on each
    // tower sit on the street-facing diagonals of the 29.43 m moulding.
    const diagonal = Math.SQRT1_2;
    for (const side of pair) for (const corner of pair) {
      const mount: Face = (u, y, d = 0) => f(
        side * wing + corner * 1.664 + (u + corner * d) * diagonal,
        29.43 + y, -3.727 + 1.664 + (d - corner * u) * diagonal);
      panel(g, mount, [.309, .046, .118], [0, .013, -.018], iron);
      for (const s of pair) {
        panel(g, mount, [.034, 1.064, .045], [s * .127, .543, -.021], iron);
        panel(g, mount, [.065, .097, .071], [s * .127, .079, -.021], bronze);
      }
      panel(g, mount, [.292, .031, .043], [0, .466, -.021], iron);
      const c = Math.cos(.54), s = Math.sin(.54);
      const aim: Face = (u, y, d = 0) => mount(u, 1.079 + c * y + s * d, -.02 - s * y + c * d);
      panel(g, aim, [.374, .137, .287], [0, 0, 0], iron);
      panel(g, aim, [.324, .026, .231], [0, .074, 0], lens);
      for (const i of seq(6)) {
        panel(g, aim, [.021, .044, .245], [(i - 2.5) * .052, -.087, 0], iron);
      }
      onFace(g, mount, new CylinderGeometry(.031, .031, .399, 8)
        .rotateZ(pi / 2).translate(0, 1.079, -.02), bronze);
    }
    return group();
  },
};
