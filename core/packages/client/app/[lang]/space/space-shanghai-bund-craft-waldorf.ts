import { CylinderGeometry, LatheGeometry, OctahedronGeometry, Vector2 } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { pair, pavement, pi, pitch, seq, shift, wing } from './space-bund-shanghai-club-kit';
import { between, block, front, length, localFace, onFace, panel, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 2, the old Shanghai Club. SIADR's first two restoration photographs
// show the inner arch joints, swagged gates, pavement fittings and pinnacles.
// https://www.siadr.com/projectdetails/5d9f348ee4d1cc023747fd7f/
// https://www.asisbiz.com/China/2-Zhongshan-Rd.html (photo 01, flag plinth)
// Profiles are estimates from the existing 3.10 m throat and lantern plinths.
const club = 178410325;

function foldedGate(street: Face, side: number): Face {
  return (u, y, d = 0) => street(side * (1.481 - d), y, -.912 + side * u);
}

export const waldorfAstoriaCraft: ShanghaiSite = {
  key: 'waldorfAstoriaCraft', ways: [], requires: [club],
  build(lots, material) {
    const { points } = lots.get('way/' + club)!;
    const a = points[4], b = points[5];
    const f = localFace(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const { g, finish, group } = block('Shanghai Club gate and pinnacles', between(a, b, .5), lots, material);
    const ivory = heritageFinish(finish('dressed limestone', 0xded8cf, .039, .78, .054), 'trim');
    const recess = heritageFinish(finish('shadow joints', 0x9c9387, .038, .84, .031), 'granite');
    const iron = finish('cast iron', 0x26282b, .54, .43, .064);
    const gilt = finish('gilded leaves', 0xe1b566, .58, .32, .63);
    const opal = finish('recessed lenses', 0xffdfa2, .051, .27, 2.29);

    // Continue the nine exterior voussoirs through the splay, stopping at
    // the fanlight. The small offset clears the 22 chords of the host arch.
    function joint(angle: number, y: number) {
      const c = Math.cos(angle), s = Math.sin(angle);
      const edge = (shift: number, inset: number) =>
        [[1.681, .003], [1.55, -.224], [1.55, -2.476]].map(([radius, z]) =>
          f((radius - inset) * c - shift * s, y + (radius - inset) * s + shift * c, z));
      const lower = edge(-.013, .009), upper = edge(.013, .009);
      ribbon(g, lower, upper, recess);
      ribbon(g, edge(-.026, -.003), lower, ivory);
      ribbon(g, upper, edge(.026, -.003), ivory);
    }
    for (let i = 1; i < 9; i++) joint(i * pi / 9, 4.098);

    for (const side of pair) {
      for (const y of [1.351, 2.129, 2.896, 3.673]) joint(side < 0 ? pi : 0, y);
      // The folded leaves bear against the jamb. Positive depth faces the
      // passage on both sides, keeping the two central door leaves clear.
      const gate = foldedGate(f, side);
      const swag = (t: number, offset: number, d: number) =>
        gate((.494 + offset) * Math.sin(t), 3.231 - (.687 + offset) * Math.cos(t), d);
      const steps = 16;
      const angles = seq(steps + 1).map(i => pi * (i / steps - .5));
      const band = (offset: number, d: number) => angles.map(t => swag(t, offset, d));
      const spine = band(0, .078);
      ribbon(g, band(-.067, .013), spine, gilt);
      ribbon(g, spine, band(.067, .013), gilt);
      for (let i = 0; i < steps; i++) {
        const t = (angles[i] + angles[i + 1]) / 2;
        const tilt = Math.atan2(.687 * Math.sin(t), .494 * Math.cos(t)) - pi / 2;
        for (const sign of pair) {
          const leaf = new OctahedronGeometry(1).scale(.031, .083, .026);
          leaf.rotateZ(tilt + sign * Math.sign(t) * .53);
          leaf.translate((.494 + sign * .031) * Math.sin(t), 3.231 - (.687 + sign * .031) * Math.cos(t), .061);
          onFace(g, gate, leaf, gilt);
        }
      }

      // Flush rims on the strip between the entry mat and planters.
      const centre = f(side * 1.819, pavement, .395);
      const rim = [[.131, -.014], [.131, .006], [.116, .014], [.069, .014], [.064, .004]];
      g.add(new LatheGeometry(rim.map(([r, y]) => new Vector2(r, y)), 16), iron, centre);
      g.add(new CylinderGeometry(.067, .067, .014, 16), opal, f(side * 1.819, pavement + .002, .395));

      // Four square tapered stones sit outside each open lantern. Keep the
      // host balusters, spotlights and the concave corner returns exposed.
      for (const dx of pair) for (const dz of pair) {
        const x = side * wing + dx * 2.205, z = -3.727 + dz * 2.205;
        const square = (r: number, y: number) =>
          [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u, v]) => f(x + r * u, y, z + r * v));
        const rings = [[.196, 25.612], [.196, 25.776], [.142, 25.856], [.174, 25.931],
          [.083, 26.979], [.125, 27.023], [.125, 27.099], [.027, 27.145]];
        for (let i = 1; i < rings.length; i++) {
          const [r, y] = rings[i - 1], [nextR, nextY] = rings[i];
          ribbon(g, square(r, y), square(nextR, nextY), ivory);
        }
        panel(g, f, [.056, .028, .056], [x, 27.139, z], ivory);
      }
    }

    // Three shallow fields step up around the flagstaff.
    for (const i of [-1, 0, 1]) {
      const x = i * 1.034, w = i ? .921 : .752, h = i ? .74 : .898;
      const y = 22.447 + h / 2;
      panel(g, f, [w, h, .166], [x, y, -.057], ivory);
      const frame = (inset: number, depth: number) => [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
        .map(([u, v]) => f(x + u * (w / 2 - inset), y + v * (h / 2 - inset), depth));
      const crown = frame(.024, .093);
      ribbon(g, crown, frame(.003, .023), ivory);
      ribbon(g, frame(.071, .023), crown, ivory);
    }
    return group();
  },
};

// SIADR's entrance and oblique river views show the granite returns and
// inclined cowls. Keep the restored gates and the existing illuminated lenses.
// https://www.siadr.com/projectdetails/5d9f348ee4d1cc023747fd7f/
export const waldorf26: ShanghaiSite = {
  key: 'waldorf26', ways: [], requires: [club],
  build(lots, material) {
    const [,,,, a, b] = lots.get('way/' + club)!.points;
    const { g, finish, group, outline } = block('Shanghai Club portal and cornice', between(a, b, .5), lots, material);
    const [nw,,, corner, se, ne] = outline(club);
    const street = front(ne, se);
    const granite = heritageFinish(finish('plinth granite', 0xaf9981, .048, .73, .047), 'granite');
    const iron = finish('cast iron', 0x26282b, .54, .43, .064);

    const collar = [[.011, 1.259], [.029, 1.534], [.043, 1.558],
      [.043, 1.598], [.029, 1.619], [.011, 1.894]].map(([r, y]) => new Vector2(r, y));
    for (const side of pair) {
      // The plinth steps back into the 3.10 m opening. Keep its toe behind
      // the clipped bays and stop the return at the first gate hinge.
      const course = (y: number, inset: number) => {
        const edge = [
          [3.054, -.028], [3.054, .148 - inset], [1.684 + inset * .17, .148 - inset],
          [1.573 + inset * .73, .071 - inset * .47],
          [1.537 + inset * .31, -.192], [1.607, -.203],
        ].map(([x, d]) => street(side * x, y, d));
        return side > 0 ? edge : edge.reverse();
      };
      const profile = [[pavement - .012, 0], [.274, 0], [.297, .011], [.486, .011],
        [.501, .022], [.517, .011], [.616, .011], [.67, .055], [.707, .092],
        [.744, .092], [.774, .158]];
      const rings = profile.map(([y, inset]) => course(y, inset));
      for (let i = 1; i < rings.length; i++) ribbon(g, rings[i - 1], rings[i], granite);

      // Use the seven clear divisions of the folded leaves. The waist rail
      // has a row of small ovals and the pickets swell into turned collars.
      const gate = foldedGate(street, side);
      const gap = 1.365 / 7;
      for (let i = -3; i <= 3; i++) {
        const oval = (rx: number, ry: number, d: number) => seq(13).map(j => {
          const a = j * pi / 6;
          return gate(i * gap + rx * Math.cos(a), .901 + ry * Math.sin(a), d);
        });
        const crest = oval(.082, .087, .058);
        ribbon(g, oval(.061, .059, .024), crest, iron);
        ribbon(g, crest, oval(.094, .101, .017), iron);
        if (i < 3) g.add(new LatheGeometry(collar, 5), iron, gate((i + .5) * gap, 0, .008));
      }
    }

    // Five fields immediately under the transom dentils. The two leaves
    // open behind this fixed apron, with 2.24 m clear over the landing.
    panel(g, street, [3.043, .171, .124], [0, 3.341, -2.352], iron);
    for (const i of [-2, -1, 0, 1, 2]) {
      const x = Math.abs(i) === 2 ? Math.sign(i) * 1.275 : i * .843;
      const w = i === 0 ? 1.309 : Math.abs(i) === 1 ? .323 : .464;
      const frame = (inset: number, d: number) => [[-1,-1], [1,-1], [1,1], [-1,1], [-1,-1]]
        .map(([u, v]) => street(x + u * (w / 2 - inset), 3.341 + v * (.075 - inset), d));
      const bead = frame(.012, -2.265);
      ribbon(g, frame(.029, -2.295), bead, iron);
      ribbon(g, bead, frame(0, -2.295), iron);
    }

    // Slope the open rim towards the masonry. The inner lip clears each
    // 289 x 158 mm lens. Only the existing light supplies the night wash.
    function cowl(face: Face, x: number, y: number, z: number) {
      const mount: Face = (u, h, d = 0) => face(x + u, y + h, z + d);
      const rim = (w: number, back: number, nose: number, h: number, slope: number) =>
        [[w, -back], [w, nose - .029], [w - .029, nose], [.029 - w, nose],
          [-w, nose - .029], [-w, -back], [w, -back]].map(([u, d]) => mount(u, h + slope * d, d));
      const outer = rim(.197, .128, .145, .194, .53);
      const inner = rim(.161, .093, .099, .183, .53);
      const foot = rim(.182, .116, .124, .039, 0);
      const socket = rim(.165, .096, .095, .074, 0);
      ribbon(g, foot, outer, iron);
      ribbon(g, outer, inner, iron);
      ribbon(g, inner, socket, iron);
      ribbon(g, socket, foot, iron);
      const pivot = new CylinderGeometry(.036, .036, .432, 6).rotateZ(pi / 2);
      onFace(g, mount, pivot.translate(0, .088, -.013), iron);
    }
    for (let i = -2; i <= 2; i++) cowl(street, i * pitch, 19.281, .271);
    // Use the same mitred side returns as the original attic gables.
    const half = length(se, ne) / 2, width = half - 11.02;
    for (const side of pair) {
      const bay = shift(street, side * (half - width / 2));
      const lane = side > 0 ? front(between(ne, nw, width / length(ne, nw)), ne)
        : front(se, between(se, corner, width / length(se, corner)));
      for (const sign of pair) {
        cowl(bay, sign * 2.691, 19.291, .376);
        cowl(lane, sign * 2.691, 19.291, .376);
      }
    }
    return group();
  },
};
