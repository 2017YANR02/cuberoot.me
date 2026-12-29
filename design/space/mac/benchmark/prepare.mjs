// Prepare exactly one common opaque pass for the native/GL experiment.
// Offline profiling input, never a playable alternate source of Shanghai.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const client = join(root, 'core/packages/client');
const THREE = createRequire(join(client, 'package.json'))('three');
const dir = join(client, 'public/assets/space/shanghai-stream');
const out = resolve(root, '.tmp/cache/space-metal');
const json = (name) => JSON.parse(readFileSync(name, 'utf8'));
const { base, source } = json(join(dir, 'index.json'));
const raw = readFileSync(join(dir, base.sha256 + '.glb.gz'));
if (createHash('sha256').update(raw).digest('hex') !== base.sha256) throw Error('City base digest mismatch');
const glb = gunzipSync(raw);
if (glb.toString('ascii', 0, 4) !== 'glTF' || glb.readUInt32LE(4) !== 2) throw Error('Expected GLB 2');
const end = glb.readUInt32LE(12) + 20;
const file = JSON.parse(glb.toString('utf8', 20, end));
const bin = glb.byteOffset + end + 8;
function array(id) {
  const acc = file.accessors[id],
    view = file.bufferViews[acc.bufferView];
  const T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[acc.componentType];
  const size = { VEC3: 3, SCALAR: 1 }[acc.type];
  if (!T || !size || acc.sparse || view.byteStride || view.buffer) throw Error('Unexpected accessor ' + id);
  return new T(glb.buffer, bin + (view.byteOffset ?? 0) + (acc.byteOffset ?? 0), acc.count * size);
}
const north = json(join(client, 'app/[lang]/space/space-shanghai-cameras.json')).northBund;
// Optional measured pose accounts for collision correction in the game.
const lens = process.argv[2]
  ? json(process.argv[2]).lens
  : { eye: north.camera, aim: north.target, fov: 46, near: 1, far: 100000, aspect: 1.6 };
const { eye, aim } = lens;
const camera = new THREE.PerspectiveCamera(lens.fov, lens.aspect, lens.near, lens.far);
const yaw = Math.atan2(eye[0] - aim[0], eye[2] - aim[2]);
const radius = Math.hypot(eye[0] - aim[0], eye[2] - aim[2]);
const matrices = [],
  frusta = [];
for (let frame = 0; frame < 120; frame++) {
  const q = (frame / 120) * 2 * Math.PI,
    h = yaw + 0.505 * Math.sin(q),
    r = radius * (1 - 0.09 * Math.sin(2 * q));
  camera.position.set(aim[0] + r * Math.sin(h), eye[1] + 32 * Math.sin(2 * q), aim[2] + r * Math.cos(h));
  camera.lookAt(...aim);
  camera.updateMatrixWorld();
  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  matrices.push(...vp.elements);
  frusta.push(new THREE.Frustum().setFromProjectionMatrix(vp));
}

mkdirSync(out, { recursive: true });
const vb = openSync(join(out, 'vertices.bin'), 'w');
const ib = openSync(join(out, 'indices.bin'), 'w');
const pos = new THREE.Vector3(),
  normal = new THREE.Vector3(),
  box = new THREE.Box3(),
  nm = new THREE.Matrix3();
const eyePt = new THREE.Vector3(...eye);
let meshes = 0,
  vertices = 0,
  indices = 0;
function append(p, matrix) {
  const mat = file.materials[p.material];
  if (
    (p.mode ?? 4) !== 4 ||
    (mat?.alphaMode ?? 'OPAQUE') !== 'OPAQUE' ||
    mat?.extensions?.KHR_materials_transmission ||
    !p.attributes.NORMAL
  )
    return;
  const a = file.accessors[p.attributes.POSITION];
  box.min.fromArray(a.min);
  box.max.fromArray(a.max);
  box.applyMatrix4(matrix);
  if (box.distanceToPoint(eyePt) > 5800 || !frusta.some((f) => f.intersectsBox(box))) return;
  const color = mat?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
  const [r, g, b] = color.map((c) => Math.round(Math.sqrt(Math.max(0, Math.min(c, 1))) * 255));
  const positions = array(p.attributes.POSITION),
    normals = array(p.attributes.NORMAL);
  const data = Buffer.allocUnsafe(a.count * 20);
  nm.getNormalMatrix(matrix);
  for (let i = 0, o = 0; i < a.count; i++, o += 20) {
    pos.fromArray(positions, i * 3).applyMatrix4(matrix);
    normal.fromArray(normals, i * 3).applyNormalMatrix(nm);
    data.writeFloatLE(pos.x, o);
    data.writeFloatLE(pos.y, o + 4);
    data.writeFloatLE(pos.z, o + 8);
    data[o + 12] = Math.round(normal.x * 127);
    data[o + 13] = Math.round(normal.y * 127);
    data[o + 14] = Math.round(normal.z * 127);
    data[o + 15] = 0;
    data[o + 16] = r;
    data[o + 17] = g;
    data[o + 18] = b;
    data[o + 19] = 255;
  }
  const local = array(p.indices),
    faces = new Uint32Array(local.length);
  for (let i = 0; i < faces.length; i++) faces[i] = local[i] + vertices;
  writeSync(vb, data);
  writeSync(ib, faces);
  vertices += a.count;
  indices += faces.length;
  meshes++;
}
function visit(id, world) {
  const n = file.nodes[id],
    matrix = new THREE.Matrix4();
  if (n.matrix) matrix.fromArray(n.matrix);
  else
    matrix.compose(
      new THREE.Vector3(...(n.translation ?? [0, 0, 0])),
      new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
      new THREE.Vector3(...(n.scale ?? [1, 1, 1])),
    );
  matrix.premultiply(world);
  if (n.mesh !== undefined && !n.extensions?.EXT_mesh_gpu_instancing && n.extras?.spaceVisible !== false) {
    for (const p of file.meshes[n.mesh].primitives) append(p, matrix);
  }
  for (const child of n.children ?? []) visit(child, matrix);
}
for (const n of file.scenes[file.scene ?? 0].nodes) visit(n, new THREE.Matrix4());
closeSync(vb);
closeSync(ib);
const meta = {
  source,
  lens,
  meshes,
  vertices,
  triangles: indices / 3,
  width: 1586,
  height: 992,
  frames: matrices.length / 16,
};
writeFileSync(join(out, 'matrices.bin'), new Float32Array(matrices));
writeFileSync(join(out, 'manifest.json'), JSON.stringify(meta, null, 2) + '\n');
console.log(meta);
