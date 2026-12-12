import { type Group, Matrix4, Vector3 } from 'three';
import { capsule } from '../nxn/speedCube4';
import {
  BLACK_PAD, GRAPHITE, Mold, RESIN, SEAM, turn, VIOLET_RESIN,
} from '../nxn/speedMold';
import { polytopeVerts } from '../polytopeCut';
import { speedPaints, type SpeedAssembly } from '../speedAssembly';
import { triangularShell } from '../speedShell';
import type FtoCube from './FtoCube';
import { faceAxisVec, R_IN } from './ftoGeometry';
import { FACE_NORMAL } from './ftoState';
import { ftoHub, ftoLock } from './speedFtoCore';

// DianSheng Galaxy FTO, 68 mm edge. CN222623629U figs. 3, 6–10 and
// https://note.com/yuji812/n/n2e81d68dfb94 inform the guides and cups.
// Internal dimensions are estimates. Keep the simulator's exact 1/3 cut.
const R = 68 / Math.sqrt(6), cut = R / 3, units = R_IN / R;
const normals = FACE_NORMAL.map((_, i) => faceAxisVec(i));
const octa = polytopeVerts(normals.map(n => ({ n: n.toArray(), d: 1 })));
type Piece = FtoCube['pieces'][number];

// The centroid of the shared triangular contact is the same on both pieces.
// Shift the pair together towards the rim, tangent to the turning plane.
function magnet(m: Mold, n: Vector3, center: Vector3, corner: boolean) {
  const rim = center.length() > 26;
  const p = center.add(center.clone().projectOnPlane(n).setLength(rim ? .65 : 1.22));
  const sleeve = rim ? (corner ? RESIN : VIOLET_RESIN) : GRAPHITE;
  turn(m, n, SEAM, [[-.38, 2.43], [-.127, 2.43], [-.124, 2.16]], 24, p);
  capsule(m, n, p.addScaledVector(n, -.195), 2.32, sleeve);
}

// Curved, flared edge shoe. Bend both faces onto concentric spherical
// tracks so the undercut clears the two layers of triangular guides.
function edgeFoot(m: Mold, axis: Vector3, face: Vector3) {
  const x = face.clone().projectOnPlane(axis).normalize();
  const y = axis.clone().cross(x);
  const profile = [[19.64, 0], [19.64, 5.98], [19.84, 6.32], [20.19, 6.45],
    [21.12, 6.45], [21.44, 6.14], [21.44, 3.96], [21.62, 3.76], [23.78, 3.76]];
  const dirs = Array.from({ length: 36 }, (_, k) => {
    const a = k * Math.PI / 18;
    return x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, .79 * Math.sin(a));
  });
  for (let j = 1; j < profile.length; j++) {
    const [r0, w0] = profile[j - 1], [r1, w1] = profile[j];
    const row = (r: number, w: number) => dirs.map(d => {
      const p = d.clone().multiplyScalar(w);
      p.addScaledVector(axis, Math.sqrt(r * r - p.lengthSq()));
      const normal = d.clone().addScaledVector(y, d.dot(y) * (1 / .79 ** 2 - 1))
        .setLength(r1 - r0).addScaledVector(p, (w0 - w1) / r).normalize();
      return m.vertex(p, normal, GRAPHITE, .6);
    });
    m.link(row(r0, w0), row(r1, w1));
  }
}

function mould(piece: Piece) {
  const m = new Mold();
  const paint = piece.stickerFaces.map(f => normals[f]);
  const single = paint.length === 1;
  const origin = piece.center.clone().divideScalar(units);
  const axis = single ? paint[0] : origin.clone().normalize();
  // A centre is a regular tetrahedron. Edges and corners are regular
  // octahedra with the same edge length and twice its inradius.
  const radius = single ? cut / 2 : cut;
  const faces = normals.filter(n => paint.includes(n) || Math.abs(Math.abs(n.dot(origin) + radius) - cut) < 1e-5);
  const vertices = single ? faces.map(n => n.clone().multiplyScalar(-3)) : octa;
  const balls = vertices.map(d => {
    const tip = origin.clone().addScaledVector(d, radius).length();
    const r = tip > 40 ? 1.08 : tip > 33 ? 1.21 : tip > 26 ? 1.72 : 2.04;
    const center = origin.clone().addScaledVector(d, radius - .15 - r);
    return { center, r, normal: d.clone().normalize(), touches: (n: Vector3) => d.dot(n) > .99 };
  });
  triangularShell(m, {
    faces, balls, axis, paint, pad: BLACK_PAD, join: R - 1.43, compression: .84,
    clearance: single ? 22.56 : paint.length === 2 ? 23.03 : 21.48,
  });
  for (const n of faces) {
    if (paint.includes(n)) continue;
    const p = origin.clone().addScaledVector(n, radius);
    // The innermost two facets of an edge face the mechanism.
    if (p.length() > 20) magnet(m, n, p, paint.length === 4);
  }
  if (single) {
    const foot = origin.clone().projectOnPlane(axis);
    turn(m, axis, GRAPHITE, [[16.15, 0], [16.15, 1.47], [16.38, 1.85], [17.53, 1.85],
      [17.7, 1.66], [17.7, 1.35], [19.96, 1.35]], 24, foot);
  } else if (paint.length === 2) edgeFoot(m, axis, paint[0]);
  else {
    turn(m, axis, GRAPHITE, [[21.8, 1.34], [20.24, 1.34], [20.12, 1.51],
      [20.12, 2.29], [20.39, 2.55], [21.91, 2.55]]);
  }
  return { geometry: m.build(), paint, inverse: frame(piece).invert() };
}

// A home centre and one paint normal determine a proper rotation for
// every copy, including the two centre orbits and the four-colour tips.
function frame(piece: Piece) {
  const z = piece.center.clone().normalize();
  const x = faceAxisVec(piece.stickerFaces[0]).projectOnPlane(z).normalize();
  return new Matrix4().makeBasis(x, z.clone().cross(x), z);
}

export function buildSpeedFto(cube: FtoCube): SpeedAssembly {
  const parts: SpeedAssembly['parts'] = [];
  const shells = new Map<number, ReturnType<typeof mould>>();
  for (const piece of cube.pieces) {
    const { pivot, stickerFaces, homeCapMask } = piece;
    if (!homeCapMask) {
      parts.push({ pivot, geometry: ftoHub(normals) });
    } else if (!stickerFaces.length) {
      // Each hidden tetrahedron already follows its face, slices and regrips.
      const n = piece.center.clone().normalize();
      parts.push({ pivot, geometry: ftoLock(n, octa), offset: n.multiplyScalar(9.6) });
    } else {
      let shell = shells.get(stickerFaces.length);
      if (!shell) {
        shell = mould(piece);
        shells.set(stickerFaces.length, shell);
      }
      const basis = frame(piece).multiply(shell.inverse);
      const stickers = speedPaints(pivot.children[0] as Group);
      const paints = shell.paint.map(d => {
        const face = d.clone().applyMatrix4(basis);
        return stickers.find(s => normals[s.userData.ftoFace].dot(face) > .999)!;
      });
      const offset = piece.center.clone().divideScalar(units);
      parts.push({ pivot, geometry: shell.geometry, paints, basis, offset });
    }
  }
  return { units, parts };
}
