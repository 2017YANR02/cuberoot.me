import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { hooves } from './space-bund-finance-finish';

// Surface nets keep the shoulders, haunches, head and leg tendons in one
// casting. Sample near each tool only, then share a single vertex per cell.
// Working X runs along the animal, Z to its right and Y up from the granite.
const spacing = .037;
const start: Vec3 = [-2.88, -.18, -1.48];
const dims = [156, 80, 83];
const strides = [1, dims[0], dims[0] * dims[1]];
const corners = Array.from({ length: 8 }, (_, n) =>
  (n & 1) + ((n >> 1) & 1) * strides[1] + (n >> 2) * strides[2]);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const sq = (n: number) => n * n;
const near = (u: number, v: number) => Math.exp(-u * u - v * v);

function skin(field: Float32Array) {
  const cells = new Int32Array(field.length);
  const vertices: number[] = [], indices: number[] = [], edges: number[] = [];
  for (let k = 0; k < dims[2] - 1; ++k) for (let j = 0; j < dims[1] - 1; ++j) {
    let p = k * strides[2] + j * strides[1];
    for (let i = 0; i < dims[0] - 1; ++i, ++p) {
      const sign = field[p] < 0;
      let mask = 0;
      for (let c = 1; c < 8; ++c) if ((field[p + corners[c]] < 0) !== sign) mask |= 1 << c;
      if (!mask) continue;
      const at = vertices.length / 3;
      cells[p] = at;
      let x = 0, y = 0, z = 0, n = 0;
      for (let d = 0; d < 3; ++d) {
        const bit = 1 << d;
        for (let c = 0; c < 8; ++c) {
          if (c & bit || !(((mask >> c) ^ (mask >> (c + bit))) & 1)) continue;
          const a = field[p + corners[c]], b = field[p + corners[c + bit]];
          const t = Math.max(.003, Math.min(.997, a / (a - b)));
          x += (c & 1) + (d === 0 ? t : 0);
          y += ((c >> 1) & 1) + (d === 1 ? t : 0);
          z += (c >> 2) + (d === 2 ? t : 0);
          ++n;
          if (c) continue;
          const u = strides[(d + 1) % 3], v = strides[(d + 2) % 3];
          const q = cells[p - u - v], r = cells[p - (sign ? u : v)], s = cells[p - (sign ? v : u)];
          indices.push(at, r, q, at, q, s);
          edges.push(at, r, r, q, q, s, s, at);
        }
      }
      vertices.push(start[0] + (i + x / n) * spacing, start[1] + (j + y / n) * spacing, start[2] + (k + z / n) * spacing);
    }
  }
  // Fair the irregular grid along the casting. Excluding triangulation
  // diagonals avoids a visible bias in the highlight down the foreleg.
  const sum = new Float32Array(vertices.length), count = new Uint8Array(vertices.length / 3);
  const fair = (xyz: number[] | Float32Array, weight: number) => {
    sum.fill(0); count.fill(0);
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i], b = edges[i + 1];
      ++count[a]; ++count[b];
      for (let d = 0; d < 3; d++) {
        sum[a * 3 + d] += xyz[b * 3 + d];
        sum[b * 3 + d] += xyz[a * 3 + d];
      }
    }
    for (let i = 0; i < xyz.length; ++i)
      xyz[i] += weight * (sum[i] / count[Math.floor(i / 3)] - xyz[i]);
  };
  for (const weight of [.52, .47, .35]) fair(vertices, weight);
  const uv: number[] = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i], y = vertices[i + 1], z = vertices[i + 2];
    const [u, v] = faceCoordinates(x, z);
    if (u > .11 && Math.abs(v) < .51) {
      const t = smooth(.11, .25, u) * smooth(.75, 1.04, y) * smooth(1.58, 1.26, y);
      // Four rising folds open out from the bridge of the nose.
      const spread = .084 + .119 * (y - 1.04);
      const q = Math.abs(v) / spread;
      const relief = t * (.016 * Math.cos((q + .095) * Math.PI) + .007 * Math.sin(q * Math.PI * 2)) *
        smooth(2.84, 2.21, q);
      vertices[i] += relief * headCos;
      vertices[i + 2] += relief * headSin;
    }
    // Chase the folds on the outside of the continuous skin. A round
    // subtractive tool here would tunnel through the thin leg turn.
    const side = Math.sign(z), width = Math.abs(z);
    const ribs = smooth(-1.56, -1.22, x) * smooth(-.26, -.75, x) * near((y - 1.63) / .51, (width - .76) / .26);
    const limb = smooth(.49, .82, width);
    const fold = x - (.531 + .429 * (1.44 - y) - .056 * Math.sin((y - .8) * 4.84));
    const shoulder = .058 * near((fold + .25) / .19, (y - 1.41) / .33)
      - .085 * near(fold / .079, (y - 1.111) / .424)
      - .037 * near((x - .102) / .22, (y - 1.335) / .125)
      + .035 * near((fold + .133) / .092, (y - 1.036) / .272);
    const rump = .061 * near((x + 1.867) / .178, (y - 1.631) / .233)
      - .059 * near((x + 1.497) / .127, (y - 1.705) / .362)
      - .056 * near((x + 1.901) / .244, (y - 1.948) / .128);
    vertices[i + 2] += side * (limb * (shoulder + rump) + ribs * .009 * Math.sin((x - .23 * y + .13 * y * y) * 35));
    uv.push(0, y + .32 * z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Soften the copper reflection over the ribs without widening the
  // narrow incisions. Keep the surface positions fixed for this pass.
  const normals = geo.getAttribute('normal');
  sum.fill(0);
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i], b = edges[i + 1];
    for (let d = 0; d < 3; ++d) {
      sum[a * 3 + d] += normals.array[b * 3 + d];
      sum[b * 3 + d] += normals.array[a * 3 + d];
    }
  }
  const avg = new THREE.Vector3(), normal = new THREE.Vector3();
  for (let i = 0; i < normals.count; ++i) {
    normal.fromBufferAttribute(normals, i).lerp(avg.fromArray(sum, 3 * i).normalize(), .66).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  // Compare the casting to a softer copy to measure sheltered recesses.
  // A negative U bakes the depth into the steel-tool grooves. Lofted
  // appendages have ordinary [0,1] UVs and remain fully exposed.
  const envelope = new Float32Array(vertices);
  for (let i = 0; i < 11; ++i) fair(envelope, .65);
  for (let i = 0; i < normals.count; ++i) {
    avg.fromArray(envelope, 3 * i).sub(normal.fromArray(vertices, 3 * i));
    const depth = avg.dot(normal.fromBufferAttribute(normals, i));
    uv[2 * i] = -smooth(.0003, .019, depth);
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

const headAngle = .465;
const headCos = Math.cos(headAngle), headSin = Math.sin(headAngle);
export const nostrilAngle = .377;
export function head(u: number, y: number, v: number): Vec3 {
  return [1.75 + headCos * u - headSin * v, y, .483 + headSin * u + headCos * v];
}
function faceCoordinates(x: number, z: number) {
  return [headCos * (x - 1.75) + headSin * (z - .483), -headSin * (x - 1.75) + headCos * (z - .483)];
}

export function bullCasting() {
  const field = new Float32Array(strides[2] * dims[2]).fill(1);
  // Each ellipsoid uses a local orthonormal frame. Positive blend widths
  // add clay, negative widths chase the creases after the mass is built.
  function tool(p: Vec3, radius: Vec3, axis: Vec3, blend: number) {
    const a = new THREE.Vector3(...axis).normalize();
    const b = new THREE.Vector3(0, 0, 1).cross(a).normalize();
    const c = new THREE.Vector3().crossVectors(a, b);
    const join = Math.abs(blend), mode = Math.sign(blend);
    const lo: number[] = [], hi: number[] = [];
    for (let i = 0; i < 3; ++i) {
      const span = Math.sqrt(sq(a.getComponent(i) * radius[0]) +
        sq(b.getComponent(i) * radius[1]) + sq(c.getComponent(i) * radius[2])) + join;
      lo.push(Math.max(0, Math.floor((p[i] - start[i] - span) / spacing)));
      hi.push(Math.min(dims[i] - 1, Math.ceil((p[i] - start[i] + span) / spacing)));
    }
    a.divideScalar(radius[0]); b.divideScalar(radius[1]); c.divideScalar(radius[2]);
    const min = Math.min(...radius);
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) {
      let index = k * strides[2] + j * strides[1] + lo[0];
      const y = start[1] + spacing * j - p[1], z = start[2] + spacing * k - p[2];
      const ua = y * a.y + z * a.z, ub = y * b.y + z * b.z, uc = y * c.y + z * c.z;
      for (let i = lo[0]; i <= hi[0]; i++, index++) {
        const x = start[0] + spacing * i - p[0];
        const u = ua + x * a.x, v = ub + x * b.x, w = uc + x * c.x;
        const length = Math.sqrt(u * u + v * v + w * w);
        const norm = Math.sqrt(sq(u / radius[0]) + sq(v / radius[1]) + sq(w / radius[2]));
        const dist = (length - 1) * (norm > 0 ? length / norm : min);
        const old = mode * field[index];
        field[index] = mode * (Math.min(old, dist) - .25 / join * sq(Math.max(0, join - Math.abs(old - dist))));
      }
    }
  }

  // Rump, barrel, withers, brisket and lower neck. The spine descends in
  // one continuous arc, while the flank narrows just behind the last rib.
  tool([-.485, 1.544, .017], [1.826, .774, .744], [1, -.164, .044], .21);
  tool([-1.741, 1.787, -.044], [.762, .691, .684], [1, -.096, .041], .206);
  tool([.086, 1.338, .031], [1.216, .793, .775], [1, -.228, .077], .242);
  tool([.604, 1.318, .074], [.811, .724, .724], [1, -.188, .063], .192);
  tool([.974, 1.176, .139], [.981, .634, .638], [1, -.32, .251], .208);
  tool([1.047, 1.002, .193], [.811, .397, .484], [1, -.17, .214], .133);
  tool([.813, 1.688, .091], [.721, .373, .453], [1, -.401, .139], .115);
  tool([-1.446, .988, -.01], [.203, .215, .184], [1, -.21, 0], .058);

  for (const side of [1, -1]) {
    const right = side > 0;
    const hind = hooves[right ? 0 : 1], front = hooves[right ? 2 : 3];
    const segment = (p: Vec3, q: Vec3, thickness: number, width: number, join: number, extension: number) => {
      const axis: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      tool([(p[0] + q[0]) * .5, (p[1] + q[1]) * .5, (p[2] + q[2]) * .5],
        [Math.hypot(...axis) * .5 + extension, thickness, width], axis, join);
    };
    const hip: Vec3 = [-1.845, 1.84, side * .422];
    const stifle: Vec3 = [-1.74, 1.355, side * .536];
    const hock: Vec3 = [right ? -2.037 : -1.883, .928, side * .615];
    const ankle: Vec3 = [hind[0] - .056, .272, hind[1]];
    segment(hip, stifle, .525, .348, .135, .335);
    segment(stifle, hock, .318, .275, .142, .168);
    segment([hip[0] - .236, 1.942, side * .411], hock, .286, .243, .158, .185);
    segment(hock, ankle, .166, .154, .107, .18);
    segment([hock[0] - .039, .847, hock[2]], ankle, .129, .124, .052, .084);
    segment([ankle[0] - .03, .443, ankle[2]], [hind[0], .182, hind[1]], .171, .17, .042, .035);

    const shoulder: Vec3 = [.241, 1.494, side * .615 + .046];
    const elbow: Vec3 = [.534, .872, side * .694 + .034];
    const wrist: Vec3 = [front[0] - .23, .362, front[1] + side * .057];
    segment([.605, 1.548, side * .496], shoulder, .301, .296, .126, .163);
    segment(shoulder, elbow, .432, .321, .09, .178);
    segment([.144, 1.213, side * .618], [.785, .652, side * .674], .246, .252, .135, .143);
    segment(elbow, wrist, .187, .166, .116, .164);
    segment([wrist[0] - .178, .467, wrist[2]], [front[0] - .084, .216, front[1]], .173, .181, .042, .077);
  }

  // The head twists to its own right. Keep the nose and jaw forward of
  // the right hoof and leave daylight below the lower lip.
  const cast = (x: number, y: number, z: number, r: Vec3, pitch: number, k: number) =>
    tool(head(x,y,z), r, [headCos, pitch, headSin], k);
  cast(.082, 1.233, 0, [.417, .427, .441], .05, .144);
  cast(.136, 1.006, 0, [.399, .328, .378], -.41, .097);
  cast(.335, .861, 0, [.233, .316, .259], .31, .09);
  cast(.437, .606, 0, [.243, .189, .252], .17, .061);
  cast(.329, .507, 0, [.233, .177, .236], -.384, .046);
  for (const s of [-1, 1]) {
    cast(.25, 1.176, s * .279, [.205, .182, .208], -.351, .04);
    cast(.373, 1.008, s * .336, [.116, .104, .103], .06, -.032);
    cast(.449, .673, s * .201, [.127, .131, .126], -.22, .04);
    // Bore along the rim normal so the cut clears the rounded muzzle.
    // A diagonal contact on the inside would pinch the surface net.
    const tilt = headAngle + s * nostrilAngle;
    tool(head(.594, .683, s * .224), [.114, .069, .064], [Math.cos(tilt), 0, Math.sin(tilt)], -.028);
    cast(.424, .585, s * .308, [.081, .062, .075], -.36, -.027);
  }
  return skin(field);
}
