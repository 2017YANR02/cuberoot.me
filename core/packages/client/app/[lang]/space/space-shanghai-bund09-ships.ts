import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import type { Exhibition } from './space-shanghai-bund09-kit';

// Work in one shipyard frame and fit the same construction dimensions to
// the smaller display cases. Keep the parent transform rigid at export.
function shipyard(k: Exhibition, scale: number) {
  type Tools = Pick<Exhibition, 'add' | 'trim' | 'disc' | 'turn' | 'place' | 'ball' | 'rail' | 'rod' | 'strip' | 'm'>;
  const point = ([x, y, z]: Vec3): Vec3 => [x * scale, y * scale, z * scale];
  const tools: Tools = {
    m: k.m,
    add: (m, geo, x = 0, y = 0, z = 0) => k.add(m, geo.scale(scale, scale, scale), ...point([x, y, z])),
    trim: (m, x, y, z, w, h, d) => k.trim(m, ...point([x, y, z]), ...point([w, h, d])),
    disc: (m, x, y, z, r, h, d = r, top, n) => k.disc(m, ...point([x, y, z]), r * scale, h * scale, d * scale, top, n),
    turn: (m, x, y, z, profile, aspect, n, sweep, from) => k.turn(m, ...point([x, y, z]),
      profile.map(([r, h]) => [r * scale, h * scale]), aspect, n, sweep, from),
    place: (x, y, z, a, build) => k.place(...point([x, y, z]), a, build),
    ball: (m, x, y, z, r, h = r, d = r, n, a, b) => k.ball(m, ...point([x, y, z]), ...point([r, h, d]), n, a, b),
    rail: (m, a, b, w = .009) => k.rail(m, point(a), point(b), w * scale),
    rod: (m, a, b, w, d = w, round) => k.rod(m, point(a), point(b), w * scale, d * scale, round),
    strip: (m, n, edge) => k.strip(m, n, (u, top) => point(edge(u, top))),
  };
  return tools;
}
type Yard = ReturnType<typeof shipyard>;

// Equal station fractions keep the sheer, waterline and bulwarks aligned.
// The stem narrows to a knife edge, the counter is fuller at the stern.
function hull(k: Yard, length: number, beam: number, deck: number, modern: boolean) {
  const { m, strip } = k;
  const half = length / 2, n = 38;
  const point = (t: number, h: number, width: number, side: number): Vec3 => {
    const v = 2 * t - 1;
    const end = v > 0 ? v ** (modern ? 6 : 3.5) : Math.abs(v) ** (modern ? 9 : 4.5);
    const fullness = Math.pow(Math.max(0, 1 - end), v > 0 ? .795 : .36);
    const rock = deck * (1 - h) ** 2 * .24 * end;
    const sheer = h * h * (modern ? .016 : .042) * v ** 4;
    return [v * half * (1 - end * (1 - h) * .063),
      h * deck + rock + sheer, side * (.002 + width * (beam / 2 - .002) * fullness)];
  };
  const bands = [
    [.01, .12, m.vermilion], [.07, .51, m.vermilion], [.19, .811, m.vermilion],
    [.45, .973, m.piano], [.855, 1, modern ? m.satin : m.piano], [.896, 1, modern ? m.teal : m.piano], [1, 1, m.maple],
  ] as const;
  for (const s of both) {
    for (let j = 1; j < bands.length; j++) {
      const [low, a, mat] = bands[j - 1], [high, b] = bands[j];
      strip(mat, n, (u, top) => point(s < 0 ? 1 - u : u, top ? high : low, top ? b : a, s));
    }
    // Close the two narrow ends. Each band meets the keel and its neighbour.
    strip(m.piano, bands.length - 1, (u, far) => {
      const [h, width] = bands[Math.round(u * (bands.length - 1))];
      return point(s < 0 ? 0 : 1, h, width, far ? s : -s);
    });
  }
  strip(m.vermilion, n, (u, top) => point(u, .01, .12, top ? 1 : -1));
  strip(modern ? m.teal : m.maple, n, (u, top) => point(u, 1, 1, top ? -1 : 1));
  return point;
}

// The 1856 ADEN sold to Shanghai in 1872 measured 78.49 by 9.08 metres.
// Start at 1:25, then scale to 1:32 for the gallery case.
// The detailing follows museum models, not a surviving shipyard lines plan.
function aden(k: Yard) {
  const { m, trim, place, disc, ball, rail, strip } = k;
  const length = 78.49 / 25, beam = 9.08 / 25, deck = .238;
  const station = hull(k, length, beam, deck, false);
  for (const s of both) {
    // Fine rails seen against the pale marble floor through the vitrine.
    const edge = (u: number, height: number) => {
      const [x, y, z] = station(.036 + .928 * u, 1, .97, s);
      return [x, y + height, z] as Vec3;
    };
    for (const h of [.029, .058]) strip(m.gold, 40, (u, b) =>
      edge(s > 0 ? u : 1 - u, h + (b ? .004 : 0)));
    for (let i = 0; i <= 26; i++) rail(m.gold, edge(i / 26, -.002), edge(i / 26, .061), .005);
    // Portholes are on the sheer, not on the flat side of a box.
    for (let i = 0; i < 26; i++) {
      const t = .094 + i * .0314;
      const [x, y, z] = station(t, .727, .999, s);
      const geo = new THREE.CircleGeometry(.0124, 8).rotateY(s < 0 ? pi : 0);
      k.add(m.gold, geo, x, y, z + s * .0028);
      k.add(m.blue, new THREE.CircleGeometry(.009, 8).rotateY(s < 0 ? pi : 0), x, y, z + s * .0033);
    }
    for (const [x, w] of [[-.849, .379], [.78, .311]]) {
      // Stepped covers over the holds and transverse timber battens.
      trim(m.walnut, x, .267, .061 * s, w, .042, .093);
      for (let j = -3; j <= 3; j++) trim(m.maple, x + j * w / 7.5, .291, .061 * s, .009, .01, .09);
    }
    // Two davits at each boat, paired rowlocks and longitudinal benches.
    for (const x of [-.317, .213]) {
      const z = s * .166;
      ball(m.satin, x, .432, z, .163, .035, .042, 10);
      ball(m.maple, x, .448, z, .146, .023, .033, 9);
      for (const q of both) {
        const u = x + q * .116;
        rail(m.satin, [u, .319, s * .122], [u, .527, s * .139], .011);
        rail(m.satin, [u, .527, s * .139], [u, .53, s * .176], .01);
        rail(m.bronze, [u, .53, s * .172], [u, .45, z], .004);
        trim(m.walnut, x + .047 * q, .472, z, .025, .008, .069);
      }
    }
  }
  trim(m.satin, -.015, .315, 0, 1.12, .157, .229);
  trim(m.walnut, -.015, .399, 0, 1.184, .017, .287);
  trim(m.maple, -.015, .412, 0, 1.142, .009, .275);
  trim(m.satin, .441, .477, 0, .197, .127, .237);
  trim(m.walnut, .443, .548, 0, .24, .019, .275);
  trim(m.walnut, -1.221, .316, 0, .347, .119, .19);
  trim(m.maple, -1.221, .384, 0, .386, .022, .224);
  for (const s of both) {
    for (let i = 0; i < 13; i++) trim(m.blue, -.518 + .084 * i, .345, s * .116, .047, .054, .006);
    for (const x of [.384, .439, .494]) trim(m.blue, x, .505, .12 * s, .039, .044, .006);
    for (let i = -2; i <= 2; i++) trim(m.satin, -1.219 + .06 * i, .336, .097 * s, .033, .044, .009);
    trim(m.satin, .382, .416, .17 * s, .161, .014, .099);
    for (const x of [.347, .433]) rail(m.satin, [x, .247, s * .147], [x, .409, s * .202], .009);
    rail(m.walnut, [.287, .42, .17 * s], [.098, .242, .168 * s], .018);
    for (let i = 0; i < 7; i++) trim(m.satin, .122 + i * .024, .262 + i * .0226, .165 * s, .013, .008, .037);
  }
  for (const x of [-.229, .121]) {
    // Steam uptakes taper slightly, with black caps and hollow mouths.
    k.turn(m.piano, x, .407, 0, [[.06, 0], [.057, .028], [.045, .244]], 1, 14);
    disc(m.gold, x, .55, 0, .053, .012);
    disc(m.gold, x, .587, 0, .051, .008);
    k.turn(m.piano, x, .407, 0, [[.045, .244], [.046, .278], [.052, .28], [.05, .29], [.036, .29], [.036, .252]], 1, 14);
    disc(m.piano, x, .664, 0, .0361, .007);
    for (const s of both) for (const q of both)
      rail(m.bronze, [x, .622, .045 * s], [x + q * .128, .418, .13 * s], .0045);
  }
  // The foremast and aft mast rake back slightly. Shrouds reach the
  // chainplates on the gunwale. Stays terminate on the deck.
  for (const [x, top] of [[-.888, 1.126], [.857, 1.179]]) {
    const tip: Vec3 = [x - .045, top, 0];
    k.rod(m.walnut, [x, .269, 0], tip, .024);
    disc(m.gold, x - .045, top, 0, .018, .012);
    const cross = (h: number) => x - .045 * (h - .269) / (top - .269);
    for (const [fraction, half] of [[.67, .223], [.817, .167]]) {
      const h = fraction * top;
      rail(m.maple, [cross(h), h, -half], [cross(h), h, half], .014);
      for (const s of both) {
        rail(m.bronze, [cross(h), h, s * half], tip, .0033);
        rail(m.bronze, [cross(h), h, s * half], [x + .117, .294, s * .141], .0037);
      }
    }
    disc(m.walnut, cross(.703), .703, 0, .041, .022);
    for (const s of both) {
      for (const step of [-.086, 0, .086]) rail(m.bronze, [x + step, .257, .143 * s], [cross(.786), .786, 0], .0048);
      for (let i = 1; i < 8; i++) {
        const t = .072 * i, y = .257 + .529 * t, z = .143 * s * (1 - t);
        rail(m.bronze, [cross(y) - .085 * (1 - t), y, z], [cross(y) + .085 * (1 - t), y, z], .0035);
      }
    }
  }
  rail(m.bronze, [-.933, 1.126, 0], [.812, 1.179, 0], .004);
  for (const h of [1.179, .893]) rail(m.bronze, [1.471, .306, 0], [.812, h, 0], .0046);
  rail(m.bronze, [-.933, 1.126, 0], [-1.522, .283, 0], .0046);
  rail(m.gold, [-1.479, .257, 0], [-1.516, .59, 0], .013);
  // Thin double-sided silk pennant. Offset the return by 1.5 mm.
  for (const s of both) strip(m.straw, 9, (u, high) => {
    const t = s < 0 ? u : 1 - u;
    return [-1.508 - .13 * t, .579 - .013 * t - (high ? .063 * (1 - t * .95) : 0),
      .013 * Math.sin(7.1 * t) + s * .00075];
  });
  place(-1.492, .066, 0, pi / 2, () => {
    k.rod(m.gold, [0, 0, -.038], [0, 0, .064], .026);
    for (let i = 0; i < 3; i++) {
      const a = i * pi * 2 / 3;
      ball(m.gold, .031 * Math.cos(a), .031 * Math.sin(a), .054, .036, .014, .008, 7, .44, a);
    }
  });
  trim(m.vermilion, -1.55, .083, 0, .048, .144, .009);
}

// Promenade showcases in the two large arches. Merchant fleets are
// represented by a bulk carrier and a tanker, not claimed as named hulls.
function modernVessel(k: Yard, tanker: boolean) {
  const { m, trim, rail, disc } = k;
  const base = .217;
  const edge = hull(k, 2.742, .432, base, true);
  const mat = tanker ? m.vermilion : m.blue;
  for (let i = 0; i < 5; i++) {
    const w = .269 - i * .012, y = base + .047 + .088 * i;
    trim(m.satin, -1.029, y, 0, w, .087, .255);
    trim(m.washed, -1.028, y + .043, 0, w + .012, .013, .29);
    for (const s of both) for (let j = -1; j <= 1; j++)
      trim(m.blue, -1.03 + j * .054, y + .015, .13 * s, .029, .03, .009);
  }
  trim(m.blue, -1.029, .697, 0, .219, .071, .382);
  trim(m.satin, -1.03, .739, 0, .26, .024, .393);
  trim(mat, -1.219, .478, 0, .109, .45, .128);
  trim(m.piano, -1.222, .704, 0, .119, .046, .129);
  disc(m.satin, -1.03, .808, 0, .014, .127);
  trim(m.satin, -1.03, .853, 0, .074, .008, .01);
  for (const s of both) {
    const run = (t: number, h: number): Vec3 => {
      const [x, y, z] = edge(.052 + t * .873, 1, .963, s);
      return [x, y + h, z];
    };
    for (let i = 0; i < 13; i++) rail(m.satin, run(i / 12, 0), run(i / 12, .041), .005);
    k.strip(m.satin, 24, (u, b) => run(s < 0 ? 1 - u : u, .037 + (b ? .006 : 0)));
  }
  for (let i = 0; i < 6; i++) {
    const x = -.666 + i * .314;
    if (tanker) {
      for (const s of both) {
        disc(m.satin, x, .252, s * .107, .053, .066, .057, 1, 8);
        trim(m.blue, x, .295, s * .107, .109, .017, .03);
        rail(m.silver, [x, .304, s * .11], [x, .32, 0], .015);
      }
      trim(mat, x, .26, 0, .018, .093, .122);
    } else {
      trim(m.walnut, x, .25, 0, .271, .074, .303);
      trim(m.vermilion, x, .294, 0, .282, .023, .318);
      for (let j = 0; j < 5; j++) trim(m.brick, x - .101 + j * .051, .308, 0, .011, .007, .303);
      if (i % 2 === 0) {
        disc(m.straw, x + .159, .359, 0, .023, .282, .023, 1, 9);
        rail(m.straw, [x + .159, .486, 0], [x + .392, .609, 0], .028);
        rail(m.bronze, [x + .159, .506, 0], [x + .393, .61, 0], .006);
        rail(m.bronze, [x + .392, .609, 0], [x + .392, .41, 0], .0045);
      }
    }
  }
  if (tanker) {
    for (const z of [-.038, 0, .038]) rail(m.silver, [-.825, .316, z], [1.036, .316, z], .017);
    trim(m.satin, .033, .346, 0, 1.634, .022, .086);
  }
  trim(mat, 1.092, .25, 0, .321, .051, .177);
  disc(m.satin, 1.195, .392, 0, .011, .24);
  trim(m.satin, 1.195, .485, 0, .009, .011, .071);
}

function adenVitrine(k: Exhibition) {
  const { m, pane, place, trim, disc, add } = k;
  const w = 3.676, d = 1.396, top = 2.713;
  trim(m.piano, 0, .084, 0, w, .168, d);
  trim(m.wenge, 0, .147, 0, w + .011, .031, d + .011);
  trim(m.shale, 0, .424, 0, w - .095, .537, d - .081);
  // The display desk has a narrow flat centre and sloping blue shoulders
  // for the medals and labels on each long side.
  place(0, 0, 0, pi / 2, () => {
    k.relief(m.blue, [[-.654, .687], [-.248, .965], [.248, .965], [.654, .687]], w - .092, -(w - .092) / 2);
  });
  const tilt = -Math.atan2(.406, .278);
  for (const s of both) {
    place(0, 0, 0, s > 0 ? 0 : pi, () => {
      const location = (x: number, fraction: number, lift: number): Vec3 =>
        [x, .687 + .278 * fraction + lift * .825, .654 - .406 * fraction + lift * .565];
      for (const [i, r] of [.049, .059, .067].entries()) {
        const x = -1.512 + i * .19;
        add(m.gold, new THREE.CircleGeometry(r, 16).rotateX(tilt), ...location(x, .574, .005));
        add(m.silver, new THREE.CircleGeometry(r - .009, 16).rotateX(tilt), ...location(x, .574, .007));
        add(m.washed, new THREE.RingGeometry(r * .5, r * .65, 12).rotateX(tilt), ...location(x, .574, .01));
      }
      for (const [i, x] of [-.856, -.593, -.304, 0, .396, .743, 1.001, 1.199, 1.378, 1.575].entries()) {
        const size = i === 3 ? .189 : i === 4 ? .143 : .063;
        add(m.satin, new THREE.PlaneGeometry(size, size * 1.16).rotateX(tilt), ...location(x, .577, .005));
        add(i % 3 ? m.salmon : m.blue,
          new THREE.PlaneGeometry(size * .632, size * .589).rotateX(tilt), ...location(x, .577, .007));
      }
      for (const [i, x] of [-1.346, -.853, -.571, -.28, .014, .412, .738, 1.298].entries()) {
        add(m.satin, new THREE.PlaneGeometry(.217, .058).rotateX(tilt), ...location(x, .204, .004));
        if (i === 4 || i === 5) {
          k.lettering(m.blue, i === 4 ? 'ADEN' : '1872', ...location(x, .204, .007), .139, .028, tilt);
        }
      }
      for (const t of both) {
        pane(t * (w / 4 - .009), (top + .151) / 2, d / 2 - .009, w / 2 - .019, top - .151);
        trim(m.piano, t * (w / 2 - .018), (top + .151) / 2, d / 2 - .009, .011, top - .149, .011);
      }
      trim(m.shale, 0, (top + .151) / 2, d / 2 - .01, .004, top - .151, .004);
      trim(m.glow, 0, top - .012, .399, 3.297, .019, .031);
    });
    place(s * (w / 2 - .014), 0, 0, pi / 2, () => pane(0, (top + .15) / 2, 0, d - .025, top - .15));
  }
  for (const x of [-.636, 0, .636]) {
    disc(m.gold, x, .998, 0, .019, .072);
    disc(m.bronze, x, .972, 0, .042, .014);
  }
  trim(m.piano, 0, top + .095, 0, w, .19, d);
  trim(m.shale, 0, top + .021, 0, w + .006, .027, d + .006);
  place(0, 1.021, 0, 0, () => aden(shipyard(k, 25 / 32)));
}

export function ships(k: Exhibition) {
  const { m, place, trim, disc, casework } = k;
  place(-3.871, 0, -7.343, pi / 2, () => adenVitrine(k));
  for (const s of both) {
    for (const [u, factor] of [[3.769, .702], [8.037, 1]]) {
      place(u * s, 0, -.82, pi, () => {
        const w = 3.091 * factor, top = .979 + .919 * factor;
        casework(w, .658, .827, top, m.shale);
        trim(m.blue, 0, .845, 0, w - .111, .033, .587);
        trim(m.bronze, -.39 * w, top - .112, .332, .243, .113, .009);
        for (const t of both) {
          disc(m.gold, t * .723 * factor, .896, 0, .019, .078);
          disc(m.gold, t * .723 * factor, .87, 0, .032, .017);
        }
        place(0, .921, 0, s > 0 ? pi : 0, () => modernVessel(shipyard(k, factor), (s > 0) === (factor === 1)));
      });
    }
  }
}
