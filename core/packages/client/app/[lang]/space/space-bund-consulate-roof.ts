import * as THREE from 'three';
import { belt, front, localFace, onFace, removeCollinearCaps, ribbon, sides, wall,
  type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, both, each, east, eastBay, eastFace, gallery, loggia, north, portico,
  relocate, river, south, street, tower, west, westBay, westDepth, westFace, type Workshop } from './space-bund-consulate-craft';

// Three changes of direction along each lower slope give the pantiles a
// kicked-out skirt. One continuous ring follows the projecting east wing.
// Its upper hip terminates at a separate ridge rather than a vertical wall.
export function consulateRoof(studio: Workshop) {
  const { g, m, box, rod, ball, slab, ring } = studio;
  const roofPlan = (s: number): Plan => [
    [west + s, north + s], [east - s, north + s], [east - s, loggia - s],
    [eastBay + s, loggia - s], [eastBay + s, south - s], [west + s, south - s],
  ];
  const profile = [[13.079, -.231], [13.377, -.103], [14.119, .413], [15.013, .846], [16.663, 1.359]];
  for (let i = 1; i < profile.length; i++) {
    const [y, s] = profile[i - 1], [h, t] = profile[i];
    const a = roofPlan(s), b = roofPlan(t);
    wall(g, a, y, h, m.tile, b);
    a.forEach(([x, z], k) => g.beam([x, y, z], [b[k][0], h, b[k][1]], .107, m.edge, .107, true));
  }
  belt(g, roofPlan(-.297), 13.181, .146, .179, m.lead);
  belt(g, roofPlan(1.324), 16.667, .143, .153, m.edge);
  belt(g, roofPlan(1.318), 16.773, .068, .123, m.seam);
  sides(roofPlan(-.311), (a, b, i, span) => {
    const f = front(a, b);
    const n = Math.floor(span / .889);
    for (const k of each(n)) {
      const u = span * ((k + .5) / n - .5);
      if (i === 0 && Math.abs(Math.abs(u) - 8.21) < 4.36) continue;
      box(f, u, 13.166, .046, .048, .271, .211, m.gray);
    }
  });
  function hip(plan: Plan, ridge: Plan, base: number, top: number) {
    wall(g, plan, base, top, m.tile, ridge);
    plan.forEach(([x, z], i) => g.beam([x, base, z], [ridge[i][0], top, ridge[i][1]], .113, m.edge, .113, true));
    g.extrude({ points: ridge }, top - .064, .14, m.edge);
    belt(g, ridge, top + .068, .091, .094, m.seam);
  }
  const W = west + 1.328, E = east - 1.328, N = north + 1.328, S = south - 1.328;
  hip([[W, N], [E, N], [E, S], [W, S]],
    [[-14.6, -1.476], [13.933, -1.476], [13.933, -.112], [-14.6, -.112]], 16.768, 18.668);
  hip([[eastBay + 1.328, 2.881], [E, 2.881], [E, loggia - 1.328], [eastBay + 1.328, loggia - 1.328]],
    [[13.704, 4.01], [14.61, 4.01], [14.61, 6.74], [13.704, 6.74]], 16.765, 18.321);

  // Raised ridge lantern and its terracotta ridge capping.
  const skylight = localFace(1.217, -.789, 0);
  box(skylight, 0, 18.922, 0, 18.147, .536, 1.233, m.glass[1]);
  for (const s of both) {
    for (const i of each(38)) box(skylight, 18.136 * (i / 37 - .5), 18.922, .631 * s, .055, .517, .072, m.lead);
    box(skylight, 0, 18.795, .678 * s, 18.236, .076, .114, m.seam);
    g.add(new THREE.BoxGeometry(18.391, .106, .802).rotateX(.286 * s), m.edge, skylight(0, 19.209, .365 * s));
  }
  rod(skylight, [-9.301, 19.343, 0], [9.301, 19.343, 0], .135, m.tile, .135, true);
  for (const [x, z, top, width] of [
    [-9.61, 5.81, 18.32, .654], [-5.61, 4.743, 18.963, .563], [4.037, 4.901, 18.53, .723],
    [9.736, 7.213, 18.331, .677], [16.815, 6.62, 18.199, .639], [-17.932, -5.23, 18.628, .621],
    [-10.621, -6.391, 18.357, .573], [-2.823, -5.598, 18.672, .651], [11.802, -5.961, 18.377, .673],
  ]) {
    const f = localFace(x, z, 0);
    box(f, 0, (top + 16.216) / 2, 0, width, top - 16.216, width * 1.121, m.facade);
    for (const [dy, extra, color] of [[-.429, .073, m.stone], [-.342, .159, m.light], [-.245, .074, m.dark]] as const) {
      box(f, 0, top + dy, 0, width + extra, .102, 1.121 * width + extra, color);
    }
    box(f, 0, top - .112, 0, width * .887, .232, width * .9, m.recess);
    const cap = new THREE.CylinderGeometry(.425 * width, .932 * width, .162, 4).rotateY(Math.PI / 4);
    g.add(cap, m.copper, f(0, top + .052, 0));
  }

  function dormer(f: Face, u: number, r: number, height: number, type: 'plain' | 'arched' | 'white', dark: boolean) {
    const stone = type === 'white';
    const bow = stone && f === westFace;
    const face = relocate(f, u, bow ? westDepth + .011 : .012);
    const base = stone ? 13.228 : 13.616, crown = base + height;
    const rise = type === 'arched' ? .772 : r * (bow ? .74 : .858);
    const y = crown - rise;
    const rim = stone ? m.stone : m.edge, cap = stone ? m.light : type === 'arched' ? m.edge : m.copper;
    const n = type === 'arched' ? 3 : 2;
    // A short vertical cheek returns to the sloping tile field on both
    // sides. The hood is independent of the glass and timber framework.
    const hood = (d: number, xScale = 1): Point[] => {
      const half = r + d, dy = rise + d;
      if (type === 'plain') return arc(0, y, half, dy);
      return each(19).map(i => {
        const a = Math.PI * (i / 18 - .5), t = Math.sin(a);
        const shoulder = Math.exp(-18 * (Math.abs(t) - .698) ** 2);
        return [t * half * xScale, y + dy * (Math.cos(a) - .131 * shoulder)];
      });
    };
    const backing = bow ? 2.781 : 1.823;
    slab(face, [[-r - .148, base - .095], ...hood(.148), [r + .148, base - .095]], -backing, backing + .021, rim);
    slab(face, [[-r, base], ...arc(0, y, r, rise), [r, base]], .013, .022, dark ? m.glass[1] : m.glass[2]);
    ring(face, 0, y, .019, r - .059, rise - .059, .064, .084, m.frame);
    for (const s of both) {
      box(face, s * (r + .073), (base + y) / 2, .071, .146, y - base, .163, rim);
      box(face, s * (r - .031), (base + y) / 2, .064, .06, y - base, .075, m.frame);
    }
    for (const i of each(n - 1)) {
      const x = -r + 2 * r * (i + 1) / n;
      box(face, x, (base + y) * .5, .057, .069, y - base, .102, m.frame);
    }
    box(face, 0, y, .061, 2 * r - .063, .069, .112, m.frame);
    box(face, 0, base - .039, .086, 2 * r + .536, .179, .42, rim);
    box(face, 0, base + .042, .132, 2 * r + .519, .044, .344, cap);
    if (type === 'plain') {
      ring(face, 0, y, .036, r + .023, rise + .023, .111, .127, rim);
      ring(face, 0, y, -.29, r + .134, rise + .134, .079, .509, cap);
    } else {
      const contour = hood(.156, 1.077);
      slab(face, [...contour, ...hood(.081).reverse()], .014, .143, rim);
      slab(face, [...hood(.228, 1.099), ...contour.reverse()], -.706, .923, cap);
      if (bow) {
        for (const s of both) {
          // The scrolls terminate on the chamfered cornice below.
          slab(face, [[s * .988, 13.121], [s * 2.011, 13.121], [s * 2.011, 13.341],
            [s * 1.821, 13.403], [s * 1.505, 13.654], [s * 1.232, 14.087], [s * .987, 14.202]],
            -1.395, 1.416, m.stone);
          const curl = new THREE.TorusGeometry(.157, .043, 5, 12);
          onFace(g, face, curl.translate(1.476 * s, 13.453, .067), m.light);
          ball(face, 1.476 * s, 13.453, .063, .086, .086, .049, m.gray);
        }
        slab(face, [...hood(.308, 1.123), ...hood(.242, 1.106).reverse()], -1.768, 1.966, m.seam);
      }
      for (const s of both) {
        box(face, s * (r + .198), y - .079, .092, .089, .294, .139, cap);
        ball(face, s * (r + .198), y - .209, .102, .068, .076, .078, m.seam);
      }
    }
  }
  for (const x of [-5.653, -.266, 5.161]) dormer(river, x, .57, 1.906, 'plain', x < 0);
  for (const x of [9.996, 14.311, 18.626]) dormer(gallery, x, 1.027, 1.819, 'arched', x === 18.626);
  for (const x of [-16.28, -2.197, 2.197, 16.28]) dormer(street, x, .562, 1.872, 'plain', x < 0);
  for (const f of [westFace, eastFace]) {
    for (const u of [-6.154, 5.51]) dormer(f, u, .629, 1.94, 'plain', u < 0);
    if (f === westFace) dormer(f, westBay, .942, 1.472, 'white', false);
    else dormer(f, -.407, .614, 1.328, 'white', false);
  }
  consulateGable(studio);
  lantern(studio);
}

// The white bell gable and its pierced stone railing, based on the two
// close-ups in the June 2026 municipal architecture feature.
function consulateGable(studio: Workshop) {
  const { g, m, finish, box, rod, lathe, ball, slab } = studio;
  const f = relocate(river, portico, .064);
  const profile: Point[] = [
    [0, 18.822], [.296, 18.784], [.621, 18.662], [.968, 18.393],
    [1.319, 18.023], [1.754, 17.73], [2.278, 17.333], [2.568, 17.064],
    [2.766, 16.671], [2.953, 16.264], [3.247, 15.781], [3.581, 15.321],
    [3.942, 14.905], [4.276, 14.536], [4.553, 14.111], [4.872, 13.804],
    [5.078, 13.684], [5.078, 13.073],
  ];
  const outline = (inset: number): Point[] => {
    const half: Point[] = profile.map(([x, y]) => [x * (1 - inset * .188), 13.073 + (y - 13.073) * (1 - inset * .174)]);
    return [...half.slice(1).reverse().map(([x, y]): Point => [-x, y]), ...half];
  };
  slab(f, outline(0), -2.44, 2.496, m.facade);
  slab(f, [...outline(-.036), ...outline(.075).reverse()], -.278, .416, m.gray);
  slab(f, [...outline(.073), ...outline(.216).reverse()], -.064, .292, m.light);
  slab(f, [...outline(.283), ...outline(.343).reverse()], -.016, .151, m.gray);
  for (const side of both) {
    slab(f, [[side * 2.469, 13.29], [side * 2.469, 16.392], [side * 3.258, 15.182],
      [side * 4.018, 14.298], [side * 4.383, 13.792], [side * 4.383, 13.29]], .046, .063, m.gray);
    // Interlocking casts on the side panels turn towards the windows.
    // The shorter columns follow the shoulder instead of crossing its rim.
    for (const [x, count] of [[2.604, 7], [2.879, 6], [3.161, 5], [3.577, 4], [3.876, 3], [4.171, 1]]) {
      for (const i of each(count)) {
        const y = 13.528 + i * .365, hand = i % 2 ? 1 : -1;
        const edge = (r: number): Point[] => each(8).map(k => {
          const theta = (k / 7 - .5) * Math.PI;
          return [side * (x + hand * (r * Math.cos(theta) - .072)), y + (.119 + r * .37) * Math.sin(theta)];
        });
        slab(f, [...edge(.195), ...edge(.105).reverse()], .078, .082, m.light);
      }
    }
    box(f, side * 2.361, 14.933, .092, .148, 3.453, .121, m.light);
    box(f, side * 3.369, 14.212, .129, .119, 1.891, .102, m.stone);
    box(f, side * 4.409, 13.611, .087, .089, .657, .143, m.stone);
    box(f, side * 4.686, 13.546, .093, .259, .348, .092, m.stone);
    box(f, side * 4.686, 13.546, .143, .171, .246, .052, m.facade);
  }
  for (const [x, w] of [[-1.216, .542], [0, 1.321], [1.216, .542]]) {
    box(f, x, 14.737, .071, w + .117, 2.826, .067, m.frame);
    box(f, x, 14.677, .111, w - .039, 2.666, .036, m.glass[x ? 1 : 0]);
    box(f, x, 15.409, .151, w, .089, .079, m.frame);
    if (x === 0) box(f, 0, 14.385, .149, .093, 2.071, .082, m.frame);
  }
  // The red escutcheon and double-headed silhouette are solid metal relief,
  // small enough to read as an emblem from the opposite promenade.
  const enamel = finish('red escutcheon', 0xbd2824, .206, .345, .129);
  slab(f, [[-.691, 18.038], [.691, 18.038], [.691, 16.864], [.63, 16.754], [.187, 16.712],
    [0, 16.593], [-.187, 16.712], [-.63, 16.754], [-.691, 16.864]], .056, .067, enamel);
  for (const sign of both) {
    const wing: Point[] = [[.037, .061], [.124, .293], [.064, .347], [.148, .411],
      [.287, .379], [.325, .321], [.185, .314], [.199, .221], [.307, .173],
      [.382, .273], [.389, .362], [.48, .313], [.485, .119], [.463, .006],
      [.389, .067], [.446, -.103], [.349, -.079], [.361, -.201], [.193, -.107],
      [.17, -.165], [.338, -.323], [.223, -.306], [.181, -.217], [.094, -.19]];
    slab(f, wing.map(([x, y]) => [x * sign, 17.358 + y]), .132, .072, m.accent);
    for (const k of each(5)) {
      const x = .163 + .015 * k, y = 17.357 + .044 * k;
      const tip = .313 + k * .047, high = 17.081 + .127 * k;
      const plume: Point[] = [[x, y], [x + .077, y - .018], [tip, high], [tip - .046, high + .003]];
      slab(f, plume.map(([u, v]) => [u * sign, v]), .191, .039, m.accent);
    }
    rod(f, [.142 * sign, 17.229, .223], [.392 * sign, 17.064, .223], .031, m.accent);
    ball(f, .393 * sign, 17.061, .233, .047, .048, .032, m.accent);
    for (const k of each(4)) {
      const a = [.226 + k * .058, .099 + k * .027];
      rod(f, [a[0] * sign, 17.358 + a[1], .201], [(.311 + k * .043) * sign, 17.327 + k * .023, .216],
        .031, m.accent, .034, true);
    }
  }
  for (const x of [-.171, 0, .171]) {
    const y = 17.816 + (x ? 0 : .065);
    slab(f, [[x - .058, y - .053], [x + .058, y - .053], [x + .084, y + .048],
      [x, y + .013], [x - .084, y + .048]], .126, .084, m.accent);
  }
  slab(f, [[0, 17.663], [.144, 17.438], [.107, 17.162], [.23, 16.926],
    [0, 16.813], [-.23, 16.926], [-.107, 17.162], [-.144, 17.438]], .134, .082, m.accent);
  slab(f, [[-.079, 17.449], [.079, 17.449], [.071, 17.302], [0, 17.227], [-.071, 17.302]], .211, .023, enamel);

  for (const sign of both) {
    rod(f, [.137 * sign, 17.831, .206], [.016 * sign, 17.889, .196], .024, m.accent);
  }
  rod(f, [0, 17.923, .198], [0, 18.005, .198], .021, m.accent);
  rod(f, [-.033, 17.975, .198], [.033, 17.975, .198], .017, m.accent);
  const rail = new THREE.Shape();
  rail.moveTo(-1.792, 13.269);
  rail.lineTo(1.792, 13.269);
  rail.lineTo(1.792, 13.904);
  rail.lineTo(-1.792, 13.904);
  rail.closePath();
  for (const i of each(8)) {
    const eye = new THREE.Path();
    eye.absellipse((i - 3.5) * .435, 13.613, .152, .203, 0, Math.PI * 2, true, 0);
    rail.holes.push(eye);
  }
  const relief = new THREE.ExtrudeGeometry(rail, { depth: .161, bevelEnabled: false, curveSegments: 6 });
  removeCollinearCaps(relief);
  onFace(g, f, relief.translate(0, 0, 1.245), m.light);
  box(f, 0, 13.224, .664, 4.628, .194, 1.681, m.stone);
  box(f, 0, 13.986, 1.316, 4.09, .173, .397, m.stone);
  box(f, 0, 14.057, 1.316, 4.213, .057, .449, m.light);
  for (const s of both) {
    const x = s * 1.974;
    box(f, x, 13.627, 1.336, .49, .857, .438, m.stone);
    box(f, x, 13.856, 1.581, .249, .251, .096, m.gray);
    ball(f, x, 13.839, 1.626, .097, .099, .041, m.light);
    lathe(f, x, 1.329, 14.375, 14.428, .234, m.gray);
    for (const side of both) {
      rod(f, [x + side * .154, 14.492, 1.329], [x + side * .278, 14.348, 1.327], .028, m.stone);
      rod(f, [x + side * .278, 14.348, 1.327], [x + side * .126, 14.326, 1.329], .028, m.stone);
    }
    box(f, x, 14.128, 1.327, .598, .126, .512, m.light);
    lathe(f, x, 1.329, 14.172, 14.294, .194, m.gray, .131);
    lathe(f, x, 1.329, 14.282, 14.543, .111, m.light, .249);
    lathe(f, x, 1.329, 14.502, 14.603, .276, m.stone);
    ball(f, x, 14.593, 1.329, .16, .103, .151, m.gray);
    for (const u of [.277, .671, 1.065]) {
      box(f, x, 13.613, u, .168, .593, .104, m.light);
    }
    box(f, x, 13.978, .738, .22, .141, 1.35, m.stone);
  }
}

// Square, octagonal and turned profiles remain separate so the compressed
// shoulder of the copper cupola reads correctly from either side of the bridge.
function lantern(studio: Workshop) {
  const { g, m, box, rod, lathe, ball, slab, ring, finish } = studio;
  const cz = -.843;
  const centre = localFace(tower, cz, 0);
  const square = (half: number): Plan =>
    [[tower - half, cz - half], [tower + half, cz - half], [tower + half, cz + half], [tower - half, cz + half]];
  const ringPlan = (r: number): Plan => each(8).map(i => {
    const a = Math.PI * (2 * i + 1) / 8;
    return [tower + r * Math.cos(a), cz + r * Math.sin(a)];
  });
  const plinth = square(2.526);
  g.extrude({ points: plinth }, 16.314, 4.679, m.facade);
  for (const [y, w, h, mat] of [
    [20.858, 2.593, .136, m.stone], [20.972, 2.64, .094, m.gray], [21.052, 2.731, .084, m.light],
    [21.163, 2.769, .147, m.lead], [21.216, 2.71, .081, m.stone],
  ] as const) g.extrude({ points: square(w) }, y - h / 2, h, mat);
  sides(plinth, (a, b) => {
    const f = front(a, b);
    for (const i of each(4)) {
      const x = (i - 1.5) * 1.101;
      box(f, x, 19.901, .008, .491, 1.305, .033, m.gray);
      box(f, x, 19.892, .036, .413, 1.217, .041, m.facade);
    }
    for (const h of [21.358, 21.921, 22.092]) box(f, 0, h, .034, 5.151, .041, .047, m.lead);
    for (const i of each(18)) {
      const x = (i - 8.5) * .276;
      box(f, x, 21.66, .028, .027, .869, .031, m.stone);
      if (i % 3 === 0) box(f, x, 21.591, .055, .081, .074, .068, m.stone);
    }
    const u = -2.49;
    box(f, u, 21.767, .03, .089, 1.117, .104, m.stone);
    ball(f, u, 22.332, .035, .075, .093, .071, m.seam);
    lathe(f, -.243, .045, 18.126, 20.762, .043, m.gray);
    rod(f, [-.243, 20.727, .045], [-.243, 20.992, .255], .082, m.gray, .082, true);
  });
  const drum = ringPlan(1.793);
  g.extrude({ points: drum }, 21.242, 2.738, m.stone);
  sides(drum, (a, b) => {
    const f = front(a, b);
    box(f, 0, 22.216, .037, .639, 1.642, .077, m.glass[0]);
    slab(f, arc(0, 23.026, .319, .352), .008, .076, m.glass[0]);
    ring(f, 0, 23.026, .037, .323, .35, .1, .14, m.light);
    for (const sign of both) {
      box(f, sign * .365, 22.211, .094, .101, 1.631, .158, m.light);
      box(f, sign * .283, 22.214, .113, .038, 1.635, .058, m.lead);
    }
    box(f, 0, 23.027, .115, .67, .061, .069, m.gray);
    box(f, 0, 21.508, .118, .81, .094, .162, m.gray);
    lathe(f, -.67, .043, 21.376, 23.664, .226, m.light, .191);
    lathe(f, -.67, .043, 23.612, 23.752, .237, m.gray);
    lathe(f, -.67, .043, 23.721, 23.847, .223, m.light, .315);
    box(f, -.67, 23.863, .052, .499, .103, .492, m.stone);
  });
  for (const [r, y, h, mat] of [
    [1.984, 23.847, .186, m.light], [2.039, 24.018, .092, m.stone],
    [2.103, 24.091, .067, m.gray], [2.18, 24.142, .114, m.copper],
  ] as const) g.extrude({ points: ringPlan(r) }, y, h, mat);
  const profile = [[24.213, 2.152], [24.394, 1.983], [24.695, 1.872], [25.086, 1.735], [25.457, 1.483],
    [25.734, 1.159], [25.976, .892], [26.327, .669], [26.634, .524], [26.895, .388], [27.026, .222]];
  for (let i = 1; i < profile.length; i++) {
    const [h, r] = profile[i - 1], [y, t] = profile[i];
    const a = ringPlan(r), b = ringPlan(t);
    wall(g, a, h, y, m.copper, b);
    a.forEach(([x, z], k) => g.beam([x, h, z], [b[k][0], y, b[k][1]], .037, m.seam, .037, true));
    if (i % 2 === 0) belt(g, b, y, .019, .03, m.seam);
  }
  for (const [bottom, h, lo, hi, mat] of [
    [27.005, .094, .264, .264, m.lead], [27.087, .223, .174, .086, m.copper],
    [27.32, .304, .097, .177, m.copper], [27.621, .192, .179, .063, m.copper],
    [27.781, .136, .125, .091, m.lead], [27.902, 5.014, .05, .032, m.dark],
  ] as const) lathe(centre, 0, 0, bottom, bottom + h, lo, mat, hi);
  ball(centre, 0, 27.31, 0, .134, .147, .134, m.seam);
  ball(centre, 0, 32.938, 0, .075, .093, .075, m.lead);
  for (const [x, z] of plinth) {
    g.beam([x, 21.683, z], [tower, 29.257, cz], .011, m.lead);
  }
  const fabric = [
    finish('flag white', 0xf2f3f3, .013, .738, .14),
    finish('flag blue', 0x154598, .042, .722, .156),
    finish('flag red', 0xc9262e, .041, .722, .144),
  ];
  // A single folded cloth surface with shared boundary rows.
  const lines = each(13).map(row => each(28).map(i => {
    const t = i / 27, v = row / 12;
    const fold = Math.sin(t * 11.78 - .34 * v);
    const ripple = Math.sin(t * 7.299 + v * 1.431);
    return centre(-t * (2.089 - .096 * fold - v * .102), 32.573 - v * 1.377 - .243 * t + .078 * fold * t,
      t * (.377 * ripple + .074 * Math.sin(t * 24.92) + .18 * v));
  }));
  for (const i of each(12)) {
    const mat = fabric[Math.floor(i / 4)];
    mat.side = THREE.DoubleSide;
    ribbon(g, lines[i], lines[i + 1], mat);
  }
}
