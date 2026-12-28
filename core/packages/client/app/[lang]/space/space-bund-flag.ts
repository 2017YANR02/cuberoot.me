import * as THREE from 'three';
import { ribbon, type block } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { star } from './space-shanghai-globes';
import type { Vec3 } from './space-state';

type Finish = ReturnType<typeof block>['finish'];

function finishes(finish: Finish) {
  return {
    ivory: finish('flagstaff and sleeve', 0xe5e4db, .16, .52, .057),
    rig: finish('halyard and fittings', 0x9a9181, .42, .41, .047),
    // sRGB samples from the 2048 PNG in https://www.gov.cn/guoqing/20201231/guoqi.zip
    red: finish('flag cloth', 0xee1c25, .012, .81, .138),
    gold: finish('flag stars', 0xffff00, .012, .81, .172),
  };
}
const batches = new WeakMap<CityGeometry, ReturnType<typeof finishes>>();

// The construction grid is 30 by 20, measured from the upper hoist corner.
// Each star replaces a patch of cloth. Keeping a shared seam even on the
// crests avoids floating emblems and intersecting layers at grazing angles.
function pattern() {
  const x = [-.48, 0, 2.8, 5.6, 8.5, 11, 13.46, 15.28, 17.1, 18.92, 20.74, 22.56, 24.38, 26.2, 28, 29.78, 30];
  const y = [0, .22, 3, 5.5, 8, 10.53, 12.78, 15.1, 17.44, 19.78, 20];
  const points: THREE.Vector2[] = [];
  const vertex = (u: number, v: number) => points.push(new THREE.Vector2(u, v)) - 1;
  const rows = y.map(v => x.map(u => vertex(u, v)));
  // Follow the gaps between the small stars. Horizontal splits run so
  // close to the tips that the resulting thin triangles fold back on a wave.
  for (const col of [4, 6]) {
    const slope = (11 - x[col]) * .39;
    points[rows[2][col]].y += slope;
    points[rows[4][col]].y -= slope;
  }
  const red: number[] = [], gold: number[] = [], ivory: number[] = [];
  const last = x.length - 1, bottom = y.length - 1;
  const rim = (l: number, t: number, r: number, b: number) => [
    ...rows[t].slice(l, r), ...rows.slice(t, b).map(row => row[r]),
    ...rows[b].slice(l + 1, r + 1).reverse(), ...rows.slice(t + 1, b + 1).map(row => row[l]).reverse(),
  ];

  // The first three columns and rows surround the large star. The next
  // two columns have a separate panel around each of the smaller stars.
  for (let j = 0; j < bottom; j++) for (let i = 0; i < last; i++) {
    if ((i >= 1 && i <= 3 && j >= 1 && j <= 3) || (i >= 4 && i <= 5 && j >= 1 && j <= 4)) continue;
    const [a, b, c, d] = rim(i, j, i + 1, j + 1);
    (i ? red : ivory).push(a, d, b, b, d, c);
  }
  const centres = [[5, 5], [10, 2], [12, 4], [12, 7], [10, 9]];
  centres.forEach(([u, v], i) => {
    const border = i ? rim(4, i, 6, i + 1) : rim(1, 1, 4, 4);
    const turn = i ? Math.atan2(v - 5, 5 - u) - Math.PI / 2 : 0;
    const centre = vertex(u, v);
    const outline = star(i ? 1 : 3, turn).getPoints().slice(0, 10)
      .map(p => vertex(u + p.x, v - p.y));
    outline.forEach((a, j) => gold.push(centre, a, outline[(j + 1) % outline.length]));
    const tips = outline.filter((_, j) => j % 2 === 0);
    tips.forEach((a, j) => red.push(a, tips[(j + 1) % 5], outline[2 * j + 1]));
    // Join each border segment to the nearest tip, then close the gaps
    // between neighbouring tips. This also retains collinear border points.
    const next = (j: number) => border[(j + 1) % border.length];
    const nearest = border.map((a, j) => {
      const mid = points[a].clone().lerp(points[next(j)], .5);
      const d = tips.map(k => points[k].distanceToSquared(mid));
      return d.indexOf(Math.min(...d));
    });
    border.forEach((a, j) => {
      const b = next(j);
      red.push(a, tips[nearest[j]], b);
      for (let k = nearest[j]; k !== nearest[(j + 1) % border.length]; k = (k + 4) % 5) {
        red.push(b, tips[k], tips[(k + 4) % 5]);
      }
    });
  });
  const edge = rim(0, 0, last, bottom);
  const end = edge.indexOf(rows[bottom][1]);
  const both = (face: number[]) => face.concat(face.map(k => k + points.length).reverse());
  const uv = points.flatMap(p => [p.x / 30, 1 - p.y / 20]);
  return {
    points, uv: uv.concat(uv), red: both(red), gold: both(gold), ivory: both(ivory),
    hem: edge.slice(1, end + 1), sleeve: edge.slice(end).concat(edge[0], edge[1]),
  };
}
const cloth = pattern();

/** Local mast foot, total height (or local tip for a raked mast), fly length and top radius in metres.
 * Supply positions in city-aligned axes so all buildings share the same wind. */
export function bundFlag(g: CityGeometry, finish: Finish, foot: Vec3, height: number | Vec3, length = 2.88,
  radius?: number) {
  const base = new THREE.Vector3(...foot);
  const axis = typeof height === 'number' ? new THREE.Vector3(0, height, 0) : new THREE.Vector3(...height).sub(base);
  const h = axis.length(), r = radius ?? THREE.MathUtils.clamp(h * .009, .026, .098);
  axis.normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const rotation = new THREE.Quaternion().setFromUnitVectors(up, axis);
  const phase = (foot[0] + g.group.position.x) * .137 + (foot[2] + g.group.position.z) * .194;
  const fly = new THREE.Vector3(.36 + .055 * Math.sin(phase), 0, -.94).projectOnPlane(axis).normalize();
  const normal = fly.clone().cross(axis);
  const at = (y: number, along = 0) => base.clone().addScaledVector(axis, y).addScaledVector(fly, along);
  const m = batches.get(g) ?? finishes(finish);
  batches.set(g, m);

  // Tapered enamelled mast, foot socket, sheave, button finial and a pair
  // of tensioned lines returning to a cleat on the windward side.
  const rod = (lo: number, hi: number, a: number, b: number, mat: THREE.Material, along = 0, sides = 10) =>
    g.add(new THREE.CylinderGeometry(b, a, hi - lo, sides), mat, at((lo + hi) / 2, along).toArray(), rotation);
  rod(0, h - 1.6 * r, 1.42 * r, r, m.ivory);
  rod(.06 * r, 2.8 * r, 2.22 * r, 1.76 * r, m.rig);
  // Match the bell's lower ring and the collar to avoid a scalloped joint.
  const arc = .69 * Math.PI, bell = 1.56 * r, rise = .62 * bell;
  rod(h - 2.84 * r, h - rise * (1 - Math.cos(arc)), 1.26 * r, bell * Math.sin(arc), m.rig, 0, 12);
  const cap = new THREE.SphereGeometry(bell, 12, 4, 0, Math.PI * 2, 0, arc).scale(1, .62, 1);
  g.add(cap, m.rig, at(h - rise).toArray(), rotation);
  const head = h - 2.39 * r, tie = Math.min(1.16, h * .18), off = 1.86 * r;
  const hoist = h - 3.85 * r;
  const cross = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fly, axis, normal));
  for (const y of [head, tie]) {
    g.add(new THREE.BoxGeometry(2.18 * off, .36 * r, .63 * r), m.rig, at(y).toArray(), cross);
  }
  for (const sign of [-1, 1]) {
    const cord = new THREE.CylinderGeometry(.0047, .0047, head - tie, 6, 1, true);
    g.add(cord, m.rig, at((head + tie) / 2, sign * off).toArray(), rotation);
  }
  const unit = length / 30;
  for (const y of [hoist, hoist - 20 * unit]) rod(y - .014, y + .014, .011, .011, m.rig, off, 6);
  const origin = at(hoist, off + .48 * unit - .006);
  // Integrate unit tangents along each weft. A fold shortens its projection
  // along the wind without stretching the stars. The free edge twists more.
  const surface = (u: number, v: number) => {
    const point = origin.clone().addScaledVector(axis, -v * unit);
    if (u <= 0) return point.addScaledVector(fly, u * unit);
    const row = v / 20, step = u * unit / 16;
    for (let k = 0; k < 16; k++) {
      const t = (k + .5) / 16 * u / 30;
      const wave = t * 11.7 + phase - (.08 + t * 2.12) * row;
      const curl = (.255 + .52 * t) * Math.sin(wave) + (.04 + .18 * t) * Math.sin(wave * 2 + 4.8 * row)
        + (.025 + .089 * t) * Math.sin(15.2 * row / (1 + .58 * t) - 3.76 * t + .25 * phase);
      const dip = .023 + .238 * t + (.029 + .21 * t * t) * Math.cos(wave + 1.73) + .061 * t * t * Math.sin(3.79 * row + phase);
      point.addScaledVector(fly, Math.cos(curl) * Math.cos(dip) * step)
        .addScaledVector(normal, Math.sin(curl) * Math.cos(dip) * step)
        .addScaledVector(axis, -Math.sin(dip) * step);
    }
    return point;
  };
  const count = cloth.points.length;
  const xyz = new Float32Array(6 * count), normals = new Float32Array(6 * count);
  // The folded hems are thicker than the field. Tilt their normals inwards
  // to catch the narrow highlight from the rolled edges.
  cloth.points.forEach(({ x: u, y: v }, i) => {
    const p = surface(u, v);
    const du = surface(u + .01, v).sub(p).normalize();
    const dv = surface(u, v - .01).sub(p).normalize();
    const n = new THREE.Vector3().crossVectors(du, dv).normalize();
    const hem = v === 0 || v === 20 || u === 30;
    const halfThickness = u < 0 ? .0063 : u === 0 || hem ? .0038 : .0012;
    for (const sign of [1, -1]) {
      const index = sign === 1 ? i : i + count;
      p.clone().addScaledVector(n, sign * halfThickness).toArray(xyz, index * 3);
      n.clone().multiplyScalar(sign).addScaledVector(du, u === 30 ? -.24 : 0)
        .addScaledVector(dv, v === 0 ? -.26 : v === 20 ? .26 : 0).normalize().toArray(normals, index * 3);
    }
  });
  const positions = new THREE.BufferAttribute(xyz, 3), directions = new THREE.BufferAttribute(normals, 3);
  const uv = new THREE.Float32BufferAttribute(cloth.uv, 2);
  for (const role of ['red', 'gold', 'ivory'] as const) {
    const geo = new THREE.BufferGeometry().setIndex(cloth[role]);
    geo.setAttribute('position', positions).setAttribute('normal', directions).setAttribute('uv', uv);
    g.add(geo, m[role]);
  }
  const path = (indices: number[], side: number) => indices.map(k =>
    new THREE.Vector3().fromArray(xyz, (k + side * count) * 3).toArray());
  for (const [indices, mat] of [[cloth.hem, m.red], [cloth.sleeve, m.ivory]] as const) {
    ribbon(g, path(indices, 1), path(indices, 0), mat);
  }
}
