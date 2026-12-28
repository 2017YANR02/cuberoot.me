import * as THREE from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import { pair, seq, type Kit, type Mat } from './space-bund-hami-kit';

// Pier shields retain their empty fields. The swags below the roof
// traverse a deeper path than the two flanking the building inscription.
export function carvings(k: Kit) {
  const { add, bar, box, disc, g, m, solid, street: f } = k;
  // A thin lobed leaf with a raised centre. The same folded surface is
  // visible from the pavement and above, without a duplicate back face.
  const lobes = [[0,.512,.05],[-.669,.795,-.368],[-.617,.209,.191],[-1,-.132,-.361],
    [-.46,-.211,.12],[.087,-1,-.219],[.501,-.188,.156],[1,-.048,-.349],
    [.63,.241,.194],[.801,.683,-.294],[0,.042,.97]];
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(lobes.flat(), 3));
  blade.setAttribute('uv', new THREE.Float32BufferAttribute(lobes.flatMap(([x, y]) => [.5 + .5*x, .5 + .5*y]), 2));
  blade.setIndex(seq(10).flatMap(i => [i, (i + 1) % 10, 10]));

  function leaf(x: number, y: number, z: number, a: number, b: number, d: number, angle: number, mat: Mat) {
    const green = mat === m.ivy || mat === m.tips;
    const geo = (green ? blade.clone() : new THREE.OctahedronGeometry(1)).scale(a, b, d);
    if (green) geo.rotateY(.767 * Math.sin(11*x + 4*y)).rotateX(.657 * Math.cos(27*y + 7.3*z));
    add(f, geo.rotateZ(angle).translate(x, y, z), mat);
  }
  function swag(x: number, y: number, z: number, span: number, fall: number, n: number) {
    const arc = (t: number): Point => [x + span * Math.sin(t) / 2, y - fall * Math.cos(t)];
    const dt = Math.PI / n;
    for (const i of seq(n)) {
      const t = dt * (i - n / 2);
      bar(f, arc(t), arc(t + dt), z + .004 * (i % 2), .029, .04, m.shade);
      const [u, v] = arc(t + dt / 2);
      const angle = Math.atan2(fall * Math.sin(t + dt / 2), span / 2 * Math.cos(t + dt / 2));
      for (const s of pair) {
        leaf(u - .028 * s * Math.sin(angle), v + .028 * s * Math.cos(angle), z + .019,
          .026, .065, .032, angle + s * Math.sign(i + .5 - n / 2) * .83, m.trim);
      }
    }
    for (const s of pair) {
      const u = x + s * span / 2;
      disc(f, u, y, z + .009, .066, .066, .073, m.trim, 10);
      disc(f, u, y, z + .052, .026, .026, .027, m.shade, 8);
      leaf(u + s * .082, y + .046, z + .011, .037, .085, .039, -s * .9, m.trim);
      leaf(u - s * .063, y + .069, z + .013, .03, .081, .034, s * .64, m.trim);
      bar(f, [u + s * .026, y], [u + s * .058, y - .241], z - .015, .037, .045, m.shade);
    }
  }

  // Sweep a fluted console from the lower lip upwards and around
  // the rolled leaf. The folds taper away where it meets the lintel.
  function keystone() {
    const curve = new THREE.CatmullRomCurve3([
      [3.759, .134, .173], [3.769, .246, .201], [3.794, .309, .211], [3.842, .319, .207],
      [3.887, .238, .181], [4.017, .211, .174], [4.137, .248, .206], [4.153, .335, .212],
      [4.055, .373, .218], [4.062, .413, .229], [4.171, .468, .257], [4.253, .398, .262],
      [4.297, .31, .274], [4.308, .111, .283],
    ].map(([y, z, r]) => new THREE.Vector3(y, z, r)));
    const profile = curve.getPoints(35);
    const points = (u: number) => profile.map(({ x: y, y: z, z: r }, j) => {
      const t = j / (profile.length - 1);
      const fold = (.017 * Math.cos(5.2 * Math.PI * u) - .032 * Math.cos(2 * Math.PI * u)) * Math.sin(t * Math.PI);
      const lobe = Math.sin(Math.abs(u) * Math.PI) - .24 * Math.cos(3 * Math.PI * u);
      const lip = Math.exp(-((t - .69) ** 2) / .012);
      return f(u * r, y + lip * .082 * lobe, z + fold - .047 * u ** 2 + lip * .037 * lobe);
    });
    for (const j of seq(24)) ribbon(g, points(j / 12 - 1), points((j + 1) / 12 - 1), m.plaster);
    solid(f, [[-.176,3.766],[.176,3.766],[.238,4.29],[-.238,4.29]], .119, .074, m.shade);
    for (const s of pair) {
      const cap: Face = (u, y, d = 0) => f(s * (.206 + d), y, -s * u);
      disc(cap, -s * .301, 4.185, .008, .104, .125, .068, m.plaster, 16);
      disc(cap, -s * .319, 4.173, .045, .071, .081, .024, m.shade, 12);
    }
  }

  function shield(x: number, y: number, z: number) {
    const field = (radius: number, i: number): Point => {
      const t = Math.PI * i / 16, v = Math.cos(t);
      return [x + .327 * radius * Math.sin(t) * (1 + .128 * v), y + .421 * radius * (v > 0 ? 1 - (1 - v) ** 1.8 : v)];
    };
    const ring = (r: number, d: number) => seq(33).map(i => f(...field(r, i), z + d));
    const path = [[1.13, -.061], [1.05, .043], [.954, .083], [.846, .069], [.785, .009]];
    for (const i of seq(path.length - 1)) {
      const [a, b] = path[i], [c, d] = path[i + 1];
      ribbon(g, ring(a, b), ring(c, d), i === 0 || i === 3 ? m.shade : m.trim);
    }
    const shape = new THREE.Shape(seq(32).map(i => new THREE.Vector2(...field(.79, i))));
    add(f, new THREE.ShapeGeometry(shape).translate(0, 0, z + .011), m.plaster, x);
    for (const s of pair) {
      const dx = x + s * .324;
      disc(f, dx, y + .345, z - .017, .082, .082, .133, m.trim, 12);
      disc(f, dx, y + .345, z + .051, .042, .042, .023, m.shade, 10);
      solid(f, [[dx, y + .318], [dx + s * .079, y + .27], [dx + s * .08, y - .104],
        [dx - s * .131, y - .424], [dx - s * .032, y - .21]], z - .095, .115, m.trim, x);
      disc(f, dx - s * .061, y - .321, z + .012, .057, .057, .061, m.shade, 9);
    }
  }

  function roundel(x: number, y: number, z: number, scale: number) {
    const rings = [[.251, .048], [.21, .065], [.166, .078], [.138, .098], [.065, .107]];
    rings.forEach(([r, d], i) => disc(f, x, y, z + d * .698, scale * r, scale * r, d, i % 2 ? m.trim : m.shade, 18));
    for (const s of pair) for (const k of [-1, 0, 1]) {
      const a = s * .53 + k * .37;
      leaf(x + s * .318, y + k * .093, z + .046, .046, .096, .036, a, m.trim);
    }
  }

  function corbel(x: number, y: number, z: number, width: number, out: number, drop: number) {
    const side: Face = (u, v, d = 0) => f(x + d, y + v, z - u);
    const profile: Point[] = [[.04, .02], [-.989, .02], [-.98, -.147], [-.932, -.25], [-.868, -.308],
      [-.78, -.34], [-.342, -.4], [-.217, -.473], [-.153, -.586], [-.13, -.831], [-.051, -.986], [.04, -.986]];
    solid(side, profile.map(([u, v]) => [u * out, v * drop]), -width / 2, width, m.plaster);
    box(f, x, y - .043, z + out * .475, width + .071, .114, out + .11, m.trim);
    for (const s of pair) {
      disc(side, -out * .812, -drop * .191, s * width / 2, drop * .147, drop * .147, .045, m.shade);
      disc(side, -out * .812, -drop * .191, s * (width / 2 + .019), drop * .097, drop * .097, .032, m.trim);
    }
    box(f, x, y - drop * .514, z + .106, width * .7, .056, .207, m.shade);
    box(f, x, y - drop * .84, z + .069, width * .52, drop * .32, .143, m.trim);
    for (const s of pair) bar(f, [x - s * width * .19, y - drop * .71], [x + s * width * .19, y - drop * .87],
      z + .147 + s * .002, .018, .033, m.shade);
  }

  // Sparse shoots interrupt the straight balcony parapets. Each tuft
  // has a smooth core with a few individual leaves along its silhouette.
  function ivy(x: number, y: number, z: number, width: number, fall: number) {
    const count = Math.ceil(width * 7.2);
    const random = (i: number) => THREE.MathUtils.euclideanModulo(Math.sin(i * 42.423 + x * 8.1 + y) * 2753.311, 1);
    for (let i = 0; i < count; i++) {
      const u = x + ((i + .5) / count - .5) * width, v = y + .126 * random(i);
      const spread = .128 + .061 * random(i + .4);
      const mass = .135 + .104 * random(i + .28);
      const tuft = new THREE.IcosahedronGeometry(1);
      tuft.setAttribute('normal', tuft.getAttribute('position').clone());
      g.add(tuft.scale(spread, mass, .164).rotateY(i * .68), m.ivy, f(u, v, z - .136));
      // A few leaves break the top and front silhouettes of every tuft.
      for (const j of seq(5)) {
        const a = random(i + .448 * j), t = j * 1.427 + 1.17 * i;
        leaf(u + .088 * Math.sin(t), v + mass * (.65 - .483 * Math.cos(t)), z - .041 + .088 * Math.cos(t),
          .045 + .032 * a, .069 + .038 * a, .021, t * .87, a < .365 ? m.tips : m.ivy);
      }
      const drop = fall * (.135 + .95 * random(i + .6) ** 1.32), leaves = Math.ceil(drop * 11);
      const shoot = (t: number, offset: number) => f(u + .067 * Math.sin(i + t * 3.85) + offset, v - t * drop, z + .061 + .02 * Math.sin(t * 4 + i));
      const positions = seq(leaves + 1);
      ribbon(g, positions.map(j => shoot(j / leaves, .006)), positions.map(j => shoot(j / leaves, -.006)), m.ivy);
      for (const j of positions) {
        const a = random(i * 3 + j + .3), t = j / leaves, s = j % 2 ? 1 : -1;
        const dx = .067 * Math.sin(i + t * 3.85) + .038 * s;
        leaf(u + dx, v - t * drop, z + .047 + a * .038, .042 + .032 * a, .078 + .031 * a, .024,
          s * (.322 + a * 1.04), random(i + t + .81) < .794 ? m.ivy : m.tips);
      }
    }
  }
  return { swag, shield, roundel, corbel, ivy, keystone };
}
