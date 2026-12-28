import { BackSide, Box3, DoubleSide, Matrix4, Mesh, MeshPhysicalMaterial, PerspectiveCamera, Ray, Raycaster, ShadowMaterial, Vector3,
  type BufferGeometry, type Intersection, type Material, type Object3D } from 'three';

const probe = new Raycaster();
const hits: Intersection[] = [];
const point = new Vector3(), local = new Ray(), inverse = new Matrix4();
const a = new Vector3(), b = new Vector3(), c = new Vector3();
const batchSize = 32 * 3;
const batches = new WeakMap<BufferGeometry, Box3[]>();

function opaque(material: Material) {
  return material.visible && material.colorWrite && !material.userData.spaceGlass &&
    !(material instanceof ShadowMaterial) && !(material instanceof MeshPhysicalMaterial && material.transmission > 0) &&
    (!material.transparent || material.opacity >= 1);
}

// X5 batches many chairs or desk fittings by material. Their shared box
// spans the entire room. Cache smaller bounds on the immutable GLB buffers.
function blocksMesh(mesh: Mesh) {
  const { geometry, material } = mesh;
  if (Array.isArray(material) ? !material.some(opaque) : !opaque(material)) return false;
  const { index, attributes, drawRange } = geometry;
  if (!mesh.userData.x5Generated || mesh.type !== 'Mesh' || !index || Array.isArray(material) ||
      drawRange.start !== 0 || drawRange.count < index.count) {
    // Preserve Three's group, instance and draw range semantics in older rooms.
    mesh.raycast(probe, hits);
    const blocked = Array.isArray(material)
      ? hits.some(h => opaque(material[h.face?.materialIndex ?? 0]))
      : hits.length > 0;
    hits.length = 0;
    return blocked;
  }
  inverse.copy(mesh.matrixWorld).invert();
  local.copy(probe.ray).recast(probe.near).applyMatrix4(inverse);
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  if (!local.intersectsBox(geometry.boundingBox!)) return false;
  const endSq = probe.ray.at(probe.far, point).applyMatrix4(inverse).distanceToSquared(local.origin);
  let boxes = batches.get(geometry);
  if (!boxes) {
    boxes = [];
    for (let start = 0; start < index.count; start += batchSize) {
      const box = new Box3(), end = Math.min(index.count, start + batchSize);
      for (let i = start; i < end; i++) box.expandByPoint(point.fromBufferAttribute(attributes.position, index.getX(i)));
      boxes.push(box);
    }
    batches.set(geometry, boxes);
  }
  const back = material.side === BackSide, cull = material.side !== DoubleSide;
  for (let j = 0; j < boxes.length; j++) {
    const box = boxes[j];
    if (!box.containsPoint(local.origin) &&
        (!local.intersectBox(box, point) || point.distanceToSquared(local.origin) > endSq)) continue;
    const start = j * batchSize, end = Math.min(index.count, start + batchSize);
    for (let i = start; i < end; i += 3) {
      a.fromBufferAttribute(attributes.position, index.getX(i));
      b.fromBufferAttribute(attributes.position, index.getX(i + 1));
      c.fromBufferAttribute(attributes.position, index.getX(i + 2));
      if (local.intersectTriangle(back ? c : a, b, back ? a : c, cull, point) &&
          point.distanceToSquared(local.origin) <= endSq) return true;
    }
  }
  return false;
}

function blocks(node: Object3D): boolean {
  if (!node.visible) return false;
  if (node instanceof Mesh && node.layers.test(probe.layers) &&
      node.userData.spaceRuntime !== 'shadow' && blocksMesh(node)) return true;
  for (const child of node.children) if (blocks(child)) return true;
  return false;
}

/** Test only the room between the pointer and its candidate support. */
export function companyPlacementOccluded(root: Object3D, ray: Raycaster, hit: Intersection): boolean {
  const target = hit.object;
  if (!(target instanceof Mesh) || target.userData.spaceRuntime === 'reflection' ||
      target.userData.spaceRuntime === 'shadow' || 'isReflector' in target) return true;
  const material = target.material;
  if (!opaque(Array.isArray(material) ? material[hit.face?.materialIndex ?? 0] : material)) return true;
  for (let p: Object3D | null = target; p; p = p.parent) if (!p.visible) return true;

  probe.ray.copy(ray.ray);
  probe.layers.mask = ray.layers.mask & (ray.camera?.layers.mask ?? ray.layers.mask);
  probe.near = ray.near;
  // Raycaster.setFromCamera does not copy the camera's clipping planes.
  if (ray.camera instanceof PerspectiveCamera) {
    const depth = -point.setFromMatrixColumn(ray.camera.matrixWorld, 2).dot(probe.ray.direction);
    if (depth > 0) probe.near = Math.max(probe.near, ray.camera.near / depth);
  }
  // Keep closer faces of the same batch: several desks share one mesh.
  // Only exclude the half millimetre at the support itself.
  probe.far = Math.min(ray.far, hit.distance - .0005);
  return hit.distance < probe.near || hit.distance > ray.far || !target.layers.test(probe.layers) ||
    (probe.far > probe.near && blocks(root));
}

// A single GLB primitive contains several separate laminates. Connect faces
// by position because UV and normal seams may duplicate a vertex.
const panels = new WeakMap<BufferGeometry, Uint32Array>();
function panelIds(geometry: BufferGeometry) {
  const cached = panels.get(geometry);
  if (cached) return cached;
  const { index, attributes: { position } } = geometry;
  const ids = new Uint32Array((index?.count ?? position.count) / 3);
  const seen = new Map<string, number>();
  const find = (i: number) => {
    while (ids[i] !== i) {
      ids[i] = ids[ids[i]];
      i = ids[i];
    }
    return i;
  };
  for (let face = 0; face < ids.length; face++) {
    ids[face] = face;
    for (let j = face * 3; j < face * 3 + 3; j++) {
      const v = index?.getX(j) ?? j;
      const key = `${position.getX(v)},${position.getY(v)},${position.getZ(v)}`;
      const other = seen.get(key);
      if (other === undefined) seen.set(key, face);
      else ids[find(face)] = find(other);
    }
  }
  for (let i = 0; i < ids.length; i++) ids[i] = find(i);
  panels.set(geometry, ids);
  return ids;
}

/** The pointer, downward support check and adjusted sightline are independent. */
export function companyPlacementHit(root: Object3D, ray: Raycaster, hit: Intersection, snap: boolean,
  offset?: Pick<Vector3, 'x' | 'z'>): Intersection | undefined {
  const mesh = hit.object;
  if (!(mesh instanceof Mesh) || companyPlacementOccluded(root, ray, hit)) return;
  const x = hit.point.x + (offset?.x ?? 0), z = hit.point.z + (offset?.z ?? 0);
  const project = (px: number, pz: number) => {
    if (px === hit.point.x && pz === hit.point.z) return hit;
    // Include the 1 mm rolled edge of a desk, never the floor below it.
    const down = new Raycaster(new Vector3(px, hit.point.y + .003, pz), new Vector3(0, -1, 0), 0, .006);
    down.layers.mask = ray.layers.mask;
    const candidate = down.intersectObject(mesh, false).find(h => h.instanceId === hit.instanceId &&
      h.face && h.face.normal.clone().transformDirection(mesh.matrixWorld).y > .8);
    if (!candidate) return;
    if (candidate.faceIndex !== hit.faceIndex && hit.faceIndex != null && candidate.faceIndex != null) {
      const ids = panelIds(mesh.geometry);
      if (ids[hit.faceIndex] !== ids[candidate.faceIndex]) return;
    }
    const direction = candidate.point.clone().sub(ray.ray.origin);
    candidate.distance = direction.length();
    const sight = new Raycaster(ray.ray.origin.clone(), direction.normalize(), ray.near, ray.far);
    sight.camera = ray.camera;
    sight.layers.mask = ray.layers.mask;
    if (!companyPlacementOccluded(root, sight, candidate)) return candidate;
  };
  if (snap) {
    // 2.5 cm on tables for a 6 cm puzzle. Preserve the 50 cm floor grid.
    const scale = hit.point.y > .12 ? 40 : 2;
    const snapped = project(Math.round(x * scale) / scale, Math.round(z * scale) / scale);
    if (snapped) return snapped;
  }
  // An edge click may be valid even when its nearest grid point is not.
  return project(x, z);
}
