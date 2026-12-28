import * as THREE from 'three';
import { front, length as span, offsetPoint, onFace, planPoint, ribbon, type Face, type Point } from './space-shanghai-block';
import { bays, course, half, landing, length, porch, relief, roofY, series, sideDepth, signs, soffit, type Bank, type Mat } from './space-bund-taiwan-bank-kit';

type Opening = [x: number, sill: number, head: number, width: number];
type Style = 'hall' | 'casement' | 'attic' | 'passage';
type Wash = [spacing: number, lamp: number, reach: number, falloff: number];

// Front and reverse reveals stay continuous. Split only triangles crossing
// the symmetry axis so paired signed lamp UVs interpolate independently.
function pairedLights(geo: THREE.ExtrudeGeometry, [spacing, lamp, reach, falloff]: Wash) {
  const p = geo.getAttribute('position');
  const xyz: number[] = [], uv: number[] = [];
  const vertex = (v: THREE.Vector3) => {
    xyz.push(v.x, v.y, v.z);
    uv.push(256 + (Math.abs(v.x) - spacing) * 1.295, 256 - falloff - (v.y - lamp) * reach);
  };
  for (let i = 0; i < p.count; i += 3) {
    const face = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(p, i + j));
    if (face.every(v => v.x >= 0) || face.every(v => v.x <= 0)) {
      face.forEach(vertex);
      continue;
    }
    for (const sign of signs) {
      const poly: THREE.Vector3[] = [];
      face.forEach((a, j) => {
        const c = face[(j + 1) % 3];
        if (sign * a.x >= 0) poly.push(a);
        if (a.x * c.x < 0) poly.push(a.clone().lerp(c, a.x / (a.x - c.x)));
      });
      for (let j = 2; j < poly.length; j++) [poly[0], poly[j - 1], poly[j]].forEach(vertex);
    }
  }
  const lit = new THREE.BufferGeometry();
  lit.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  lit.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return lit;
}

// The same dimensions cut the wall, locate the glass and stop the frame.
// A doorway is a notch in the outside contour rather than a touching hole.
function pierced(b: Bank, f: Face, left: number, right: number, bottom: number, top: number,
  mat: Mat, windows: Opening[], door?: [x: number, head: number, width: number], wash?: Wash) {
  const shape = new THREE.Shape();
  shape.moveTo(left, bottom);
  if (door) {
    const [x, head, w] = door;
    shape.lineTo(x - w / 2, bottom).lineTo(x - w / 2, head)
      .lineTo(x + w / 2, head).lineTo(x + w / 2, bottom);
  }
  shape.lineTo(right, bottom).lineTo(right, top).lineTo(left, top).closePath();
  for (const [x, lo, hi, w] of windows) {
    const p = new THREE.Path();
    p.moveTo(x - w / 2, lo).lineTo(x - w / 2, hi).lineTo(x + w / 2, hi).lineTo(x + w / 2, lo).closePath();
    shape.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .39, bevelEnabled: false }).translate(0, 0, -.39);
  onFace(b.g, f, wash ? pairedLights(geo, wash) : geo, mat);
}

// Fine bars stand proud of the deep steel sash. A second, bronze order
// divides the tall banking-hall windows below their shallow pediments.
function glaze(b: Bank, f: Face, [x, lo, hi, w]: Opening, style: Style, glass?: Mat) {
  const { box, sheet, m, section } = b;
  const h = hi - lo, y = (hi + lo) / 2;
  const hall = style === 'hall', service = style === 'passage';
  const frame = hall ? m.bronze : m.steel;
  const transom = hi - h * (hall ? .326 : h < 1.6 ? .36 : .287);
  const n = w > 3.1 ? 4 : w > 2.4 ? 3 : 2;
  const z = hall ? -.17 : -.236;
  // bundTaiwanHall owns the transparent sheets in the public ground floor.
  if (glass) sheet(f, x, y, z - .05, w + .036, h + .038, glass);
  // Fold the exposed edge back onto the glass. The hidden outside of the
  // frame is embedded in all four masonry returns.
  const casing = (a: number, c: number, d: number) => [
    f(x - a, lo + c, d), f(x - a, hi - c, d), f(x + a, hi - c, d), f(x + a, lo + c, d), f(x - a, lo + c, d),
  ];
  const sightline = casing(w / 2 - .071, .071, z + .064);
  ribbon(b.g, casing(w / 2 + .004, -.005, z + .064), sightline, frame);
  ribbon(b.g, sightline, casing(w / 2 - .071, .071, z - .054), frame);
  for (let i = 1; i < n; i++) {
    const a = x + (i / n - .5) * w;
    const structural = hall && i !== 2;
    if (service) {
      sheet(f, a, y, z + .026, .052, h, frame);
      for (const s of signs) sheet(f, a + s * .131, y, z + .013, .024, h, frame);
    } else {
      box(f, a, y, z + .021, structural ? .099 : .048, h, structural ? .16 : .092, frame);
    }
    if (!service) {
      for (const s of signs) sheet(f, a + s * .124, y, z - .014, .022, h, frame);
      if (structural) {
        for (const y0 of [lo + .075, transom - .293, transom + .098, hi - .107])
          box(f, a, y0, -.059, .144, .115, .102, m.bronze);
        sheet(f, a, y, -.061, .017, h, m.patina);
      }
    }
  }
  box(f, x, transom, z + .04, w, hall ? .17 : .069, .117, frame);
  if (service) {
    box(f, x, lo - .04, -.052, w + .143, .094, .32, m.base);
    for (const v of [transom + .12, hi - .167])
      sheet(f, x, v, z, w, .023, frame);
    return;
  }
  for (const h0 of [transom - .119, transom + .12, hi - .146])
    sheet(f, x, h0, z - .009, w, .027, frame);
  for (const s of signs) sheet(f, x + s * (w / 2 - .152), y, z - .018, .022, h, frame);
  if (hall) {
    for (const h0 of [transom - .245, transom - .868, transom - .951])
      box(f, x, h0, -.127, w, .045, .071, frame);
    box(f, x, transom - .158, -.038, w + .02, .079, .133, m.steel);
    const edge = transom - .08;
    section(f, [[x - 1.158, edge], [x, edge + .196], [x + 1.158, edge]], -.086, .137, m.steel);
    section(f, [[x - .859, edge + .025], [x, edge + .158], [x + .859, edge + .025]], .05, .012, m.bronze);
    for (const s of signs) b.g.beam(f(x, edge + .192, .057), f(x + s * 1.16, edge, .057), .052, m.bronze);
  }
}

// Continuous square fret below the second floor on Jiujiang Road. Only
// the exposed face of each fillet is needed at this scale.
function fret(b: Bank, f: Face, x: number, y: number, w: number, pitch: number) {
  const count = Math.round(w / pitch), step = w / count;
  for (const j of series(count)) {
    const u = x - w / 2 + (j + .5) * step;
    const shape = new THREE.Shape();
    const path: Point[] = [[-.5, .33], [.31, .33], [.31, -.129], [-.086, -.129], [-.086, .072],
      [.023, .072], [.023, -.03], [.196, -.03], [.196, .213], [-.292, .213], [-.292, -.292],
      [.5, -.292], [.5, -.401], [-.405, -.401], [-.405, .213], [-.5, .213]];
    path.forEach(([a, v], i) => i ? shape.lineTo(u + a * step, y + v * step) : shape.moveTo(u + a * step, y + v * step));
    onFace(b.g, f, new THREE.ShapeGeometry(shape).translate(0, 0, .083), b.m.cut);
  }
}

function marbleFrame(b: Bank, f: Face, [x, lo, hi, w]: Opening) {
  const { box, m, roundel } = b;
  const h = hi - lo;
  for (const s of signs) {
    const a = x + s * (w / 2 + .133);
    box(f, a, (hi + lo) / 2, .067, .278, h + .036, .177, m.marble);
    box(f, a, (hi + lo) / 2, .159, .127, h - .123, .027, m.recess);
    for (const i of series(39))
      b.tooth(f, a, lo + .115 + (h - .228) * i / 38, .18, .119, .044, .038, m.marble);
    for (const y of [hi + .128, lo + .09]) {
      roundel(f, a, y, .195, .081, .032, m.cut, 12);
      roundel(f, a, y, .217, .043, .021, m.recess, 10);
    }
  }
  box(f, x, hi + .201, .065, w + .568, .418, .185, m.marble);
  box(f, x, hi + .112, .162, w + .061, .117, .025, m.recess);
  for (const i of series(28))
    b.tooth(f, x + (i - 13.5) * w / 28, hi + .111, .176, .043, .107, .031, m.marble);
  box(f, x, lo - .062, .024, w + .62, .139, .441, m.marble);
  box(f, x, lo - .151, .043, w + .51, .06, .308, m.cut);
  box(f, x, (lo + landing) / 2 - .056, .029, w + .473, lo - landing - .085, .169, m.marble);
}

function portico(b: Bank) {
  const { m, box, run, east } = b;
  const f = relief(east, 0, porch);
  const lower: Opening[] = signs.map(s => [s * 4.88, 2.83, 5.658, 1.708]);
  const upper: Opening[] = [-4.88, 0, 4.88].map(x => [x, 10.078, 12.362, x ? 1.79 : 2.57]);
  pierced(b, f, run(porch, -.12), run(porch, -b.depth), landing - .086, soffit + .022,
    m.wall, [...lower, ...upper], [0, 5.74, 2.806], [3.313, landing, .209, 1.213]);
  for (const opening of lower) {
    glaze(b, f, opening, 'casement');
    marbleFrame(b, f, opening);
  }
  for (const opening of upper) {
    const [x, lo, , w] = opening;
    glaze(b, f, opening, 'casement', x < 0 ? m.sky : m.blue);
    box(f, x, lo - .078, -.034, w + .273, .167, .444, m.cut);
    box(f, x, lo - .198, .022, w + .135, .097, .138, m.recess);
    fret(b, f, x, lo - .188, w + .114, .134);
  }
  // The piers behind the outer drums terminate the open portico.
  for (const x of [-7.245, 7.021]) {
    box(f, x, 7.323, .059, 1.137, 10.496, .456, m.wall);
    for (const [y, h, w, d] of [[1.902, .288, 1.52, .67], [2.065, .097, 1.348, .58],
      [12.004, .114, 1.279, .559], [12.54, .992, 1.431, .648], [13.181, .427, 1.685, .842]])
      box(f, x, y, .117, w, h, d, m.cut);
  }
}

function hall(b: Bank) {
  const { m, box } = b;
  const f = relief(b.south, 0, sideDepth);
  const lower: Opening[] = bays.map((x, i) => [x, i === 6 ? 6.55 : 2.814, 7.659, 3.326]);
  const upper: Opening[] = bays.map(x => [x, 10.049, 12.151, 3.331]);
  pierced(b, f, -42.614, -5.395, landing - .04, soffit + .042, m.wall, [...lower, ...upper],
    [bays[6], 5.688, 2.527]);
  lower.forEach((o, i) => {
    glaze(b, f, o, i === 6 ? 'casement' : 'hall', i === 6 ? m.blue : undefined);
    if (i !== 6) box(f, o[0], o[1] - .062, -.041, 3.583, .15, .377, m.cut);
  });
  upper.forEach((o, i) => {
    glaze(b, f, o, 'casement', i === 3 ? m.warm : m.sky);
    box(f, o[0], o[1] - .063, -.041, 4.48, .151, .451, m.cut);
    box(f, o[0], o[1] - .242, .014, 4.38, .21, .089, m.recess);
    fret(b, f, o[0], o[1] - .241, 4.19, .238);
    box(f, o[0], o[1] - .359, .018, 4.28, .045, .138, m.cut);
  });
}

function upperStoreys(b: Bank) {
  const { m, box, east, south, run, sideX } = b;
  for (const attic of [false, true]) {
    const y = attic ? 19.013 : 13.878;
    const hi = attic ? 22.311 : 18.297;
    const z = attic ? -.375 : -.136;
    const out = attic ? -.211 : -.079;
    const f = relief(east, 0, z), s = relief(south, 0, out);
    const frontWindows: Opening[] = [-5.023, 0, 5.023].map(x => [x, attic ? 19.476 : 14.693,
      attic ? 21.302 : 16.626, x === 0 ? 2.401 : 1.594]);
    const sideWindows: Opening[] = bays.map(x => [x, attic ? 19.211 : 14.69, attic ? 20.603 : 16.639, 3.387]);
    pierced(b, f, run(z, out), run(z, -b.depth), y, hi, m.wall, frontWindows, undefined,
      attic ? [2.615, 21.85, -.767, 1.051] : [2.821, 14.328, .698, 1.619]);
    pierced(b, s, -length + .149, sideX(z, out), y, hi, m.wall, sideWindows);
    frontWindows.forEach((o, i) => glaze(b, f, o, 'casement', i === 1 ? m.sky : m.blue));
    sideWindows.forEach((o, i) => {
      glaze(b, s, o, 'attic', i === (attic ? 2 : 5) ? m.warm : i % 3 ? m.sky : m.blue);
      const [x, lo, top] = o;
      for (const sign of signs)
        box(s, x + sign * .841, (lo + top) / 2, -.157, .249, top - lo + .019, .346, m.wall);
    });
  }
}

function passages(b: Bank) {
  const { m, box, east, passages: outline, depth, run, g } = b;
  const start = planPoint(east, run(porch, -depth), porch);
  const end = planPoint(east, half, -.14);
  box(front(start, end), 0, 17.724, -.165, span(start, end) + .045, 8.724, .336, m.render);
  const points = [start, ...outline];
  for (const [y, h, d] of [[landing - .063, .189, .103], [13.52, .162, .109], [18.331, .105, .096], [21.81, .155, .144]])
    g.extrude(course(points, .013 + d / 2, .013 - d / 2), y - h / 2, h, m.base);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], c = points[i], f = front(c, a);
    const l = span(a, c), n = l < 2.2 ? 0 : Math.max(1, Math.round(l / 4.27));
    const width = n ? Math.min(l / n - 1.031, i === 7 || i === 3 ? 4.071 : 2.203) : 0;
    const panes: Opening[] = [];
    for (let j = 0; j < n; j++) {
      const x = l * ((j + .5) / n - .5);
      for (const [lo, hi] of [[2.968, 5.979], [7.116, 8.387], [10.063, 12.144], [14.593, 16.531], [19.19, 21.006]]) {
        if (l < 3.1 && lo < 6) continue;
        panes.push([x, lo, hi, width]);
      }
    }
    const mitred: Face = (x, y, z = 0) => {
      if (z >= 0 || Math.abs(Math.abs(x) - l / 2) > .0001) return f(x, y, z);
      const [u, v] = offsetPoint(points, x < 0 ? i - 1 : i, z);
      return [u, y, v];
    };
    pierced(b, mitred, -l / 2, l / 2, landing, roofY + .042, m.render, panes);
    panes.forEach((o, j) => glaze(b, f, o, 'passage', (i * 3 + j) % 8 === 2 ? m.warm : j % 3 ? m.blue : m.sky));
    if (n) {
      const x = -l / 2 + .343;
      g.beam(f(x, .023, .135), f(x, 21.739, .135), .119, m.steel, .119, true);
      g.beam(f(x, 21.713, .135), f(x, 21.932, -.07), .128, m.steel, .128, true);
      for (const j of series(10)) box(f, x, .853 + j * 2.27, .064, .158, .074, .298, m.zinc);
    }
  }
}

export function elevations(b: Bank) {
  portico(b);
  hall(b);
  upperStoreys(b);
  passages(b);
}
