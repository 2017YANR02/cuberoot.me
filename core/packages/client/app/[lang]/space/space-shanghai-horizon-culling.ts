import * as THREE from 'three';
import { releaseShanghaiBuffer } from './space-shanghai-buffer';

// These opaque skyline batches span 30 km. Their common bounding spheres
// include most cameras. Arrange each material's faces around the river bend
// so even a view across many blocks usually needs a single index range.
const cellSize = 1024;
const minGap = 3 * 2048; // Skip a second draw unless it avoids this many indices.
type Cell = { angle: number; bounds: THREE.Box3; start: number; end: number };
type Batch = { mesh: THREE.Mesh; source: THREE.BufferGeometry; sorted: THREE.BufferGeometry; order: ArrayBufferLike };

// Keep numerical loops outside the generator so the engine can optimise
// them. Yield between bounded chunks even for a single large wall mesh.
function* chunks(length: number, size: number, run: (from: number, to: number) => void) {
  for (let i = 0; i < length; i += size) {
    run(i, Math.min(i + size, length));
    yield;
  }
}

function* arrange(source: THREE.BufferGeometry) {
  const position = source.attributes.position;
  const index = source.index?.array;
  if (!(position instanceof THREE.BufferAttribute) || position.itemSize !== 3 ||
      !(position.array instanceof Float32Array) || position.normalized ||
      source.groups.length || source.drawRange.start || source.drawRange.count !== Infinity ||
      Object.keys(source.morphAttributes).length) return;
  const p = position.array;
  const length = index?.length ?? position.count;
  if (length < minGap || length % 3) return;

  const grid = new Map<number, Cell>();
  const point = new THREE.Vector3();
  const owners = new Array<Cell>(length / 3);
  yield* chunks(owners.length, 2048, (start, end) => {
    for (let t = start; t < end; t++) {
      const i = t * 3;
      const a = 3 * (index ? index[i] : i);
      const b = 3 * (index ? index[i + 1] : i + 1);
      const c = 3 * (index ? index[i + 2] : i + 2);
      const x = Math.floor((p[a] + p[b] + p[c]) / (3 * cellSize));
      const z = Math.floor((p[a + 2] + p[b + 2] + p[c + 2]) / (3 * cellSize));
      const key = x + 65536 * z;
      let cell = grid.get(key);
      if (!cell) {
        cell = { angle: 0, bounds: new THREE.Box3(), start: 0, end: 0 };
        grid.set(key, cell);
      }
      // The centroid only selects the bin. All three corners contribute to
      // the actual local bounds, including strips that cross many grid lines.
      cell.bounds.expandByPoint(point.fromArray(p, a));
      cell.bounds.expandByPoint(point.fromArray(p, b));
      cell.bounds.expandByPoint(point.fromArray(p, c));
      cell.end += 3;
      owners[t] = cell;
    }
  });
  if (grid.size < 2) return;
  const cells = Array.from(grid.values());
  for (const cell of cells) {
    const { x, z } = cell.bounds.getCenter(point);
    // The Bund to Lujiazui sightline sets the sort origin, never a visibility limit.
    cell.angle = Math.atan2(z - 1800, x + 600);
    cell.bounds.expandByScalar(.5); // Pad the clip edges for GPU float precision.
  }
  cells.sort((a, b) => a.angle - b.angle);
  let offset = 0;
  for (const cell of cells) {
    const count = cell.end;
    cell.start = cell.end = offset;
    offset += count;
  }
  // Stable counting sort. Sharing all vertex attributes preserves both
  // PBR normals and the per-building night window seed and height in UV.
  const order = position.count >= 65535 ? new Uint32Array(length) : new Uint16Array(length);
  yield* chunks(owners.length, 8192, (start, end) => {
    for (let t = start; t < end; t++) {
      const cell = owners[t];
      const i = t * 3, j = cell.end;
      cell.end += 3;
      order[j] = index ? index[i] : i;
      order[j + 1] = index ? index[i + 1] : i + 1;
      order[j + 2] = index ? index[i + 2] : i + 2;
    }
  });
  const sorted = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) sorted.setAttribute(name, attribute);
  sorted.name = source.name;
  sorted.userData = source.userData;
  sorted.boundingBox = source.boundingBox;
  sorted.boundingSphere = source.boundingSphere;
  sorted.setIndex(new THREE.BufferAttribute(order, 1));
  return { cells, sorted, order: order.buffer };
}

function bind({ mesh, sorted }: Batch, cells: Cell[]) {
  const clip = new THREE.Matrix4(), view = new THREE.Frustum();
  const extra = { start: 0, count: 0 };
  mesh.onBeforeRender = (renderer, _scene, camera, geometry, material) => {
    if (geometry !== sorted) return;
    extra.count = 0;
    sorted.setDrawRange(0, Infinity);
    if (material !== mesh.material || material.transparent || !mesh.frustumCulled) return;
    // Renderer callbacks see the current camera, including the river's
    // reflected eye, its oblique clip plane and any shifted portrait lens.
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    view.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
    let first = -1, end = 0, gapStart = 0, gapEnd = 0;
    for (const cell of cells) {
      if (!view.intersectsBox(cell.bounds)) continue;
      if (first < 0) first = cell.start;
      else if (cell.start - end > gapEnd - gapStart) {
        gapStart = end;
        gapEnd = cell.start;
      }
      end = cell.end;
    }
    // One more span handles a view across the angular seam. Bridge all
    // smaller gaps with harmless extra faces, never one draw per cell.
    if (gapEnd - gapStart >= minGap && typeof renderer.renderBufferDirect === 'function') {
      extra.start = gapEnd;
      extra.count = end - gapEnd;
      end = gapStart;
    }
    if (first < 0) sorted.setDrawRange(0, 0);
    else sorted.setDrawRange(first, end - first);
  };
  mesh.onAfterRender = (renderer, scene, camera, geometry, material) => {
    if (geometry !== sorted) return;
    sorted.setDrawRange(0, Infinity);
    // The same model-view and material uniforms are active for this pass.
    if (extra.count) renderer.renderBufferDirect(camera, scene, sorted, material, mesh, extra);
  };
  mesh.geometry = sorted;
}

// Build in small idle slices after loading. Until a batch is ready the
// original mesh renders normally. Only the new index gets its own GPU data.
export function prepareHorizon(root: THREE.Group, signal: AbortSignal) {
  const active: Batch[] = [];
  function* prepare() {
    const candidates: THREE.Mesh[] = [];
    root.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh ||
          mesh instanceof THREE.SkinnedMesh || mesh.castShadow ||
          mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender ||
          mesh.onAfterRender !== THREE.Object3D.prototype.onAfterRender) return;
      const m = mesh.material;
      if (m instanceof THREE.MeshStandardMaterial && !m.transparent && m.depthWrite &&
          /^shanghai-distance-(wall|roof|canopy)$/.test(m.userData.spaceShaderKey)) candidates.push(mesh);
    });
    const size = (m: THREE.Mesh) => m.geometry.index?.count ?? m.geometry.attributes.position?.count ?? 0;
    candidates.sort((a, b) => size(b) - size(a));
    for (const mesh of candidates) {
      const source = mesh.geometry;
      const result = yield* arrange(source);
      if (!result || mesh.geometry !== source) continue;
      const batch = { mesh, source, sorted: result.sorted, order: result.order };
      bind(batch, result.cells);
      active.push(batch);
      yield;
    }
  }
  const task = prepare();
  let cancel: () => void;
  function schedule() {
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(work, { timeout: 64 });
      cancel = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(work, 16);
      cancel = () => clearTimeout(id);
    }
  }
  function work(deadline?: IdleDeadline) {
    const budget = deadline && !deadline.didTimeout ? Math.min(2, deadline.timeRemaining() - .5) : 2;
    const stop = performance.now() + budget;
    do {
      if (signal.aborted || task.next().done) return;
    } while (performance.now() < stop);
    schedule();
  }
  if (!signal.aborted) {
    schedule();
    signal.addEventListener('abort', () => {
      cancel();
      task.return();
      for (const { mesh, source, sorted, order } of active) {
        if (mesh.geometry === sorted) mesh.geometry = source;
        mesh.onBeforeRender = THREE.Object3D.prototype.onBeforeRender;
        mesh.onAfterRender = THREE.Object3D.prototype.onAfterRender;
        sorted.dispose();
        // arrange() owns only this index. Its vertex attributes are borrowed.
        releaseShanghaiBuffer(order);
      }
      active.length = 0;
    }, { once: true });
  }

  // An explicit full-resolution photo uses the exact authored face order,
  // including all its reflection passes. Resume culling on the next frame.
  return (draw: () => void) => {
    const saved = active.filter(b => b.mesh.geometry === b.sorted);
    for (const b of saved) b.mesh.geometry = b.source;
    try { draw(); }
    finally {
      if (!signal.aborted) for (const b of saved) b.mesh.geometry = b.sorted;
    }
  };
}
