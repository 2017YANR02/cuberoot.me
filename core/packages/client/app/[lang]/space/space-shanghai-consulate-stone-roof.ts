import * as THREE from 'three';
import { both, each, east, eastBay, gallery, portico, relocate, river, south, tower, west }
  from './space-bund-consulate-craft';
import { front, localFace, onFace, sides, type Face, type Plan } from './space-shanghai-block';
import type { Carving } from './space-shanghai-consulate-stone-carving';
import type { Vec3 } from './space-state';

// The front rail already has eight oval openings. Return its pierced stone
// between the three existing posts on each side of the projecting balcony.
function gableReturns(c: Carving) {
  const { g, m, oval, ball, escutcheon } = c;
  const f = relocate(river, portico, .064);
  for (const i of each(8)) oval(f, (i - 3.5) * .435, 13.613, 1.413, .171, .222, .019, m.stone);
  for (const s of both) {
    const x = s * 1.974;
    const along = localFace(portico + x, south + .064, -s * Math.PI / 2);
    for (const middle of [.474, .868]) {
      const bay = relocate(along, -s * middle);
      const panel = new THREE.Shape();
      panel.moveTo(-.149, -.301).lineTo(.149, -.301).lineTo(.149, .301).lineTo(-.149, .301).closePath();
      const hole = new THREE.Path();
      hole.absellipse(0, 0, .131, .193, 0, 2 * Math.PI, true);
      panel.holes.push(hole);
      const cast = new THREE.ExtrudeGeometry(panel, { depth: .149, bevelEnabled: false, curveSegments: 6 });
      onFace(g, bay, cast.translate(0, 13.613, -.074), m.stone);
      oval(bay, 0, 13.613, .078, .147, .215, .017, m.light);
    }
    escutcheon(f, x, 13.601, 1.544, .753);
    // Carved collars on the stone urns, seated on the existing curved bowl.
    for (const [y, r, section] of [[14.35, .15, .016], [14.52, .274, .018], [14.589, .273, .014]]) {
      const ring = new THREE.TorusGeometry(r, section, 5, 18).rotateX(Math.PI / 2);
      g.add(ring, m.light, f(x, y, 1.329));
    }
    for (const hand of both) ball(f, x + hand * .144, 14.339, 1.464, .053, .056, .052, m.stone);
  }
}

// A pair of rolled lips and projecting elbows sit in front of the original
// fascia. Each stirrup meets an existing hanger at the same spacing.
function gutter(c: Carving, face: Face, start: number, end: number, skipPortico = false) {
  const { m, roll, rod } = c;
  const spans = skipPortico ? [[start, portico - 2.47], [portico + 2.47, end]] : [[start, end]];
  for (const [a, b] of spans) {
    for (const h of [13.139, 13.231]) rod(face, [a, h, .402], [b, h, .402], .053, m.stone, .053, true);
  }
  const count = Math.floor((end - start) / .889);
  for (const k of each(count)) {
    const u = start + (end - start) * (k + .5) / count;
    if (skipPortico && Math.abs(u - portico) < 2.57) continue;
    roll(face, [[u, 13.287, .361], [u, 13.278, .45], [u, 13.247, .476],
      [u, 13.124, .477], [u, 13.076, .448], [u, 13.042, .336], [u, 13.021, .173]], .024, m.gray, 9);
  }
}

// On the east wing the red hoods turn at the shoulders. Sampling the same
// eighteen stations as the existing cap avoids a floating line at the kink.
function dormerLips(c: Carving) {
  const { m, fired, oak, box, rod, ring, roll } = c;
  const r = 1.027, spring = 14.663;
  for (const x of [9.996, 14.311, 18.626]) {
    const face = relocate(gallery, x, .012);
    const point = (i: number, d: number, size: number, z: number): Vec3 => {
      const a = Math.PI * (i / 18 - .5), t = Math.sin(a);
      const curve = Math.cos(a) - .131 * Math.exp(-18 * (Math.abs(t) - .698) ** 2);
      return [t * (r + d) * size, spring + (.772 + d) * curve, z];
    };
    roll(face, each(19).map(i => point(i, .193, 1.088, !i || i === 18 ? .177 : .218)), .027, fired, 30);
    for (const k of each(17)) {
      const i = k + 1;
      rod(face, point(i, .227, 1.099, -.123), point(i, .227, 1.099, .226), .018, m.seam);
      rod(face, point(i, .218, 1.098, .227), point(i, .154, 1.078, .221), .016, m.seam);
    }
    for (const s of both) {
      box(face, s * (r - .071), 14.158, .099, .027, .966, .039, oak);
      box(face, s * (r / 3 + .039), 14.158, .098, .02, .974, .034, oak);
    }
    ring(face, 0, spring, .079, r - .072, .7, .022, .033, oak);
    box(face, 0, spring - .041, .104, 2 * r - .122, .025, .036, oak);
    box(face, 0, 13.526, .288, 2 * r + .411, .062, .076, fired);
    box(face, 0, 13.483, .253, 2 * r + .376, .029, .075, m.edge);
  }
}

function cupolaDetails(c: Carving) {
  const { m, lathe, roll, box, ring, slab } = c;
  const cz = -.843;
  const drum: Plan = each(8).map(i => {
    const a = (2 * i + 1) * Math.PI / 8;
    return [tower + 1.793 * Math.cos(a), cz + 1.793 * Math.sin(a)];
  });
  sides(drum, (a, b) => {
    const f = front(a, b);
    // Close the reveal under each round shaft at the square roof terrace.
    lathe(f, -.67, .043, 21.239, 21.314, .264, m.stone, .264, 12);
    lathe(f, -.67, .043, 21.308, 21.392, .253, m.light, .224, 12);
    lathe(f, -.67, .043, 21.371, 21.414, .235, m.gray, .231, 12);
    ring(f, 0, 23.026, .074, .263, .29, .063, .066, m.lead);
    slab(f, [[-.062, 23.431], [.062, 23.431], [.093, 23.873], [-.093, 23.873]], -.006, .191, m.stone);
    box(f, 0, 23.476, .174, .144, .046, .061, m.light);
    box(f, 0, 21.571, .132, .681, .053, .131, m.light);
  });
  // White rainwater offsets on the two visible drum corners. Leave the
  // existing flag, terrace railings, copper seams and cupola silhouette alone.
  for (const angle of [Math.PI / 8, -3 * Math.PI / 8]) {
    const corner = localFace(tower, cz, angle);
    roll(corner, [[0, 21.238, 2.087], [0, 21.367, 2.094], [0, 22.644, 2.08],
      [0, 23.527, 2.077], [0, 23.647, 2.099], [0, 23.775, 2.18], [0, 24.065, 2.178],
      [0, 24.165, 2.133]], .042, m.light, 22);
    for (const [h, d] of [[21.428, 2.093], [22.606, 2.08], [23.527, 2.077]]) {
      lathe(corner, 0, d, h, h + .051, .056, m.gray, .056, 9);
      box(corner, 0, h + .026, d - .097, .076, .038, .173, m.gray);
    }
  }
}

export function roofCarving(c: Carving) {
  gableReturns(c);
  gutter(c, river, west - .311, eastBay - .311, true);
  gutter(c, gallery, eastBay - .311, east + .311);
  dormerLips(c);
  cupolaDetails(c);
}
