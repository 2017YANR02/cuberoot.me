import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bundFlag } from './space-bund-flag';
import { between, length, lettering, offsetPoint, planPoint, wall,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arc, arch, bays, groundJoints, oval, piers, range, rect, wings, yangtzeKit, type House } from './space-bund-yangtze-kit';
import { streetLevel } from './space-bund-yangtze-entrance';
import { atticSpandrels, capital, rusticatedStorey } from './space-bund-yangtze-ornament';

// No. 26, Zhongshan East 1st Road. The present sign and roof rails follow
// the 1 May 2025 street photograph (Wikimedia, Yangtze Insurance Building
// 20250501). The side courts and the west part of the roof are estimates.
const winWidth = 1.577;
const sill = (x: number) => x === 0 ? 12.151 : 11.462;

function casement(h: House, x: number, floor: number, index: number) {
  const { f, m, box, slab } = h;
  const [lo, cross, hi] = [[sill(x), 13.337, 14.336], [15.934, 17.88, 18.876],
    [20.544, 21.995, 22.828], [24.773, 26.705, 27.548]][floor];
  const r = winWidth / 2, arched = floor === 2;
  const mat = m.panes[[[1, 1, 1, 0, 0], [2, 1, 0, 0, 2], [0, 0, 1, 2, 1], [1, 0, 0, 0, 2]][floor][index]];
  if (arched) {
    slab(f, arch(x, lo - .029, cross, r + .016), -.373, -.32, mat);
    slab(f, [...arc(x, cross, r + .012), ...arc(x, cross, r + .187).reverse()], -.133, .087, m.trim);
    slab(f, [...arc(x, cross, r + .174, 1.522), ...arc(x, cross, r + .218, 1.522).reverse()], .021, .115, m.shade);
    slab(f, [[x - .089, 22.659], [x + .089, 22.659], [x + .168, 23.414], [x - .168, 23.414]],
      -.042, .195, m.high);
  } else box(f, x, (lo + hi) / 2, -.344, winWidth + .056, hi - lo + .047, .063, mat);
  // The stone mullion and transom are a full reveal deep, independent
  // of the much thinner muntins behind them.
  box(f, x, (lo + hi) / 2, -.146, .206, hi - lo + .055, .393, m.trim);
  box(f, x, cross, -.161, winWidth + .023, .211, .398, m.trim);
  for (const s of wings) {
    for (const u of [.117, .443, .763]) {
      const top = arched ? cross + Math.sqrt(r * r - u * u) : hi;
      box(f, x + s * u, (lo + top) / 2, -.253, .031, top - lo + .039, .122, m.frame);
    }
  }
  const rows = floor === 2 || (floor === 0 && x === 0) ? 3 : 4;
  for (const i of range(rows + 1)) box(f, x, lo + i * (cross - lo) / rows, -.268, winWidth + .024, .034, .102, m.frame);
  const topWidth = arched ? 1.337 : winWidth;
  box(f, x, (cross + hi) / 2, -.267, topWidth, .031, .105, m.frame);
  // On the lower office floors only some of the venetian blinds are
  // drawn. Their edges stay behind the very fine bronze lattice.
  const slats = floor === 0 ? [21, 24, 14, 0, 7][index] : floor === 1 ? [8, 0, 0, 0, 18][index] : 0;
  for (const i of range(slats)) box(f, x, cross - .159 - i * .071, -.3, 1.518, .015, .012, m.cladding);
  box(f, x, lo - .067, -.024, 1.784, .144, .399, m.trim);
  box(f, x, lo - .144, .026, 1.683, .065, .253, m.shade);
}

function officeFront(h: House) {
  const { f, half, m, box, slab } = h;
  const lights = bays.flatMap(x => [rect(x, winWidth, sill(x), 14.336), rect(x, winWidth, 15.934, 18.876),
    arch(x, 20.544, 21.995, winWidth / 2)]);
  slab(f, rect(0, 2 * half, 10.764, 24.43), -.454, 0, m.ashlar, lights, 0, [2.471, -.152, .189]);
  for (const [i, x] of bays.entries()) {
    for (const level of range(3)) casement(h, x, level, i);
    if (Math.abs(x) < 4) continue;
    for (const y of [14.725, 19.252]) {
      box(f, x, y, .061, 1.771, .143, .211, m.trim);
      box(f, x, y - .081, .023, 1.629, .037, .112, m.shade);
      box(f, x, y + .546, .024, 1.605, .436, .076, m.trim);
    }
  }
  for (const x of [0, -6.28, 6.28]) {
    const span = x ? 3.917 : 7.537;
    box(f, x, 21.99, .061, span, .153, .173, m.trim);
    box(f, x, 22.057, .091, span + .063, .054, .193, m.high);
  }
  for (const x of piers) {
    box(f, x, 17.329, .041, 1.315, 12.941, .316, m.pilaster);
    box(f, x, 16.214, .155, .944, 9.556, .107, m.ashlar, [10.751, -.492, 1.07]);
    for (const s of wings) box(f, x + s * .517, 16.669, .231, .061, 10.528, .079, m.trim);
    for (const [y, w, height] of [[11.062, 1.628, .354], [11.291, 1.416, .101], [11.429, 1.134, .077],
      [11.512, .994, .039], [22.029, 1.399, .201], [23.614, 1.557, .148]]) {
      box(f, x, y, .146, w, height, .259, m.trim);
    }
    capital(h, x);
  }
  atticSpandrels(h);
  // The two end portions of the cornice step forward above the outer
  // pilasters. A deep line of modillions continues under the loggia.
  for (const [x, w, z] of [[0, 5.013, .741], [-6.294, 7.562, 1.096], [6.294, 7.562, 1.096]]) {
    let bottom = 23.518;
    for (const [top, d, mat] of [
      [23.613, .341, m.trim], [23.779, .252, m.shade], [24.149, .123, m.joint],
      [24.278, z - .082, m.trim], [24.579, z, m.stone], [24.622, z + .036, m.shade],
      [24.713, z + .087, m.high], [24.747, z + .097, m.lead],
    ] as const) {
      box(f, x, (bottom + top) / 2, (d - .456) / 2, w, top - bottom, d + .456, mat);
      bottom = top;
    }
    const count = x ? 11 : 8;
    for (const j of range(count)) box(f, x + w * ((j + .5) / count - .5), 24.063, z * .414,
      .309, .222, z * .935, m.trim);
  }
}

function ionicPair(h: House, axis: number) {
  const { f, m, box, lathe, carve, slab } = h;
  for (const sign of wings) {
    const x = axis + sign * .306, z = .071;
    box(f, x, 24.794, z, .556, .118, .589, m.stone);
    lathe(f, x, z, [[.191, 24.815], [.263, 24.871], [.261, 24.929], [.218, 24.955],
      [.23, 24.991], [.209, 25.033], [.204, 25.057], [.211, 25.864], [.204, 26.714],
      [.179, 27.794], [.221, 27.825], [.217, 27.883], [.19, 27.91], [.243, 27.968]], m.pilaster, 18);
    box(f, x, 28.025, z, .533, .141, .463, m.trim);
    box(f, x, 28.144, z, .606, .109, .619, m.high);
    for (const s of wings) {
      const a = x + s * .208;
      slab(f, oval(a, 27.986, .097, .108), -.161, .331, m.trim);
      carve(range(14).map(i => {
        const t = i * .679, r = .099 - .006 * i;
        return [a + s * r * Math.sin(t), 27.986 + r * Math.cos(t)];
      }), .335, .033, .033, m.high);
    }
  }
}

function loggia(h: House) {
  const { f, half, m, box, slab, rod } = h;
  const loggiaHalf = 3.574;
  for (const s of wings) {
    const c = s * (half + loggiaHalf) / 2;
    slab(f, rect(c, half - loggiaHalf, 24.576, 28.637), -.541, .024, m.ashlar,
      [rect(s * 6.28, winWidth, 24.773, 27.548)]);
    casement(h, s * 6.28, 3, s < 0 ? 0 : 4);
    box(f, s * loggiaHalf, 26.416, -.938, .152, 3.671, 1.526, m.shade);
    ionicPair(h, s * 1.233);
  }
  for (const x of piers) {
    box(f, x, 26.422, .049, 1.183, 3.636, .334, m.ashlar);
    for (const [y, w, ht] of [[24.859, 1.296, .356], [25.072, .966, .051], [27.75, 1.232, .112],
      [27.905, 1.372, .198], [28.091, 1.478, .174]]) box(f, x, y, .132, w, ht, .272, m.trim);
  }
  box(f, 0, 26.579, -1.711, 7.566, 3.97, .379, m.shade);
  for (const x of bays) {
    const wing = Math.abs(x) > 4, width = wing ? 2.071 : 1.581, z = wing ? .683 : .26;
    if (!wing) {
      box(f, x, 26.284, -1.473, 1.773, 3.042, .157, m.panes[x ? 0 : 1]);
      box(f, x, 26.556, -1.378, 1.665, .708, .018, m.hall);
      box(f, x, 26.846, -1.359, 1.662, .049, .027, m.light);
      for (const u of [-.847, 0, .847]) box(f, x + u, 26.293, -1.342, .069, 3.081, .119, m.frame);
      for (const y of [25.481, 26.195, 26.917]) box(f, x, y, -1.358, 1.723, .052, .141, m.frame);
    }
    for (const y of [24.839, 25.517, 25.666]) box(f, x, y, z, width, .058, .066, m.iron);
    for (const side of wings) {
      const u = x + side * (width / 2 - .053);
      box(f, u, 25.223, z, .07, .998, .076, m.iron);
      box(f, u, 25.721, z, .135, .073, .129, m.frame);
      if (wing) for (const y of [24.839, 25.666]) rod(f, [u, y, z], [u, y, .039], .051, m.iron);
    }
    for (const i of range(13)) box(f, x + (i - 6) * width / 15, 25.188, z, .026, .908, .03, m.iron);
    slab(f, oval(x, 25.091, .281, .269), z + .011, z + .078, m.frame, [oval(x, 25.091, .233, .22)]);
    for (const s of wings) rod(f, [x, 25.356, z + .046], [x + s * width * .431, 25.524, z + .046], .052, m.frame);
  }
  let bottom = 28.159;
  for (const [top, d, mat] of [
    [28.301, .223, m.trim], [28.553, .268, m.ashlar], [28.661, .391, m.shade],
    [28.88, .501, m.trim], [28.982, .58, m.high],
  ] as const) {
    box(f, 0, (bottom + top) / 2, (d - 1.803) / 2, half * 2 + d * .9, top - bottom, d + 1.803, mat);
    bottom = top;
  }
}

function rooftopName(h: House) {
  const { f, g, m, font, box, slab, rod } = h;
  // A pierced parapet behind the modern white characters. The old
  // fourth-storey ABC sign no longer appears on this elevation.
  for (const x of piers) {
    box(f, x, 29.262, .161, 1.177, .786, .512, m.trim);
    box(f, x, 29.612, .166, 1.307, .124, .593, m.high);
  }
  for (const [x, width, count] of [[0, 7.229, 9], [-6.324, 3.389, 5], [6.324, 3.389, 5]]) {
    box(f, x, 29.482, .201, width, .121, .326, m.trim);
    for (const i of range(count)) {
      const a = x - width / 2 + (i + .068) * width / count, b = a + .864 * width / count;
      if (i) box(f, a - .042, 29.216, .163, .098, .519, .286, m.trim);
      if (i === 2 && x) {
        slab(f, oval((a + b) / 2, 29.211, .23, .23, 20), .048, .321, m.trim);
      } else {
        for (const s of wings) {
          const lo = s < 0 ? 29.457 : 28.964, hi = s < 0 ? 28.964 : 29.457;
          slab(f, [[a, lo], [a + .147, lo], [b, hi], [b - .147, hi]],
            .061 + s * .008, .308 + s * .008, m.trim);
        }
      }
    }
  }
  for (const x of range(7).map(i => (i - 3) * 1.245)) {
    box(f, x, 29.19, .651, .053, .803, .062, m.iron);
    rod(f, [x, 28.809, .556], [x, 29.493, .172], .051, m.iron);
  }
  for (const y of [28.983, 29.494]) box(f, .041, y, .689, 8.375, .048, .073, m.frame);
  box(f, -3.765, 29.223, .677, .081, .873, .092, m.frame);
  h.bankSeal(-3.765, 29.216, .691, .586);
  lettering(g, f, font, '中国农业银行', [.718, 29.233, .73], 7.536, 1.057, m.white, .182);
}

function dormer(h: House, x: number) {
  const { f, m, box, slab } = h;
  const w = 4.824;
  slab(f, rect(x, w, 28.937, 32.731), -2.94, -.147, m.cladding, [rect(x, 2.358, 29.426, 32.38)]);
  box(f, x, 30.909, -.529, 2.409, 3.073, .121, m.panes[1]);
  for (const u of [-1.168, -.787, -.377, 0, .377, .787, 1.168]) {
    const lo = Math.abs(u) === .787 || u === 0 ? 31.586 : 29.41;
    box(f, x + u, (32.417 + lo) / 2, -.388, .052, 32.417 - lo, .155, m.frame);
  }
  for (const y of [30.123, 30.861, 31.605, 31.992, 32.348]) box(f, x, y, -.394, 2.419, .058, .131, m.frame);
  for (const s of wings) {
    box(f, x + 1.249 * s, 30.938, -.121, .176, 3.194, .356, m.lead);
    box(f, x + 1.864 * s, 30.867, -.159, 1.064, 3.435, .045, m.cladding, [33.183, .857, .763]);
    for (const i of range(7)) box(f, x + s * 1.866, 29.424 + i * .465, -.139, 1.204, .025, .049, m.lead);
  }
  for (const [y, width, height, z] of [[29.389, 2.79, .137, .164], [32.474, 2.819, .219, .117],
    [32.644, w + .18, .11, .018], [32.761, w + .245, .116, .084], [32.894, 2.923, .134, .168]]) {
    box(f, x, y, (z - .74) / 2, width, height, z + .74, height > .115 ? m.cladding : m.lead);
  }
  box(f, x, 32.37, -.216, 2.211, .021, .139, m.light);
  box(f, x, 32.801, -1.962, 4.552, .724, 3.354, m.shade);
  box(f, x, 33.177, -1.973, 4.599, .073, 3.348, m.trim);
}

function roof(h: House) {
  const { g, f, nw, sw, se, ne, m, box, rod, finish } = h;
  const foot = [se, sw, nw, ne], center = planPoint(f, 0, -16.443);
  const knee = foot.map(p => between(p, center, .087));
  const terrace = knee.map(p => between(p, center, .174));
  // The lower roof is steep. The two square river dormers and deeply
  // recessed centre lights interrupt it on the east only.
  wall(g, foot, 28.868, 32.173, m.zinc, knee, false);
  wall(g, knee, 32.173, 32.66, m.zinc, terrace);
  g.extrude({ points: terrace }, 32.451, .219, m.lead);
  for (const [i, [x, z]] of knee.entries()) {
    const j = (i + 1) % knee.length;
    const [u, v] = terrace[i];
    g.beam([x, 32.172, z], [u, 32.66, v], .064, m.lead);
    g.beam([u, 32.68, v], [terrace[j][0], 32.68, terrace[j][1]], .081, m.cladding);
    if (i === 3) continue;
    g.beam([x, 32.186, z], [knee[j][0], 32.186, knee[j][1]], .085, m.lead);
    const [a, b] = offsetPoint(foot, i, -.125), [c, d] = offsetPoint(foot, j, -.125);
    g.beam([a, 29.035, b], [c, 29.035, d], .151, m.lead);
    const seams = i === 1 ? 4 : 7;
    for (let n = 1; n < seams; n++) {
      const [ax, az] = between(foot[i], foot[j], n / seams);
      const [bx, bz] = between(knee[i], knee[j], n / seams);
      g.beam([ax, 28.868, az], [bx, 32.173, bz], .032, m.lead);
    }
  }
  box(f, 0, 30.552, -2.19, 16.858, 3.323, .488, m.cladding);
  for (const s of wings) dormer(h, 6.193 * s);
  for (const x of [-2.484, 0, 2.484]) {
    box(f, x, 30.623, -1.942, 1.628, 2.096, .191, m.panes[x ? 0 : 1]);
    for (const u of [-.79, -.264, .264, .79]) box(f, x + u, 30.609, -1.807, .061, 2.121, .138, m.frame);
    for (const y of [29.932, 30.531, 31.13, 31.646]) box(f, x, y, -1.833, 1.612, .055, .142, m.frame);
  }
  box(f, 0, 31.971, -1.731, 7.973, .314, 2.396, m.cladding);
  box(f, 0, 32.199, -1.711, 7.957, .171, 2.462, m.cladding);
  box(f, 0, 29.001, -.817, 18.201, .095, 2.486, m.shade);
  for (const [x, y, z, w] of [[0, 32.269, -.913, 8.031], [-6.193, 33.206, -.644, 3.859], [6.193, 33.206, -.644, 3.859]]) {
    for (const dy of [.144, .599, .731]) box(f, x, y + dy, z, w + .045, .034, .044, m.iron);
    const count = Math.round(w / .159);
    for (const i of range(count + 1)) box(f, x + (i / count - .5) * w, y + .362, z, .023, .741, .029, m.iron);
    for (const s of wings) {
      const u = x + w * .5 * s;
      rod(f, [u, y, z - .893], [u, y + .714, z], .056, m.frame);
      const lampX = x + .853 * s;
      box(f, lampX, y + .168, z + .171, .242, .326, .244, m.iron);
      box(f, lampX, y + .137, z + .297, .171, .114, .026, m.light);
    }
  }
  bundFlag(g, finish, f(0, 32.257, -.722), 5.314, 1.825, .039);
  rooftopName(h);
  roofService(h);
}

function roofService({ f, box, slab, m, rod }: House) {
  // The 2018 view from the World Financial Center shows a dark rear
  // enclosure and two pale groups of equipment. Their fittings and
  // service runs are approximate and stay behind the street roofline.
  box(f, -1.001, 33.345, -25.949, 9.473, 1.543, 3.87, m.lime);
  box(f, -1.002, 34.131, -25.967, 9.742, .127, 4.137, m.lead);
  for (const x of [-4.098, -.286, 2.151]) {
    box(f, x, 33.361, -24.003, 1.992, 1.029, .099, m.joint);
    for (const i of range(7)) box(f, x, 32.933 + .143 * i, -23.925, 2.015, .069, .16, m.lead);
  }
  const roofFace: Face = (x, y, z = 0) => f(x, z, -y);
  for (const [x, start, count] of [[-3.761, -13.512, 3], [3.297, -14.159, 4]]) {
    for (const i of range(count)) {
      const z = start - i * 1.638;
      box(f, x, 32.942, z, 1.936, .599, 1.465, m.shade);
      box(f, x, 33.241, z, 1.971, .092, 1.492, m.cladding);
      slab(roofFace, oval(x, -z, .565), 33.275, 33.326, m.iron);
      for (const k of range(5)) {
        const v = .201 * (k - 2), width = 2 * Math.sqrt(.573 ** 2 - v * v);
        box(f, x + v, 33.337, z, .025, .032, width, m.lead);
      }
      for (const k of range(3)) box(f, x, 32.804 + k * .138, z + .739, 1.77, .074, .052, m.lead);
    }
  }
  box(f, 0, 32.876, -10.969, .917, .44, .491, m.shade);
  box(f, 0, 33.091, -10.968, .983, .086, .582, m.cladding);
  for (const [u, z, end] of [[-.119, -16.813, -3.368], [.119, -18.941, 2.941]]) {
    rod(f, [u, 32.804, -10.958], [u, 32.804, -24.125], .124, m.cladding);
    rod(f, [u, 32.804, z], [end, 32.804, z], .105, m.cladding);
  }
  for (const i of range(6)) box(f, 0, 32.706, -11.914 - i * 2.265, .601, .093, .15, m.shade);
  for (const x of [-3.68, 3.27]) {
    box(f, x, 32.81, -9.121, 1.671, .317, 3.141, m.shade);
    box(f, x, 32.967, -9.121, 1.598, .078, 3.003, m.panes[0]);
    for (const i of range(5)) box(f, x, 33.016, -7.631 - i * .749, 1.685, .054, .045, m.lead);
    box(f, x, 33.011, -9.131, .052, .049, 3.012, m.lead);
  }
}

function serviceDoor({ box, m }: House, face: Face, x: number, width: number) {
  box(face, x, 1.451, -.208, width + .051, 2.847, .144, m.frame);
  box(face, x, 3.335, -.201, width + .052, 1.214, .121, m.panes[0]);
  box(face, x, 2.826, -.079, width + .056, .124, .243, m.lead);
  box(face, x, .038, -.034, width + .153, .094, .52, m.shade);
  for (const i of range(5)) box(face, x + (i - 2) * .263, 3.391, -.109, .032, 1.055, .092, m.frame);
  for (const s of wings) {
    const center = x + .37 * s;
    box(face, center, 1.486, -.132, .707, 2.678, .06, m.patina);
    for (const y of [.738, 2.011]) box(face, center, y, -.104, .593, 1.104, .034, m.frame);
    box(face, x + .087 * s, 1.279, -.052, .043, .342, .13, m.relief);
    box(face, x + (width / 2 + .071) * s, 1.991, .039, .164, 4.041, .216, m.trim);
  }
}

function alleyElevation(h: House, face: Face, w: number, side: number) {
  const { box, m, slab } = h;
  const rear = side === 1;
  const pitches = rear ? [.134, .336, .501, .692, .887] : [.096, .178, .267, .399, .499, .611, .728, .81, .905];
  const xs = pitches.map(t => w * (side ? t - .5 : .5 - t));
  const rows = [[1.117, 3.899], [6.129, 8.918], [11.491, 14.294], [15.991, 18.795], [20.591, 22.982], [25.017, 27.544]];
  const openings: Plan[][] = [[], []];
  for (const [j, [lo, hi]] of rows.entries()) {
    for (const [i, x] of xs.entries()) {
      const service = !rear && i === 4;
      if (!j && (service || i === 1 || i === 7)) continue;
      const door = !j && rear && i === 2;
      const wid = service ? .87 : rear ? 1.502 : 1.323;
      const overBooth = side === 0 && !j && !i;
      const base = door ? .067 : overBooth ? 2.941 : service ? lo + .54 : lo;
      const center = (base + hi) / 2;
      openings[j < 2 ? 0 : 1].push(rect(x, wid, base, hi));
      if (door) serviceDoor(h, face, x, wid);
      else {
        const lit = (j + i * 3 + 5 * side) % 11 === 2;
        const mat = m.panes[lit ? 2 : (i + 2 * j + side) % 3 === 1 ? 1 : 0];
        box(face, x, center, -.244, wid + .071, hi - base + .065, .105, mat);
        box(face, x, center, -.133, .061, hi - base, .125, m.frame);
        for (const d of [.358, .698]) box(face, x, base + d * (hi - base), -.147, wid, .055, .105, m.frame);
        box(face, x, base - .034, -.058, wid + .241, .126, .425, m.shade);
        if (!j && !overBooth) {
          for (const k of range(7)) box(face, x + (k - 3) * wid / 8, 1.675, .096, .024, 1.193, .034, m.iron);
          for (const y of [1.228, 2.173]) box(face, x, y, .088, wid + .164, .041, .052, m.iron);
        }
      }
      box(face, x, hi + .056, .026, wid + .123, .135, .109, m.trim);
    }
  }
  slab(face, rect(0, w, -.023, 10.664), -.37, 0, m.stone, openings[0], w / 2);
  slab(face, rect(0, w, 10.664, 29.046), -.37, 0, m.lime, openings[1], w / 2);
  const plinth = rear ? [[-w / 2, xs[2] - .81], [xs[2] + .81, w / 2]] : [[-w / 2, w / 2]];
  for (const [a, b] of plinth) box(face, (a + b) / 2, .154, .071, b - a - .058, .561, .196, m.shade);
  for (const s of wings) {
    const x = s * (w / 2 - .539);
    box(face, x, 17.415, .023, .926, 13.187, .165, m.ashlar);
    if ((side === 0 && s > 0) || (side === 2 && s < 0)) {
      for (let i = 1; i < groundJoints.length; i++) {
        const lo = groundJoints[i - 1], hi = groundJoints[i];
        box(face, x, (lo + hi) / 2, .05, 1.122, hi - lo - .023, i % 2 ? .127 : .194, m.stone);
      }
      for (const j of range(11)) box(face, x, 5.937 + j * .437, .037, 1.113, .411, .132, m.trim);
    }
    const u = x - s * (side === 0 && s > 0 ? .753 : 1.03);
    box(face, u, 14.443, .173, .112, 29.151, .125, m.lead);
    for (const y of [1.493, 5.161, 9.989, 14.508, 19.436, 23.669, 28.341])
      box(face, u, y, .119, .182, .099, .291, m.frame);
  }
}

// Miter the cornices around all three returns in plan, so their upper
// surfaces remain unbroken even at the obtuse western corners.
function returnBands(h: House, path: Plan) {
  const section = (d: number) => path.map((_, i) => offsetPoint(path, i, -d));
  for (const i of [1, 2]) {
    const corner = (d: number) => {
      const outline = section(d);
      const end = (j: number) => between(outline[i], outline[j], 1.113 / length(outline[i], outline[j]));
      return [end(i - 1), outline[i], end(i + 1)];
    };
    const points = [...corner(.103), ...corner(-.029).reverse()];
    for (let n = 1; n < groundJoints.length; n++) {
      const a = groundJoints[n - 1], b = groundJoints[n];
      const block = [...corner(n % 2 ? .114 : .147), ...corner(-.049).reverse()];
      h.g.extrude({ points: block }, a + .011, b - a - .023, h.m.stone);
    }
    for (const j of range(11)) h.g.extrude({ points }, 5.7315 + j * .437, .411, h.m.trim);
  }
  const inner = section(-.19);
  for (const [bottom, top, d] of [[5.314, 5.644, .19], [5.644, 5.806, .238], [10.503, 10.814, .211],
    [10.814, 10.898, .292], [23.699, 23.859, .122], [24.245, 24.603, .392], [24.603, 24.748, .483],
    [28.682, 28.932, .249]]) {
    h.g.extrude({ points: [...section(d), ...inner.slice().reverse()] }, bottom, top - bottom, h.m.trim);
  }
}

// Aim the shared light pool in the full five-bay frame. The two low
// beams meet above the cartouche. Two pairs graze the carved spandrels
// and light the recessed colonnade above the projecting main cornice.
function facadeLighting({ f, half }: House) {
  const lamps = wings.flatMap(s => [
    {
      position: f(2.236 * s, 5.866, 6.341), target: f(1.515 * s, 14.311, .131),
      color: [1, .837, .667], intensity: 110, distance: 23.8, angle: .569, penumbra: .881,
    },
    {
      position: f(5.593 * s, 16.272, 5.319), target: f(5.339 * s, 22.988, .184),
      color: [1, .69, .461], intensity: 96, distance: 18.9, angle: .541, penumbra: .857,
    },
    {
      position: f(4.572 * s, 24.943, 2.121), target: f(3.228 * s, 28.621, .166),
      color: [1, .812, .633], intensity: 21, distance: 10.92, angle: .653, penumbra: .929,
    },
  ]);
  return { width: half * 2, height: 32.67, centre: f(0, 14.771, 0), lamps };
}

export function yangtzeInsurance(lots: Lot, material: MaterialFactory, font: Font) {
  const h = yangtzeKit(lots, material, font);
  const { f, g, se, sw, nw, ne, m } = h;
  const footprint: Plan = [se, sw, nw, ne];
  const centre: Point = planPoint(f, 0, -16.36);
  const backing = footprint.map(p => between(p, centre, .119));
  // Only the two front rooms at No. 26 are entered. Maintain the original
  // dark returns around the back and the third floor to roof backing.
  wall(g, backing, -.209, 10.2, m.joint, backing, false);
  g.extrude({ points: backing }, 10.2, 18.555, m.joint);
  g.extrude({ points: footprint }, -.237, .214, m.shade);
  streetLevel(h);
  rusticatedStorey(h);
  officeFront(h);
  loggia(h);
  roof(h);
  h.returns.forEach(({ face, span }, i) => alleyElevation(h, face, span, i));
  returnBands(h, footprint);
  const group = h.group();
  group.userData.facadeLighting = facadeLighting(h);
  return group;
}
