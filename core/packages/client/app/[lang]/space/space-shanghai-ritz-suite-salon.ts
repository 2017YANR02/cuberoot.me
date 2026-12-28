import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { trim, textile, readingLamp, pendant, flowers, lounge, bathroom } from './space-shanghai-ritz-suite-kit';

function chair(k: Studio, sofa = false) {
  const { m, box, rod, strip, tube } = k;
  const w = sofa ? 2.27 : .84;
  const frame = w / 2 - .055;
  const { cushion } = furniture(k);
  for (const s of both) for (const d of both) {
    rod(m.wenge, [s * (frame - .097), .012, .366 * d], [s * (frame - .123), .23, .274 * d], .046, .053, false);
    trim(k, m.gold, s * (frame - .097), .012, .366 * d, .049, .023, .057);
  }
  box(m.ochre, 0, .228, -.025, w - .124, .204, .727, .078);
  const pads = sofa ? 2 : 1;
  for (let j = 0; j < pads; ++j) {
    const wide = (w - .18) / pads, p = (j - (pads - 1) / 2) * wide;
    box(m.grey, p, .38, .039, wide - .009, .139, .703, .067);
    cushion(m.ochre, p, .619, -.284, wide + .034, .539, .206, -.162, .016, 12);
    // Parallel stepped cream stitching on the champagne seat.
    for (let row = 0; row < 6; ++row) {
      const z = -.142 + row * .084;
      strip(m.linen, 16, (u, top) => [
        p + (u - .5) * (wide - .09), .451,
        z + (top ? 0 : .013) + .022 * Math.cos(u * 8 * pi + pi * (row % 2))]);
    }
    if (sofa || j === 0) {
      const side = j === 0 ? -1 : 1;
      cushion(sofa ? (j ? m.olive : m.cabernet) : m.linen, p + side * (sofa ? .206 : 0),
        .611, -.107, sofa ? .442 : .411, sofa ? .437 : .293, .155, -.349, side * .133, 12);
    }
  }
  // Sweep the leather around the back and down the two scrolled arms.
  // Match the dark contrast welt on the 1930s-inspired chairs.
  for (const side of both) {
    const section = (u: number, sign: number, upper: boolean): Vec3 => {
      const front = Math.pow(u, 1.4);
      const x = frame + .014 * Math.cos(4.2 * u) + sign * .051;
      const y = upper ? .88 - .226 * Math.sin(pi * .788 * u) - .107 * u :
        .244 - .145 * Math.sin(pi * .75 * u);
      return [x * side, y, -.426 + .827 * u + (upper ? 0 : .088 * (1 - front))];
    };
    for (const sign of both)
      strip(m.ochre, 14, (u, top) => section(side * sign < 0 ? u : 1 - u, sign, top));
    textile(k, m.ochre, 14, 5, (u, v) => {
      const [x, y, z] = section(side > 0 ? 1 - u : u, v * 2 - 1, true);
      return [x, y + .017 * Math.sin(pi * v), z];
    });
    for (const v of [0, 1]) strip(m.ochre, 1, (u, top) => section(v, (u - .5) * (v ? 2 : -2) * side, top));
    tube(m.wenge, Array.from({ length: 13 }, (_, i) => section(i / 12, 1, true)), .011, 13);
    rod(m.wenge, section(1, 1, true), section(1, 1, false), .022);
  }
  box(m.ochre, 0, .543, -.36, w - .158, .669, .128, .062, -.161);
  // Bow the reverse of the chair around the sitter. This is the first
  // surface seen from the suite entry, with a leather seam on its rim.
  const curved = (u: number, v: number): Vec3 => {
    const swell = Math.sin(pi * u);
    return [frame * 2 * (.5 - u), .88 - .636 * v + .03 * swell,
      -.426 + .088 * v - .086 * swell - .012 * Math.sin(pi * v)];
  };
  textile(k, m.ochre, 16, 7, curved);
  tube(m.wenge, Array.from({ length: 15 }, (_, i) => curved(i / 14, 0)), .009, 14);
  textile(k, m.ochre, 16, 3, (u, v) => {
    const [x, y, z] = curved(1 - u, 0);
    return [x, y + .011 * Math.sin(v * pi) - .056 * v * v, z + .122 * v];
  });
}

function art(k: Studio) {
  const { m, rod } = k;
  // Two original marquetry panels with concentric gilded fans, stepped
  // piers and a muted red sun, on the wall above the settee.
  for (const s of both) k.place(.114, 1.722, 2.983 + .443 * s, -pi / 2, () => {
    trim(k, m.wenge, 0, 0, .009, .734, .913, .029);
    trim(k, m.linen, 0, 0, .028, .694, .873, .014);
    trim(k, m.bronze, 0, 0, .037, .509, .671, .009);
    trim(k, s > 0 ? m.walnut : m.cabernet, 0, 0, .043, .496, .655, .006);
    k.add(m.ochre, new THREE.CircleGeometry(.119, 20), .045 * s, .118, .049);
    for (let i = -6; i <= 6; ++i) {
      const a = i * .22;
      rod(m.gold, [0, -.084, .054], [.229 * Math.sin(a), -.078 + .321 * Math.cos(a), .054], .005, .004, false);
    }
    for (let j = -3; j <= 3; j++) {
      const h = .231 - .034 * Math.abs(j + s) + .026 * Math.cos(2 * j);
      trim(k, j % 2 ? m.washed : m.maple, .061 * j, -.305 + .5 * h, .06, .046, h, .006);
      trim(k, m.gold, .061 * j, -.307 + h, .065, .028, .029, .006);
    }
  });
}

function entertainment(k: Studio) {
  const { m, box, rod, add } = k;
  // Honey-coloured marquetry with individually scribed triangular panels.
  // A real recess between the rounded cabinet wings receives the player.
  k.place(lounge - .089, 0, 3.004, pi / 2, () => {
    box(m.washed, 0, 1.259, .009, 1.936, 2.518, .031);
    for (let j = 0; j < 5; ++j) {
      const a = -.965 + j * .386;
      for (let t = 0; t < 5; ++t) {
        const y = .034 + t * .488;
        const u = j % 2 ? .227 : .134;
        rod(m.walnut, [a, y, .027], [a + .386, y + u, .027], .005, .003, false);
        rod(m.walnut, [a + .386, y + u, .027], [a, y + .488, .027], .005, .003, false);
        rod(m.maple, [a, y + .488, .028], [a + .386, y + .488, .028], .005, .003, false);
      }
    }
    trim(k, m.bronze, 0, 1.465, .073, 1.403, .816, .092);
    trim(k, m.piano, 0, 1.465, .118, 1.386, .794, .019);
    trim(k, m.silver, 0, 1.075, .131, .077, .009, .008);
    box(m.maple, 0, .349, .241, 1.617, .602, .455, .112);
    trim(k, m.walnut, 0, .036, .222, 1.407, .072, .375);
    trim(k, m.wenge, 0, .68, .189, 1.334, .123, .355);
    for (const s of both) {
      box(m.maple, s * .533, .68, .276, .511, .152, .369, .061);
      trim(k, m.gold, s * .026, .499, .474, .029, .116, .015);
    }
    trim(k, m.bronze, 0, .295, .471, .006, .483, .006);
    box(m.maple, 0, .783, .254, 1.636, .065, .476, .031);
    box(m.piano, .017, .659, .401, .394, .051, .101, .01);
    add(m.glass, new THREE.PlaneGeometry(1.545, .415).rotateX(-pi / 2), 0, .818, .257);
    flowers(k, -.612, .819, .329, .324);
    trim(k, m.cabernet, .347, .834, .308, .249, .03, .151);
    trim(k, m.linen, .362, .858, .307, .238, .019, .148);
    trim(k, m.gold, .387, .869, .319, .111, .004, .012);
  });
  // On the bedroom side the slim case conceals the moving door leaf.
  trim(k, m.wenge, lounge + .092, 1.334, 2.964, .079, 1.287, 1.688);
  trim(k, m.bronze, lounge + .143, 1.407, 2.964, .039, .823, 1.416);
  trim(k, m.piano, lounge + .167, 1.407, 2.964, .012, .806, 1.395);
  trim(k, m.silver, lounge + .176, 1.019, 2.964, .006, .009, .078);
  box(m.maple, lounge + .193, .663, 2.961, .34, .104, 1.801, .039);
  trim(k, m.walnut, lounge + .159, .344, 2.961, .233, .549, 1.581);
  for (const s of both) trim(k, m.gold, lounge + .286, .526, 2.961 + .387 * s, .022, .01, .19);
}

function tea(k: Studio) {
  const { m, turn, disc, ring, add } = k;
  const { teaPot, teaBowl } = guestService(k);
  k.place(2.011, 0, 2.998, -pi / 2, () => {
    turn(m.ochre, 0, 0, 0, [[.434, .019], [.477, .052], [.502, .198], [.492, .37], [.466, .431]], .616, 32);
    disc(m.bronze, 0, .021, 0, .435, .042, .264, 1, 28);
    disc(m.walnut, 0, .433, 0, .496, .042, .313, 1, 32);
    add(m.glass, new THREE.CircleGeometry(.479, 32).rotateX(-pi / 2).scale(1, 1, .62), 0, .456, 0);
    ring(m.gold, 0, .46, 0, .493, .006, .304, false, 32);
    for (const side of both)
      k.tube(m.bronze, [[.476 * side, .449, -.072], [.488 * side, .492, -.067],
        [.488 * side, .493, .061], [.476 * side, .45, .072]], .006, 7);
    teaPot(.053, .458, -.088, .174);
    teaBowl(-.083, .458, .102);
    teaBowl(.141, .458, .101);
    flowers(k, -.306, .458, .013, .251);
    disc(m.satin, .295, .465, -.043, .086, .013, .089, 1, 16);
    for (let i = 0; i < 3; i++)
      k.ball(i % 2 ? m.cabernet : m.ochre, .284 + .035 * Math.sin(i * 2.1), .491,
        -.047 + .035 * Math.cos(i * 2.1), .029, .022, .023, 6);
  });
}

// Bronze window screen. Keep the open scrolls and repeated fan in relief,
// leaving daylight between the bars instead of cutting them out of a decal.
function screen(k: Studio, x: number, z: number) {
  const { m, rod, strip } = k;
  for (const s of both) {
    trim(k, m.bronze, x + s * .212, 1.349, z, .014, 2.697, .032);
    trim(k, m.gold, x + s * .191, 1.347, z, .006, 2.694, .017);
  }
  for (const y of [.154, .753, .83, 1.438, 1.524, 2.468, 2.587])
    trim(k, m.bronze, x, y, z, .43, .014, .024);
  for (let i = -4; i <= 4; ++i) {
    trim(k, m.bronze, x + .039 * i, 1.14, z, .008, .617, .012);
    const a = i * .321;
    rod(m.gold, [x, 1.762, z], [x + .182 * Math.sin(a), 1.753 + .356 * Math.cos(a), z], .008, .009, false);
  }
  for (const y of [.459, 1.973]) for (const sign of both) {
    const h = y > 1 ? .447 : .266;
    strip(m.bronze, 54, (u, high) => {
      const a = u * 2 * pi * sign, r = (high ? 1.022 : .978);
      return [x + .193 * r * Math.sin(a), y + h * r * Math.cos(a), z + sign * .004];
    });
    for (const side of both) {
      strip(m.bronze, 44, (u, high) => {
        const a = 3.52 * pi * u * side * sign;
        const r = .85 * (1 - u) + (high ? .189 : .087);
        return [x + side * (.091 + .078 * Math.cos(a) * r),
          y + h * (.304 * sign + .387 * Math.sin(a) * r), z + .006 * side];
      });
    }
  }
}

function desk(k: Studio) {
  const { m, disc, rod, box } = k;
  // A small desk pulled into the daylight beside the bedroom window.
  // Its inner edge clears the path between the two front sliding doors.
  k.place(5.209, 0, .719, -.083, () => {
    disc(m.bronze, 0, .023, 0, .26, .043, .177, 1, 16);
    disc(m.walnut, 0, .368, 0, .106, .69, .074, .772, 16);
    disc(m.gold, 0, .687, 0, .183, .039, .111);
    disc(m.maple, 0, .731, 0, .636, .064, .323, 1, 30);
    disc(m.satin, 0, .765, 0, .614, .009, .304, 1, 30);
    box(m.walnut, -.086, .773, .019, .409, .007, .244);
    trim(k, m.silk, -.077, .779, .014, .261, .005, .2);
    for (let i = 0; i < 4; ++i) trim(k, m.grey, -.085, .783, -.016 + i * .019, .171, .002, .002);
    rod(m.bronze, [.129, .783, -.043], [.151, .783, .112], .011);
    rod(m.gold, [.15, .783, .105], [.153, .783, .124], .009);
    flowers(k, -.43, .77, -.016, .244);
    guestService(k).teaBowl(.331, .771, .064);
    disc(m.wenge, 0, .052, .557, .176, .104, .165);
    disc(m.ochre, 0, .228, .557, .201, .314, .194, 1.083);
    disc(m.grey, 0, .424, .557, .224, .088);
    for (const s of both) trim(k, m.gold, .093 * s, .192, .749, .007, .337, .011);
  });
  screen(k, bathroom - .486, .506);
  k.place(7.723, 0, .848, .854, () => chair(k));
  readingLamp(k, 8.289, .786, -1);
  box(m.ochre, 7.211, .188, 1.339, .529, .35, .442, .056);
  box(m.grey, 7.211, .392, 1.339, .531, .098, .442, .048);
}

function orchidPrint(k: Studio) {
  const { m, add, rod, strip } = k;
  k.place(bathroom - .106, 1.617, 3.137, pi / 2, () => {
    trim(k, m.gold, 0, 0, .008, .671, .872, .018);
    trim(k, m.washed, 0, 0, .02, .638, .842, .013);
    trim(k, m.wenge, 0, 0, .031, .463, .634, .011);
    add(m.ochre, new THREE.CircleGeometry(.119, 24), -.062, .124, .039);
    for (let i = 0; i < 3; i++) {
      const x = -.128 + .122 * i, y = .04 + .139 * Math.sin(i * 2.31);
      rod(m.olive, [.027 * i, -.273, .057], [x, y, .057], .009, .006, false);
      for (let j = 0; j < 6; j++) {
        const a = j * pi / 3 + i;
        strip(i === 2 ? m.cabernet : m.linen, 7, (u, top) => {
          const w = (.003 + .022 * Math.sin(pi * u)) * (top ? 1 : -1);
          return [x + .076 * Math.cos(a) * u - w * Math.sin(a),
            y + .076 * Math.sin(a) * u + w * Math.cos(a), .06 + .001 * j];
        });
      }
      add(m.gold, new THREE.CircleGeometry(.017, 10), x, y, .068);
    }
  });
}

export function salon(k: Studio) {
  art(k);
  orchidPrint(k);
  k.place(.592, 0, 2.995, -pi / 2, () => chair(k, true));
  k.place(3.004, 0, .894, -1.904, () => chair(k));
  readingLamp(k, .403, 1.509, 1);
  readingLamp(k, 3.753, .577, -1);
  pendant(k, 2.01, 2.92, 3.002, .301);
  tea(k);
  entertainment(k);
  desk(k);
}
