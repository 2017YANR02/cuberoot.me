import { type Group, Matrix4, Vector3 } from 'three';
import { capsule } from '../nxn/speedCube4';
import {
  BLACK_PAD, GRAPHITE, Mold, paintSurface, RESIN, SEAM, turn, VIOLET_RESIN,
} from '../nxn/speedMold';
import { polytopeVerts } from '../polytopeCut';
import { speedPaints, type SpeedAssembly } from '../speedAssembly';
import { triangularShell } from '../speedShell';
import type FtoCube from './FtoCube';
import { resin, sampledPaint } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';
import { faceAxisVec, FTO_COLORS, R_IN } from './ftoGeometry';
import { FACE_NORMAL, FACE_TOKEN } from './ftoState';
import { ftoHardware, type FtoHardware, ftoHub, ftoLock, ftoScrew } from './speedFtoCore';

// DianSheng Galaxy FTO, 68 mm edge. CN222623629U figs. 3, 6–10 and
// https://note.com/yuji812/n/n2e81d68dfb94 inform the guides and cups.
// Internal dimensions are estimates. Keep the simulator's exact 1/3 cut.
const R = 68 / Math.sqrt(6), cut = R / 3, units = R_IN / R;
const normals = FACE_NORMAL.map((_, i) => faceAxisVec(i));
const octa = polytopeVerts(normals.map(n => ({ n: n.toArray(), d: 1 })));
type Piece = FtoCube['pieces'][number];

// The centroid of the shared triangular contact is the same on both pieces.
// Shift the pair together towards the rim, tangent to the turning plane.
function magnet(m: Mold, n: Vector3, center: Vector3, corner: boolean, hw: FtoHardware) {
  const rim = center.length() > 26;
  if (!hw.magnetic || (hw.qiyi && !rim)) return;
  const p = center.add(center.clone().projectOnPlane(n).setLength(rim ? .65 : 1.22));
  if (hw.neo) {
    // NEO 07 and 15 show blue and violet sleeves beneath the rubbing
    // faces. The nickel disk sits under the tinted shoulder.
    const tint = hw.clear ? hw.primary : corner ? resin.sapphire : rim ? resin.amethyst : resin.ruby;
    turn(m, n, tint, [[-1.94, 0], [-1.94, 1.94], [-.16, 1.94], [-.045, 1.78],
      [-.045, 1.38], [-.16, 1.25]], 20, p, .74);
    turn(m, n, resin.nickel, [[-1.74, 1.26], [-.15, 1.26], [-.076, 1.13], [-.076, 0]], 20, p);
    return;
  }
  const sleeve = hw.dayan || hw.qiyi ? hw.primary : rim ? (corner ? RESIN : VIOLET_RESIN) : GRAPHITE;
  turn(m, n, SEAM, [[-.38, 2.43], [-.127, 2.43], [-.124, 2.16]], 24, p);
  capsule(m, n, p.addScaledVector(n, -.195), 2.32, sleeve);
}

// On SengSo 09 the disc is retained behind the rubbing plane. Show the
// loose insert and socket only after the last part of the explosion.
function insetMagnet(n: Vector3, p: Vector3, material: number) {
  const m = new Mold();
  turn(m, n, material, [[-2.76, 0], [-2.76, 1.48], [-2.63, 1.56], [-.88, 1.56],
    [-.74, 1.43], [-.74, 1.28], [-2.41, 1.28]], 16, p, .81);
  turn(m, n, resin.nickel, [[-2.46, 1.24], [-.63, 1.24], [-.51, 1.14], [-.51, 0]], 16, p, .89);
  return { geometry: m.build(), direction: n };
}

// Rounded square recess on the back of a four-colour corner (SengSo 05, NEO 07).
// The outer lip and the inside wall follow concentric spherical tracks.
function cornerSocket(m: Mold, n: Vector3, paint: Vector3[], material: number) {
  const profile = [[23.49, 6.18], [20.02, 6.63], [19.74, 6.41], [19.63, 5.94],
    [19.63, 4.46], [19.79, 4.21], [20.08, 4.12], [23.42, 4.12]];
  for (const face of paint) {
    const x = face.clone().projectOnPlane(n).normalize().negate();
    const y = n.clone().cross(x);
    const rows = profile.map(([radius, half]) => Array.from({ length: 13 }, (_, j) => {
      const t = j / 6 - 1;
      const p = x.clone().addScaledVector(y, t).multiplyScalar(half / (1 + t ** 6) ** (1 / 6));
      return p.addScaledVector(n, Math.sqrt(radius ** 2 - p.lengthSq()));
    }));
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1], b = rows[j];
      const vertices = (row: Vector3[]) => row.map((p, k) => {
        const tangent = row[Math.min(12, k + 1)].clone().sub(row[Math.max(0, k - 1)]);
        const normal = tangent.cross(a[k].clone().sub(b[k])).normalize();
        return m.vertex(p, normal, material, j > 5 ? .51 : .78);
      });
      const top = vertices(a), bottom = vertices(b);
      for (let k = 1; k < top.length; k++) {
        m.triangle(top[k - 1], top[k], bottom[k]);
        m.triangle(top[k - 1], bottom[k - 1], bottom[k]);
      }
    }
  }
}

// SengSo 05 and 10 show a wide, curved sliding wing on a narrow neck.
// An axial seam splits the shoe between the two coloured edge shells.
function splitShoe(m: Mold, axis: Vector3, x: Vector3, y: Vector3) {
  // Distance along the edge, half-thickness and half-span of the wing.
  const sections = [[15.12, 0, 0], [15.12, 2.98, 4.66], [15.36, 3.21, 4.87],
    [16.04, 3.27, 4.87], [16.23, 3.14, 4.72], [16.23, 2.58, 3.96],
    [16.83, 2.58, 4.11], [16.83, 3.3, 6.42], [17.01, 3.44, 6.63],
    [17.57, 3.44, 6.63], [17.72, 3.25, 6.42], [17.72, 2.61, 4.27],
    [18.46, 2.61, 4.31], [18.46, 3.84, 8.01], [18.63, 4, 8.19],
    [19.14, 4, 8.19], [19.31, 3.76, 8.01], [19.31, 1.54, 2.28],
    [22.34, 1.54, 2.28], [23.04, 2.05, 2.72]];
  for (const side of [1, -1]) {
    const rows = sections.map(([radius, width, span]) => Array.from({ length: 17 }, (_, i) => {
      const angle = (i - 8) * Math.PI / 16;
      const u = side * width * Math.cos(angle), v = span * Math.sin(angle);
      return x.clone().multiplyScalar(u).addScaledVector(y, v)
        .addScaledVector(axis, Math.sqrt(radius * radius - u * u - v * v));
    }));
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1], b = rows[j];
      const vertices = (row: Vector3[]) => row.map((p, k) => {
        const tangent = b[Math.min(16, k + 1)].clone().sub(b[Math.max(0, k - 1)]);
        const normal = tangent.cross(b[k].clone().sub(a[k])).normalize().multiplyScalar(side);
        return m.vertex(p, normal, paintSurface(side > 0 ? 0 : 1), .79);
      });
      const top = vertices(a), bottom = vertices(b);
      for (let k = 1; k < top.length; k++) {
        m.triangle(top[k - 1], top[k], bottom[k]);
        m.triangle(top[k - 1], bottom[k - 1], bottom[k]);
      }
    }
  }
}

// Curved, flared edge shoe. Bend both faces onto concentric spherical
// tracks so the undercut clears the two layers of triangular guides.
function edgeFoot(m: Mold, axis: Vector3, face: Vector3, hw: FtoHardware) {
  const x = face.clone().projectOnPlane(axis).normalize();
  const y = axis.clone().cross(x);
  if (hw.shengshou) return splitShoe(m, axis, x, y);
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
      return m.vertex(p, normal, hw.primary, .78);
    });
    m.link(row(r0, w0), row(r1, w1));
  }
}

// QiYi has a wide black border. SengSo and DianSheng have removable
// triangular covers that meet almost edge to edge.
function tile(m: Mold, axis: Vector3, tips: Vector3[], base: Mold, hw: FtoHardware) {
  const center = tips.reduce((p, v) => p.add(v), new Vector3()).multiplyScalar(1 / 3);
  const material = paintSurface(0);
  const plate = !hw.qiyi;
  // The NEO cover rounds its six-way junction more deeply than the
  // rim. Moving each arc centre by twice its radius change keeps the
  // adjacent straight sections tangent and the seams equally wide.
  const arc = tips.map(t => ({
    s: t.clone().sub(center).normalize(),
    extra: !hw.neo ? 0 : t.length() < R + 1.2 ? 1.48 : t.length() < 40 ? .95 : .33,
  }));
  if (arc[0].s.clone().cross(arc[1].s).dot(axis) < 0) arc.reverse();
  // The edge fillets of an equilateral triangle project half the
  // corner inset. Allow a mitred return under the lip so
  // adjacent plates on an octahedron cannot intersect at a ridge.
  const inset = tips[0].distanceTo(center) - (plate ? 1.82 : 3.42);
  const profile = plate ? [[-.9, .73, 1], [-.32, .73, 1], [-.22, .7, .71], [-.14, .62, .24],
    [-.1, .49, .055], [-.096, .32, 0]]
    : [[-.32, .79, 1], [.13, .79, 1], [.32, .71, .61], [.39, .56, .15]];
  let last: number[] = [];
  for (const [h, fillet, tilt] of profile) {
    const row: number[] = [];
    for (const { s, extra } of arc) {
      const o = center.clone().addScaledVector(s, inset - 2 * extra + (plate ? Math.min(0, h + .18) * Math.SQRT2 : 0));
      for (let k = -4; k <= 4; k++) {
        const d = s.clone().applyAxisAngle(axis, k * Math.PI / 12);
        const n = axis.clone().lerp(d, tilt).normalize();
        row.push(m.vertex(o.clone().addScaledVector(d, fillet + extra).addScaledVector(axis, h), n, material,
          1 - .42 * tilt, Math.max(0, plate ? (.73 - fillet) * 2 : h)));
      }
    }
    if (last.length) m.link(last, row);
    last = row;
  }
  const c = m.vertex(center.clone().addScaledVector(axis, plate ? -.07 : .42), axis, material, 1, 4);
  for (let i = 0; i < last.length; i++) m.triangle(c, last[i], last[(i + 1) % last.length]);
  const back = axis.clone().negate(), origin = center.clone().addScaledVector(axis, plate ? -.9 : -.32);
  const mid = m.vertex(origin, back, material, .7);
  const rim = arc.flatMap(({ s, extra }) => Array.from({ length: 9 }, (_, i) => {
    const d = s.clone().applyAxisAngle(axis, (i - 4) * Math.PI / 12);
    return m.vertex(origin.clone().addScaledVector(s, inset - 2 * extra - (plate ? .72 * Math.SQRT2 : 0))
      .addScaledVector(d, (plate ? .73 : .79) + extra), back, material, .62);
  }));
  for (let i = 0; i < rim.length; i++) m.triangle(mid, rim[i], rim[(i + 1) % rim.length]);
  if (hw.qiyi) {
    // QiYi sheet 33 shows thin embedded triangles with three posts
    // in a wide black frame. Pin depth is estimated from the cutaway.
    for (const { s } of arc) {
      const p = center.clone().addScaledVector(s, 6.38);
      turn(m, axis, material, [[-3.08, 0], [-3.08, .51], [-2.97, .62], [-.28, .62]], 12, p);
      turn(base, axis, hw.primary, [[-.37, 1.08], [-.07, 1.08], [-.02, .97], [-.02, .7]], 16, p);
      turn(base, axis, SEAM, [[-.06, .7], [-.06, 0]], 16, p);
    }
    return;
  }
  if (hw.neo) {
    // Circular carrier in the loose black triangles in NEO 07. The
    // dimensions of the hidden return on the coloured cap are estimated.
    turn(base, axis, hw.primary, [[-1.09, 3.57], [-.86, 3.57], [-.81, 3.44],
      [-.81, 2.89], [-.93, 2.83]], 28, center);
    turn(m, axis, material, [[-.86, 2.24], [-2.43, 2.24], [-2.56, 2.37],
      [-2.56, 2.58], [-2.41, 2.71], [-.86, 2.71]], 28, center);
    for (const { s } of arc) {
      const p = center.clone().addScaledVector(s, 6.84);
      turn(base, axis, hw.primary, [[-2.81, .98], [-.87, .98],
        [-.81, .86], [-.81, .52], [-1.82, .52]], 12, p);
      turn(m, axis, material, [[-2.21, 0], [-2.21, .37], [-2.08, .49], [-.86, .49]], 12, p);
    }
    return;
  }
  // The three pins visible under the loose red triangle (SengSo 09)
  // seat in the orange holder and slide out with the plate.
  for (const { s } of arc) {
    const p = center.clone().addScaledVector(s, 5.32);
    turn(m, axis, material, [[-3.2, 0], [-3.2, .49], [-3.04, .62], [-.86, .62]], 12, p);
    turn(base, axis, hw.primary, [[-1.12, 1.22], [-.9, 1.22], [-.84, 1.12], [-.84, .69]], 16, p);
    turn(base, axis, SEAM, [[-.86, .69], [-.86, 0]], 16, p);
  }
}

function mould(piece: Piece, hw: FtoHardware) {
  const m = new Mold();
  const paint = piece.stickerFaces.map(f => normals[f]);
  const single = paint.length === 1;
  const origin = piece.center.clone().divideScalar(units);
  const axis = single ? paint[0] : origin.clone().normalize();
  // A centre is a regular tetrahedron. Edges and corners are regular
  // octahedra with the same edge length and twice its inradius.
  const radius = single ? cut / 2 : cut;
  const faces = normals.filter(n => paint.includes(n) || Math.abs(Math.abs(n.dot(origin) + radius) - cut) < 1e-5);
  // In SengSo 05, 06 and 09 the corners and triangular centres use
  // coloured snap-in plates. The edges are two full-colour halves.
  const clipped = hw.neo || (hw.shengshou && paint.length !== 2);
  const depth = clipped ? .8 : 0;
  // Shrink towards the axle to recess only the outer planes. Leave
  // the cut planes (and their magnet seats) in their original positions.
  const body = origin.clone().addScaledVector(axis,
    -depth * (single ? .75 : paint.length === 2 ? Math.sqrt(1.5) : Math.sqrt(3) / 2));
  const inner = radius - depth * (single ? .25 : paint.length === 2 ? 0 : .5);
  const vertices = single ? faces.map(n => n.clone().multiplyScalar(-3)) : octa;
  const balls = vertices.map(d => {
    const tip = origin.clone().addScaledVector(d, radius).length();
    const fillet = tip > 40 ? 1.08 : tip > 33 ? 1.21 : tip > 26 ? 1.72 : 2.04;
    // NEO rounds the six tips meeting at the middle of the face more
    // deeply than the short seams between its outer corners and edges.
    const neoRadius = tip < R + 1.2 ? 2.21 : tip < 40 ? 1.68 : 1.06;
    const r = hw.neo ? neoRadius : fillet * (hw.qiyi ? .66 : hw.shengshou ? .71 : 1);
    const center = body.clone().addScaledVector(d, inner - (hw.neo ? .112 : .15) - r);
    return { center, r, normal: d.clone().normalize(), touches: (n: Vector3) => d.dot(n) > .99 };
  });
  const insertsByPlane: ReturnType<typeof insetMagnet>[] = [];
  triangularShell(m, {
    faces, balls, axis, paint: hw.qiyi || clipped ? [] : paint, pad: hw.factory ? hw.primary : BLACK_PAD,
    join: hw.shengshou ? 0 : R - 1.43, compression: .84,
    clearance: hw.shengshou ? single ? 19.83 : paint.length === 2 ? 22.75 : 22.82 :
      single ? 22.56 : paint.length === 2 ? 23.03 : 21.48,
  });
  const plates = clipped || hw.qiyi ? paint.map(n => {
    const tips = vertices.filter(d => n.dot(d) > .99).map(v => origin.clone().addScaledVector(v, radius));
    const plate = new Mold();
    tile(plate, n, tips, m, hw);
    return { geometry: plate.build(), direction: n };
  }) : [];
  for (const n of faces) {
    if (paint.includes(n)) continue;
    const p = origin.clone().addScaledVector(n, radius);
    // The innermost two facets of an edge face the mechanism.
    if (p.length() <= 20) continue;
    if (!hw.shengshou) magnet(m, n, p, paint.length === 4, hw);
    // Photo 09 confirms the four corner seats and the matching disc
    // behind each triangular centre. No edge seats are visible.
    else if (hw.magnetic && p.length() > 26) insertsByPlane.push(insetMagnet(n, p, hw.primary));
  }
  if (single) {
    const foot = origin.clone().projectOnPlane(axis);
    turn(m, axis, hw.primary, [[16.15, 0], [16.15, 1.47], [16.38, 1.85], [17.53, 1.85],
      [17.7, 1.66], [17.7, 1.35], [19.96, 1.35]], 24, foot);
  } else if (paint.length === 2) edgeFoot(m, axis, paint[0], hw);
  else if (hw.shengshou) cornerSocket(m, axis, paint, hw.primary);
  else {
    if (hw.neo) cornerSocket(m, axis, paint, hw.primary);
    if (hw.core && hw.factory) {
      turn(m, axis, resin.nickel, [[7.19, 0], [7.19, 1.11], [7.27, 1.21], [7.49, 1.21]], 20);
      turn(m, axis, hw.primary, [[7.29, 1.18], [7.29, 1.52], [7.46, 1.73], [9.12, 1.73],
        [9.22, 1.39], [17.91, 1.39], [18.43, 1.78], [20.14, 1.78]], 20);
    } else if (hw.qiyi) {
      turn(m, axis, hw.primary, [[15.62, 0], [15.62, 2.77], [16.04, 3.09],
        [16.93, 3.09], [17.23, 1.82], [20.21, 1.82]], 20);
    }
    turn(m, axis, hw.primary, [[21.8, 1.34], [20.24, 1.34], [20.12, 1.51],
      [20.12, 2.29], [20.39, 2.55], [21.91, 2.55]]);
  }
  const geometry = m.build();
  if (clipped) {
    const surface = geometry.getAttribute('surface');
    for (let i = 0; i < surface.count; i++) {
      if (surface.getX(i) === hw.primary) surface.setY(i, Math.max(.79, surface.getY(i)));
    }
  }
  return { geometry, paint, inverse: frame(piece).invert(), insertsByPlane, plates };
}

// A home centre and one paint normal determine a proper rotation for
// every copy, including the two centre orbits and the four-colour tips.
function frame(piece: Piece) {
  const z = piece.center.clone().normalize();
  const x = faceAxisVec(piece.stickerFaces[0]).projectOnPlane(z).normalize();
  return new Matrix4().makeBasis(x, z.clone().cross(x), z);
}

const original = Object.fromEntries(FACE_TOKEN.map((f, i) => [f, FTO_COLORS[i]]));
const tones: Record<string, Partial<Record<typeof FACE_TOKEN[number], number>>> = {
  'fto-dayan': { F: 0x21c44c, R: 0xd74448, BL: 0xfe7c2e, B: 0x3360bc, L: 0x6e2f8f },
  'fto-qiyi': { R: 0xc93736, L: 0xac5bcb, B: 0x5275cb, D: 0xe3f63c },
  'fto-shengshou': { D: 0xfed900, BL: 0xf47b19, B: 0x006cc9, F: 0x0ae32d },
  'fto-galaxy-neo': { B: 0x317ade, R: 0xe23a32, BR: 0x53534d, D: 0xe5fc37,
    L: 0x9348ba, BL: 0xff9437, F: 0x24d679 },
  // The limited edition uses a pink face and an undyed transparent
  // face. The other six colours follow the same orientation as NEO.
  'fto-galaxy-neo-clear': { U: 0xf7fbff, B: 0x0093ff, R: 0xfa2811, BR: 0x7a8088, D: 0xffeb0c,
    L: 0xfe1bb4, BL: 0xff930b, F: 0x00df68 },
};

export function buildSpeedFto(cube: FtoCube, factory?: FactoryHardware): SpeedAssembly {
  const hw = ftoHardware(factory);
  const clearFaces = factory?.surface?.faceClear ?? hw.clear;
  const parts: SpeedAssembly['parts'] = [];
  const shells = new Map<number, ReturnType<typeof mould>>();
  for (const piece of cube.pieces) {
    const { pivot, stickerFaces, homeCapMask } = piece;
    if (!homeCapMask) {
      parts.push({ name: 'core', pivot, geometry: ftoHub(normals, octa, hw), clear: factory?.surface?.coreClear });
    } else if (!stickerFaces.length) {
      // Each hidden tetrahedron already follows its face, slices and regrips.
      const n = piece.center.clone().normalize();
      const offset = n.clone().multiplyScalar(9.6);
      parts.push({ name: 'guide', pivot, geometry: ftoLock(n, octa, hw), offset, clear: hw.clear });
      const screw = ftoScrew(n, hw);
      if (screw) parts.push({ name: 'screw', geometry: screw, pivot, offset,
        uncover: hw.shengshou ? n.clone().multiplyScalar(7.08) : undefined,
        adjust: { channel: 'screw', axis: n, lift: -.16 } });
    } else {
      let shell = shells.get(stickerFaces.length);
      if (!shell) {
        shell = mould(piece, hw);
        shells.set(stickerFaces.length, shell);
      }
      const basis = frame(piece).multiply(shell.inverse);
      const stickers = speedPaints(pivot.children[0] as Group);
      const paints = shell.paint.map(d => {
        const face = d.clone().applyMatrix4(basis);
        return stickers.find(s => normals[s.userData.ftoFace].dot(face) > .999)!;
      });
      const offset = piece.center.clone().divideScalar(units);
      const name = stickerFaces.length === 1 ? 'centre' : stickerFaces.length === 2 ? 'edge' : 'corner';
      // The marked white centre borders the blue and red faces on DaYan
      // and the blue and purple faces on QiYi and NEO. The three white
      // inserts can migrate independently in a scramble.
      const normal = normals[0], up = normals[factory?.id === 'fto-dayan' ? 6 : 5].clone()
        .projectOnPlane(normal).normalize();
      const mark = name === 'centre' && stickerFaces[0] === 0 && piece.center.dot(up) > 0
          && factory && factory.id !== 'fto-shengshou' && !hw.clear ? {
        normal, up, center: normal.clone().multiplyScalar(R).addScaledVector(up, R * Math.SQRT2 / 3),
        width: hw.neo ? 12.57 : factory.id === 'fto-qiyi' ? 12.29 : 9.76,
        roll: factory.id === 'fto-qiyi' ? -42 : 0,
      } : undefined;
      parts.push({ name, pivot, geometry: shell.geometry, paints: shell.plates.length ? undefined : paints,
        basis, offset, clear: hw.clear, mark: shell.plates.length ? undefined : mark });
      for (const [i, { geometry, direction }] of shell.plates.entries()) {
        const uncover = direction.clone().transformDirection(basis).multiplyScalar(6.36);
        parts.push({ name: 'tile', geometry, pivot, paints: [paints[i]], basis, offset, uncover,
          clear: clearFaces, mark: i === 0 ? mark : undefined });
      }
      for (const { geometry, direction } of shell.insertsByPlane) {
        const uncover = direction.clone().transformDirection(basis).multiplyScalar(6.13);
        parts.push({ name: 'insert', geometry, pivot, basis, offset, uncover,
          install: (_, spread) => spread > .74 });
      }
    }
  }
  const pigments = factory && sampledPaint(original, {
    U: 0xf9fafb, F: 0x03c954, L: 0x8120ad, R: 0xef1725, B: 0x0c64e5, BL: 0xff8422,
    // NEO reverse faces use dark charcoal and fluorescent yellow.
    BR: hw.neo ? 0x55564f : 0x91949c, D: hw.neo ? 0xdffd12 : 0xfcf41c,
  }, tones[hw.clear ? 'fto-galaxy-neo-clear' : factory.id]);
  return { units, parts, pigments, clearFaces, originalInk: s => FTO_COLORS[s.userData.ftoFace] };
}
