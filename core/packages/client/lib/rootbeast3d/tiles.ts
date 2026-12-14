import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { shell } from './b2';

// Model units. The thin coloured layer is less than 1% of the shell height.
export const relief = .011;
const bevel = .006;

function corner(a: number, b: number, r: number) {
  const u = a + r, v = b + r;
  return Math.min(0, Math.max(u, v)) + Math.hypot(Math.max(0, u), Math.max(0, v)) - r;
}

// Positive inside a tile. Cut in model space so borders stay aligned
// across the six UV charts. Only the corners of a tile turn.
function margin(x: number, y: number, z: number) {
  x = Math.abs(x);
  const col = Math.abs(x - .32);
  const cross = Math.min(Math.abs(z + .103), Math.abs(z + .461));
  const rim = corner(x - .814 - .064 * z, .565 - y, .082);
  const crown = -Math.max(corner(.021 - col, .018 - cross, .050),
    corner(.021 - col, rim, .064), corner(.018 - cross, rim, .06));
  const cap = corner(x - .879 - .064 * z, .529 - y, .070);
  if (crown > cap) return crown;
  const divider = z - .344 - .101 * y;
  const front = divider > 0;
  // The cheek wraps under the chin. Round the corner where its vertical
  // and lower borders meet instead of cutting across the whole flank.
  const chin = -.603 + .048 * (x / .96) ** 4;
  const boundary = corner(x - .915 + .097 * y, (front ? chin : -.43) - y, .16);
  if (boundary < 0) {
    const band = Math.abs(y - .094) - .019;
    return -corner(-Math.min(col - .021, -boundary - .019), -Math.min(cap, band), .09);
  }
  const side = Math.min(cap, boundary - .019, col - .021);
  const band = Math.abs(y - .079 + .176 * (z + .692)) - .019;
  const rear = -corner(divider + .041, -band, .112);
  const haunch = -corner(-rear, y + .375 * z - .596, .064);
  const arm = -corner(.041 - divider, Math.min(.908 + .30 * (y - .095) - x, y - .035), .048);
  return -corner(-side, -Math.max(arm, haunch), .067);
}

// Intersect the shell triangles with the tile outlines. Each crossing
// gives a shared vertex on the lid, a rounded lip and a short side wall.
// The wall ends just inside the white shell, even on grazing views.
function makeTiles() {
  const { position: p, normal: n, uv } = shell.attributes;
  const ids = shell.getIndex()!.array;
  const points: number[] = [], normals: number[] = [], coords: number[] = [], faces: number[] = [];
  const a = new Vector3(), b = new Vector3(), normal = new Vector3(), out = new Vector3();
  const lids = new Int32Array(p.count).fill(-1);
  const cuts = new Map<number, number>();
  const value = (q: Vector3) => margin(q.x, q.y, q.z) - bevel;

  function add(u: number, v: number, h: number, offset: number, angle: number) {
    const id = points.length / 3;
    const c = Math.cos(angle), s = Math.sin(angle);
    points.push(a.x + normal.x*h + out.x*offset, a.y + normal.y*h + out.y*offset, a.z + normal.z*h + out.z*offset);
    normals.push(normal.x*c + out.x*s, normal.y*c + out.y*s, normal.z*c + out.z*s);
    coords.push(u, v);
    return id;
  }
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    if (value(a) > 0) {
      normal.fromBufferAttribute(n, i);
      lids[i] = add(uv.getX(i), uv.getY(i), relief, 0, 0);
    }
  }
  function cut(i: number, j: number) {
    const key = i * p.count + j;
    const cached = cuts.get(key);
    if (cached !== undefined) return cached;
    // Always walk from the coloured end of the edge to the white one.
    let lo = 0, hi = 1;
    b.fromBufferAttribute(p, j);
    for (let step = 0; step < 9; step++) {
      const t = (lo + hi) / 2;
      if (value(a.fromBufferAttribute(p, i).lerp(b, t)) > 0) lo = t;
      else hi = t;
    }
    const t = (lo + hi) / 2;
    a.fromBufferAttribute(p, i).lerp(b, t);
    normal.fromBufferAttribute(n, i).lerp(b.fromBufferAttribute(n, j), t).normalize();
    const { x, y, z } = a, e = .0001;
    out.set(margin(x - e, y, z) - margin(x + e, y, z), margin(x, y - e, z) - margin(x, y + e, z),
      margin(x, y, z - e) - margin(x, y, z + e)).projectOnPlane(normal).normalize();
    const u = uv.getX(i) * (1 - t) + uv.getX(j) * t, v = uv.getY(i) * (1 - t) + uv.getY(j) * t;
    const edge = add(u, v, relief, 0, 0);
    add(u, v, relief - .293 * bevel, .707 * bevel, Math.PI / 4);
    add(u, v, relief - bevel, bevel, Math.PI / 2);
    add(u, v, -.002, bevel, Math.PI / 2);
    cuts.set(key, edge);
    return edge;
  }
  for (let i = 0; i < ids.length; i += 3) {
    let x = ids[i], y = ids[i+1], z = ids[i+2];
    const count = +(lids[x] >= 0) + +(lids[y] >= 0) + +(lids[z] >= 0);
    if (count === 0) continue;
    if (count === 3) { faces.push(lids[x], lids[y], lids[z]); continue; }
    // Cycle until x is the only vertex on its side of the contour.
    while ((lids[x] >= 0) !== (count === 1)) [x, y, z] = [y, z, x];
    let start: number, end: number;
    if (count === 1) {
      start = cut(x, y); end = cut(x, z);
      faces.push(lids[x], start, end);
    } else {
      start = cut(z, x); end = cut(y, x);
      faces.push(end, lids[y], lids[z], end, lids[z], start);
    }
    for (let k = 0; k < 3; k++) {
      const l = start + k, r = end + k;
      faces.push(l, l+1, r, r, l+1, r+1);
    }
  }
  const g = new BufferGeometry();
  g.setIndex(faces);
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new Float32BufferAttribute(coords, 2));
  return g;
}

export const tiles = makeTiles();
