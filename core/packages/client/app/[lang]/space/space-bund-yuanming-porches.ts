import * as THREE from 'three';
import { localFace, onFace, planPoint, type Face, type Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { aperture, arc, chamfer, moved, pair, seq, type Kit, type Light, type Mat } from './space-bund-yuanming-kit';

// The camera can pass within arm's reach of the tapered brick columns.
// A continuously changing tangent would stretch the wall shader across
// them. Wrap each course explicitly, with staggered 5 mm mortar joints.
function shaftCourses() {
  const position: number[] = [], normal: number[] = [], uv: number[] = [];
  const joint = .013, pitch = Math.PI / 3;
  const vertex = (a: number, y: number) => {
    const r = .197 - (y - 1.814) * .0137;
    position.push(r * Math.sin(a), y, r * Math.cos(a));
    normal.push(.999906 * Math.sin(a), .0137, .999906 * Math.cos(a));
    uv.push(a * r, y);
  };
  for (const i of seq(22)) for (const j of seq(6)) {
    const start = (j + .5 * (i % 2)) * pitch + joint;
    const y = 1.815 + i * .078;
    for (let h = 0; h < 2; h++) {
      const a = start + h * (pitch / 2 - joint), b = a + pitch / 2 - joint;
      vertex(a, y); vertex(b, y); vertex(a, y + .072);
      vertex(a, y + .072); vertex(b, y); vertex(b, y + .072);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// Four stone columns frame the stair. Around the two curved porches the
// shafts are red brick, with only the bases and carved capitals in stone.
function ionic(k: Kit, f: Face, porch: boolean) {
  const { g, m, box, post, section } = k;
  const rings = (profile: Point[], mat: Mat) =>
    g.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 12), mat, f(0, 0));
  box(f, 0, 1.548, 0, .489, .07, .489, m.granite);
  rings([[.238, 1.58], [.245, 1.618], [.24, 1.655], [.203, 1.692], [.196, 1.764], [.22, 1.787],
    [.222, 1.81], [.177, 1.83]], m.stone);
  if (porch) {
    post(f, 0, 2.688, 0, .189, 1.743, m.stone, .165, 12);
    g.add(shaftCourses(), m.red, f(0, 0));
  } else post(f, 0, 2.688, 0, .197, 1.743, m.capital, .173, 18);
  rings([[.169, 3.509], [.191, 3.541], [.193, 3.571], [.177, 3.583], [.21, 3.673], [.246, 3.728],
    [.242, 3.778], [.291, 3.798]], m.capital);
  box(f, 0, 3.836, 0, .579, .09, .501, m.stone);
  box(f, 0, 3.737, .202, .412, .125, .071, m.capital);
  if (!porch) for (const i of [-1, 0, 1]) {
    const egg = new THREE.SphereGeometry(1, 6, 4).scale(.031, .047, .023);
    onFace(g, f, egg.translate(i * .066, 3.743, .237), m.stone);
  }
  for (const s of pair) {
    const x = s * .194;
    onFace(g, f, new THREE.CylinderGeometry(.101, .101, .435, 12).rotateX(Math.PI / 2)
      .translate(x, 3.71, .032), m.stone);
    const scroll = (dr: number): Point[] => seq(20).map(i => {
      const t = i * .468, r = .099 - i * .004 + dr;
      return [x + s * r * Math.sin(t), 3.71 + r * Math.cos(t)];
    });
    section(f, [...scroll(0), ...scroll(-.014).reverse()], .248, .019, m.capital);
    section(f, [[0, 3.677], [s * .046, 3.721], [s * .074, 3.694],
      [s * .045, 3.64], [0, 3.604]], .187, .065, m.stone);
  }
}

function plaque(k: Kit, f: Face) {
  const { label, box, m } = k;
  const x = -2.856, u = 2.867;
  box(f, x, 1.719, .024, .592, .484, .051, m.lime);
  label(f, labels.bundHistoricBuilding.slice(3), x, 1.884, .048, .345, .043, m.ink, .009);
  label(f, labels.bundYuanmingyuan + '115', x, 1.785, .048, .28, .036, m.ink, .009);
  box(f, x, 1.841, .052, .343, .008, .008, m.iron);
  for (const i of seq(6)) box(f, x - .019, 1.731 - .031 * i, .052, i === 5 ? .239 : .429, .009, .008, m.iron);
  box(f, x + .225, 1.561, .052, .046, .046, .008, m.iron);
  // Keep the fine interpretive text abstract below the two legible headings.
  box(f, u, 2.077, .036, .439, .659, .072, m.iron);
  box(f, u, 2.077, .075, .412, .63, .008, m.paint);
  label(f, labels.bundYuanmingyuanApartments, u, 2.106, .077, .197, .039, m.ink, .009);
  box(f, u, 2.338, .081, .122, .012, .008, m.iron);
  box(f, u, 2.313, .081, .206, .008, .008, m.iron);
  for (const i of seq(5)) box(f, u, 2.04 - .039 * i, .081, i === 4 ? .187 : .301, .009, .008, m.iron);
}

export function apartmentDoor(k: Kit, f: Face) {
  const { g, box, m, section, band, label } = k;
  const portal = moved(f, 0, -.083);
  const arch: Light = [0, 1.952, .36, 2.81, .861];
  const pier = 1.721, spacing = .297;
  // The public sightline ends on the first run of the historic dark timber
  // stair. Return the walls into this reveal, leaving the doors open.
  box(f, 0, 2.108, -5.849, 4.422, 4.257, .173, m.ink);
  box(f, 0, 3.906, -2.89, 4.45, .177, 5.857, m.stone);
  box(f, 0, .187, -2.568, 4.468, .52, 5.267, m.granite);
  for (const i of seq(3)) {
    const h = .149 * (i + 1), z = .789 - .31 * i;
    const run = i === 2 ? z - .0655 : .31;
    box(f, 0, h / 2 - .04, z - run / 2, 2.7, h + .08, run, m.granite);
    box(f, 0, h - .019, z - .003, 2.712, .046, .046, m.stone);
  }
  for (const i of seq(13)) {
    const h = .615 + .174 * i, z = -2.108 - .265 * i;
    box(f, 0, h - .09, z - .146, 1.82, .192, .284, m.timber);
    box(f, 0, h, z, 1.852, .031, .085, m.oak);
  }
  for (const s of pair) {
    const u = s * pier;
    box(f, s * 2.292, 2.03, -2.68, .159, 4.12, 5.398, m.lime);
    box(f, s * 1.711, 2.13, -3.722, 1.581, 3.507, 4.17, m.joint);
    g.beam(f(s * .896, 1.437, -2.1), f(s * .896, 3.535, -5.318), .085, m.oak, .085, true);
    for (const i of seq(7)) box(f, s * .904, .965 + i * .348, -2.12 - i * .53, .062, 1.017, .069, m.oak);
    box(f, s * .95, 1.655, -1.456, .111, 2.426, .874, m.timber);
    const leaf = localFace(s * .893, -1.456, s * Math.PI / 2);
    for (const t of pair) box(leaf, t * .344, 1.642, .009, .051, 2.187, .037, m.oak);
    for (const y of [.556, 1.211, 2.713]) box(leaf, 0, y, .012, .654, .046, .045, m.oak);
    box(f, s * .817, 1.372, -.973, .026, .99, .028, m.gold);
    for (const y of [.89, 1.852]) box(f, s * .863, y, -.973, .13, .031, .032, m.gold);
    k.post(f, s * .899, .98, -2.111, .058, 1.104, m.timber);
    g.add(new THREE.SphereGeometry(.073, 8, 5), m.oak, f(s * .899, 1.523, -2.111));
    box(f, s * 1.97, 2.476, -.935, .11, .34, .11, m.lit);
    box(f, u, .703, -.497, .963, 1.614, 1.164, m.brick);
    box(f, u, 1.453, -.446, 1.035, .134, 1.274, m.stone);
    box(f, u, 1.352, -.449, .999, .066, 1.235, m.terra);
    for (const x of [pier - spacing, pier + spacing]) ionic(k, moved(portal, s * x, .052), false);
    // Run the pipe outside the overhanging scrolls and plinth returns.
    k.drain(f, s * (pier + spacing + .381), 16.839);
  }
  section(f, [[-2.224, .316], [-2.224, 3.881], [2.224, 3.881], [2.224, .316]],
    -1.182, .167, m.timber, [aperture(arch)]);
  const transom = arc(0, 2.81, .976, .861, 24);
  section(f, transom, -1.121, .061, m.glass[3]);
  const round = (d: number) => arc(0, 2.81, .913 + d, .773 + d, 24);
  section(f, [...round(0), ...round(.201).reverse()], -1.068, .133, m.oak);
  for (const d of [.015, .154])
    section(f, [...round(d), ...round(d + .025).reverse()], -.944, .043, m.timber);
  const beads = round(.096);
  for (const [x, y] of beads.slice(1, -1))
    g.add(new THREE.SphereGeometry(.032, 6, 4), m.timber, f(x, y, -.929));
  box(f, 0, 2.819, -1.002, 2.12, .129, .18, m.timber);
  label(f, '115', 0, 2.814, -.914, .173, .057, m.paint, .009);
  box(f, 0, 3.236, -1.031, .105, .869, .139, m.timber);
  for (const s of pair) {
    box(f, 1.042 * s, 1.626, -1.01, .136, 2.442, .167, m.oak);
    for (const t of pair) box(f, s * 1.042 + t * .032, 1.625, -.924, .019, 2.317, .026, m.timber);
    box(f, s * 1.042, 2.757, -.932, .195, .097, .114, m.oak);
    box(f, 1.319 * s, 2.193, -.985, .353, 1.094, .092, m.glass[1]);
    for (const t of pair) box(f, 1.319 * s + t * .181, 2.193, -.926, .031, 1.117, .073, m.timber);
    for (const y of [3.143, 3.631]) box(f, 1.344 * s, y, -.986, .313, y > 3.5 ? .16 : .441, .082, m.glass[3]);
    // Paired slender menu frames stand just inside the stone landing.
    const p = s * .976;
    for (const t of pair) box(f, p + t * .133, 1.062, -.186, .013, 1.235, .018, m.granite);
    box(f, p, .455, -.185, .301, .016, .188, m.iron);
    box(f, p, 1.492, -.184, .277, .389, .025, m.granite);
    box(f, p, 1.492, -.17, .25, .366, .012, s < 0 ? m.ink : m.lime);
    for (const i of seq(4)) box(f, p, 1.543 - i * .041, -.16, i === 3 ? .112 : .169, .009, .01,
      s < 0 ? m.stone : m.iron);
  }
  band(portal, 0, 4.126, 4.463, .512, .154, m.stone);
  band(portal, 0, 4.423, 4.502, .082, .182, m.capital);
  band(portal, 0, 4.563, 4.5, .201, .123, m.stone);
  band(portal, 0, 4.731, 4.527, .148, .207, m.granite);
  label(portal, labels.bundYuanmingyuanApartments, 0, 4.127, .15, 2.156, .222, m.ink, .028, .68);
  label(portal, 'YUANMINGYUAN APARTMENTS', 0, 5.108, -.041, 4.221, .137, m.ink, .035, .347);
  plaque(k, f);
}

// Shallow semi-circular porches turn the two chamfers. Their
// centres lie just behind the diagonal wall, so both fit inside the street
// and alley lines. The north shop sign follows the curve of its stone band.
export function cornerPorch(k: Kit, face: Face, north: boolean) {
  const { g, m, box, label, band, section } = k;
  const radius = 1.692;
  const curve = (r: number): Face => (u, y, z = 0) =>
    face((r + z) * Math.sin(u / r), y, (r + z) * Math.cos(u / r) - .114);
  const sweep = (inner: number, outer: number, y: number, h: number, mat: Mat, limit = Math.PI / 2) => {
    const ring = (r: number) => seq(23).map(i => planPoint(curve(r), r * limit * (i / 11 - 1)));
    const path = ring(outer);
    if (inner > 0) path.push(...ring(inner).reverse());
    g.extrude({ points: path }, y, h, mat);
  };
  const tangent = (a: number, r: number) => {
    const p = curve(r)(a * r, 0), q = curve(r)(a * r + .001, 0);
    return localFace(p[0], p[2], Math.atan2(q[2] - p[2], q[0] - p[0]));
  };
  for (const s of pair) {
    box(face, 1.483 * s, 1.954, -.183, chamfer - .924, 4.062, .383, m.brick);
    // One continuous curved pedestal per pair. Shortening the angular
    // extent of the inner ring keeps the first riser clear of both piers.
    const pedestal = (y: number, h: number, over: number, mat: Mat) => {
      const rim = (r: number, start: number) => seq(9).map(i =>
        planPoint(curve(r), r * s * (start + (Math.PI / 2 - start) * i / 8)));
      g.extrude({ points: [...rim(1.714 + over, .536 - over), ...rim(1.119 - over, .573 - over).reverse()] }, y, h, mat);
    };
    pedestal(-.08, 1.392, 0, m.brick);
    pedestal(1.307, .083, .021, m.terra);
    pedestal(1.383, .068, .046, m.stone);
    pedestal(1.448, .07, .076, m.capital);
    for (const a of [.747, 1.282]) ionic(k, tangent(s * a, 1.431), true);
    if (north) {
      const bed = (r: number) => seq(10).map(i => planPoint(curve(r), r * s * (.304 + i * .139)));
      g.extrude({ points: [...bed(1.18), ...bed(1.441).reverse()] }, 5.619, .341, m.joint);
    }
  }
  sweep(0, 1.814, -.089, .239, m.granite);
  sweep(0, 1.556, .141, .159, m.stone, 1.48);
  sweep(0, 1.313, .292, .167, m.granite, 1.518);
  box(face, 0, .182, -.141, 2.063, .549, .668, m.granite);
  sweep(0, radius - .133, 3.847, .073, m.brick);
  sweep(0, radius, 3.873, .54, m.stone);
  sweep(0, radius + .021, 4.4, .355, m.terra);
  sweep(radius - .023, radius + .057, 4.408, .043, m.red);
  sweep(0, radius + .102, 4.746, .127, m.granite);
  sweep(0, radius + .038, 4.869, .067, m.stone);
  sweep(1.401, radius - .035, 4.927, .941, m.brick);
  sweep(1.354, radius + .041, 5.85, .094, m.granite);
  // The frieze alternates broad palmettes with little involute scrolls.
  for (const i of seq(11)) {
    const t = tangent((i - 5) * Math.PI / 11, radius + .014);
    box(t, 0, 4.549, .025, .044, .183, .119, m.red);
    box(t, 0, 4.706, .039, .289, .044, .146, m.red);
    for (const s of pair) {
      const leaf: Point[] = [[.012, 4.491], [.059, 4.549], [.122, 4.589], [.144, 4.648],
        [.129, 4.68], [.084, 4.699], [.041, 4.674], [.01, 4.693], [.015, 4.618],
        [.06, 4.637], [.09, 4.619], [.067, 4.589]];
      section(t, leaf.map(([x, y]) => [x * s, y]), -.017, .116, m.red);
      const scroll = (dr: number): Point[] => seq(14).map(j => {
        const a = j * .55, r = .057 - j * .003 + dr;
        return [s * (.172 - r * Math.sin(a)), 4.497 - r * Math.cos(a)];
      });
      section(t, [...scroll(0), ...scroll(-.013).reverse()], -.021, .079, m.red);
    }
  }
  if (north) {
    label(curve(radius), 'BEAST ' + labels.bundBeast, 0, 4.148, -.008, 1.942, .215, m.gold, .046, .052);
  }
  // Black paneled shop doorway and a glazed transom behind the columns.
  const door = moved(face, 0, -.246);
  if (north) {
    // Keep the jambs, fanlight and granite sill around the open iron leaf.
    for (const s of pair) box(door, s * .766, 2.232, -.144, .488, 3.691, .266, m.black);
    box(door, 0, 3.507, -.144, 1.046, 1.141, .266, m.black);
  } else box(door, 0, 2.232, -.144, 2.02, 3.691, .266, m.black);
  for (const s of pair) {
    box(door, s * .562, 1.688, .047, .104, 2.479, .128, m.iron);
    box(door, s * .767, 2.232, .006, .291, 1.475, .051, m.glass[north ? 2 : 0]);
    box(door, s * .766, 1.004, .053, .284, 1.048, .11, m.timber);
    box(door, s * .766, 1.486, .086, .317, .068, .12, m.stone);
    box(door, s * .947, 2.117, .061, .098, 3.382, .147, m.iron);
  }
  if (!north) {
    for (const y of [1.018, 1.856]) {
      box(door, 0, y, .025, .86, .713, .092, m.iron);
      box(door, 0, y, .082, .765, .618, .087, m.black);
      for (const s of pair) {
        box(door, s * .35, y, .128, .038, .545, .039, m.iron);
        box(door, 0, y + s * .284, .127, .738, .032, .047, m.iron);
      }
    }
    box(door, 0, 1.856, .126, .218, .128, .041, m.iron);
    box(door, 0, 1.856, .144, .177, .091, .021, m.black);
    section(door, aperture([0, .895, 2.352, 2.49, .369]), -.011, .076, m.iron);
    section(door, aperture([0, .74, 2.423, 2.495, .276]), .059, .024, m.glass[1]);
    box(door, 0, 2.345, .077, .982, .072, .142, m.iron);
    box(door, -.417, 1.686, .174, .032, .348, .041, m.gold);
    for (const y of [1.523, 1.85]) box(door, -.417, y, .101, .041, .031, .146, m.gold);
  }
  for (const i of seq(5)) box(door, (i - 2) * .344, 3.335, .022, .298, .51, .076, m.glass[north ? 3 : 2]);
  box(door, 0, 3.339, .059, 1.74, .045, .078, m.iron);
  band(door, 0, 3.01, 1.877, .112, .125, m.black);
  band(door, 0, 3.756, 1.875, .32, .17, m.iron);
  band(door, 0, .415, 1.835, .086, .222, m.granite);
  if (north) {
    for (const s of pair) box(face, s * .461, 3.841, .868, .107, .023, .093, m.lit);
  } else {
    k.post(face, 0, 3.752, .669, .041, .222, m.iron);
    g.add(new THREE.SphereGeometry(.196, 12, 7), m.lit, face(0, 3.504, .669));
    k.post(face, 0, 3.541, .669, .199, .033, m.iron, .199, 12);
  }
}
