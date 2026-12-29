/** Shared skin geometry for live hand poses and offline validation. */
import * as THREE from 'three';
import type { FingerName, HandModel } from './handModel';

export const FINGER_NAMES: readonly FingerName[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];
export interface SkinTriangle { triangle: THREE.Triangle; box: THREE.Box3 }
interface Node { box: THREE.Box3; children?: [Node, Node]; faces?: SkinTriangle[]; points?: THREE.Vector3[]; facesDirty?: boolean }

// Match SkinnedMesh.applyBoneTransform, including the order of floating-point
// operations. Rebuild the palette for each probe: adjacent joints may have
// moved, and pose correctives can edit positions between two probes.
class SkinPose {
  private readonly palette: THREE.Matrix4[];
  private readonly source = new THREE.Vector3();
  private readonly rotated = new THREE.Vector3();

  constructor(private readonly mesh: THREE.SkinnedMesh) {
    this.palette = mesh.skeleton.bones.map(() => new THREE.Matrix4());
  }

  update() {
    const { bones, boneInverses } = this.mesh.skeleton;
    for (let i = 0; i < bones.length; i++)
      this.palette[i].multiplyMatrices(bones[i].matrixWorld, boneInverses[i]);
    return this;
  }

  vertex(index: number, out: THREE.Vector3) {
    const { position, skinWeight, skinIndex } = this.mesh.geometry.attributes;
    this.source.fromBufferAttribute(position, index).applyMatrix4(this.mesh.bindMatrix);
    out.set(0, 0, 0);
    for (let j = 0; j < 4; j++) {
      const weight = skinWeight.getComponent(index, j);
      if (weight !== 0) out.addScaledVector(this.rotated.copy(this.source)
        .applyMatrix4(this.palette[skinIndex.getComponent(index, j)]), weight);
    }
    return out.applyMatrix4(this.mesh.bindMatrixInverse);
  }
}

const poses = new WeakMap<THREE.SkinnedMesh, SkinPose>();
export function sampleSkinPose(mesh: THREE.SkinnedMesh) {
  let pose = poses.get(mesh);
  if (!pose) poses.set(mesh, pose = new SkinPose(mesh));
  return pose.update();
}

/** Triangles wholly belonging to a finger exclude the shared palm/web surface.
 * Sampling includes MANO pose-corrective deformation and actual skinning.
 */
export class FingerSurfaceSampler {
  private mesh: THREE.SkinnedMesh;
  private faces = new Map<FingerName, number[][]>();
  private vertices = new Map<FingerName, { index: number; distal: boolean }[]>();
  constructor(private model: HandModel) {
    const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
    if (!mesh) throw new Error('Hand has no skinned surface');
    this.mesh = mesh;
    const skin = mesh.geometry.getAttribute('skinIndex'), weight = mesh.geometry.getAttribute('skinWeight');
    const owners: (FingerName | undefined)[] = [];
    for (const name of FINGER_NAMES) this.vertices.set(name, []);
    for (let i = 0; i < skin.count; i++) {
      let k = 0;
      for (let j = 1; j < 4; j++) if (weight.getComponent(i, j) > weight.getComponent(i, k)) k = j;
      const bone = mesh.skeleton.bones[skin.getComponent(i, k)].name;
      const owner = FINGER_NAMES.find(name => bone.startsWith(`${name}-`));
      owners.push(owner);
      if (owner) this.vertices.get(owner)!.push({ index: i, distal: bone.includes('distal') || bone.endsWith('-tip') });
    }
    const index = mesh.geometry.index;
    if (!index) throw new Error('Hand surface must be indexed');
    for (const name of FINGER_NAMES) this.faces.set(name, []);
    for (let i = 0; i < index.count; i += 3) {
      const vertices = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const owner = owners[vertices[0]];
      if (owner && vertices.every(v => owners[v] === owner)) this.faces.get(owner)!.push(vertices);
    }
  }
  samplePoints(name: FingerName, segment?: 'distal'): { vertex: number; point: THREE.Vector3; pad: boolean }[] {
    this.model.group.updateWorldMatrix(true, false);
    this.model.group.updateMatrixWorld(true);
    const position = this.mesh.geometry.getAttribute('position');
    const toTip = this.model.fingers[name].tip.matrixWorld.clone().invert();
    const vertices = this.vertices.get(name)!;
    return (segment === 'distal' ? vertices.filter(v => v.distal) : vertices).map(({ index, distal }) => {
      const point = new THREE.Vector3().fromBufferAttribute(position, index);
      this.mesh.applyBoneTransform(index, point).applyMatrix4(this.mesh.matrixWorld);
      return { vertex: index, point, pad: distal && point.clone().applyMatrix4(toTip).z >= 0 };
    });
  }
  /** Area-weighted outward normal of the deformed skin at the bearing vertex. */
  vertexNormal(name: FingerName, vertex: number, toCube: THREE.Matrix4): THREE.Vector3 | null {
    const positions = this.mesh.geometry.getAttribute('position');
    const matrix = toCube.clone().multiply(this.mesh.matrixWorld);
    const surface = (i: number) => this.mesh.applyBoneTransform(i,
      new THREE.Vector3().fromBufferAttribute(positions, i)).applyMatrix4(matrix);
    const normal = new THREE.Vector3();
    for (const face of this.faces.get(name)!) {
      if (!face.includes(vertex)) continue;
      const a = surface(face[0]);
      normal.add(surface(face[1]).sub(a).cross(surface(face[2]).sub(a)));
    }
    // Reflection reverses triangle winding, but the palmar surface remains outward.
    if (matrix.determinant() < 0) normal.negate();
    return normal.lengthSq() > 0 ? normal.normalize() : null;
  }
  private readonly live = new Map<FingerName, LiveFingerSurface>();
  private readonly web = new Map<FingerName, LiveFingerSurface>();

  /** Valid until the next probe of this same finger and role. Use sampleWithNail for snapshots. */
  liveSurface(name: FingerName, role: 'digit' | 'web' = 'digit') {
    this.model.group.updateWorldMatrix(true, false);
    this.model.group.updateMatrixWorld(true);
    // A candidate web pose must not overwrite a retained neighbour.
    const cache = role === 'web' ? this.web : this.live;
    let surface = cache.get(name);
    if (!surface) {
      const nail = this.model.nailMeshes?.find(mesh => mesh.userData.nail.finger === name);
      cache.set(name, surface = new LiveFingerSurface(this.faces.get(name)!, nail));
    }
    return surface.update(this.mesh);
  }

  sampleWithNail(name: FingerName): SkinTriangle[] {
    const faces = this.sample(name);
    const nail = this.model.nailMeshes?.find(mesh => mesh.userData.nail.finger === name);
    if (!nail) return faces;
    const position = nail.geometry.getAttribute('position'), index = nail.geometry.index;
    const points = Array.from({ length: position.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(nail.matrixWorld));
    for (let i = 0; i < (index?.count ?? points.length); i += 3) {
      const triangle = new THREE.Triangle(points[index?.getX(i) ?? i], points[index?.getX(i + 1) ?? i + 1],
        points[index?.getX(i + 2) ?? i + 2]);
      faces.push({ triangle, box: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) });
    }
    return faces;
  }

  sample(name: FingerName): SkinTriangle[] {
    this.model.group.updateWorldMatrix(true, false);
    this.model.group.updateMatrixWorld(true);
    const positions = this.mesh.geometry.getAttribute('position');
    const cache = new Map<number, THREE.Vector3>();
    const vertex = (i: number) => {
      let v = cache.get(i);
      if (!v) {
        v = new THREE.Vector3().fromBufferAttribute(positions, i);
        this.mesh.applyBoneTransform(i, v).applyMatrix4(this.mesh.matrixWorld);
        cache.set(i, v);
      }
      return v;
    };
    return this.faces.get(name)!.map(face => {
      const triangle = new THREE.Triangle(vertex(face[0]), vertex(face[1]), vertex(face[2]));
      return { triangle, box: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) };
    });
  }
}

function tree(faces: SkinTriangle[]): Node {
  const box = new THREE.Box3();
  for (const face of faces) box.union(face.box);
  if (faces.length <= 12) return { box, faces };
  const size = box.getSize(new THREE.Vector3());
  const axis = size.x > size.y ? (size.x > size.z ? 'x' : 'z') : (size.y > size.z ? 'y' : 'z');
  const sorted = faces.slice().sort((a, b) => (a.box.min[axis] + a.box.max[axis]) - (b.box.min[axis] + b.box.max[axis]));
  const middle = Math.floor(sorted.length / 2);
  return { box, children: [tree(sorted.slice(0, middle)), tree(sorted.slice(middle))] };
}

/** Non-coplanar surface crossing, tested in both edge directions. */
export function trianglesCross(a: THREE.Triangle, b: THREE.Triangle): boolean {
  const ray = new THREE.Ray(), hit = new THREE.Vector3(), direction = new THREE.Vector3();
  for (const [source, target] of [[a, b], [b, a]]) {
    const points = [source.a, source.b, source.c];
    for (let i = 0; i < 3; i++) {
      const start = points[i], end = points[(i + 1) % 3];
      direction.subVectors(end, start);
      const length = direction.length();
      if (length < 1e-8) continue;
      ray.set(start, direction.multiplyScalar(1 / length));
      if (ray.intersectTriangle(target.a, target.b, target.c, false, hit)
        && hit.distanceTo(start) < length - 1e-7 && hit.distanceTo(start) > 1e-7) return true;
    }
  }
  return false;
}

// One mutable surface per digit, role and hand. The hierarchy only determines
// which triangle pairs to visit. All bounds, skin vertices and nail vertices
// are refreshed from the current pose before testing any pair.
export class LiveFingerSurface {
  private readonly vertices: { index: number; point: THREE.Vector3 }[] = [];
  private readonly nailPoints: THREE.Vector3[] = [];
  private readonly faces: SkinTriangle[] = [];
  private root?: Node;

  constructor(indices: number[][], private readonly nail?: THREE.Mesh) {
    const points = new Map<number, THREE.Vector3>();
    const vertex = (index: number) => {
      let point = points.get(index);
      if (!point) {
        points.set(index, point = new THREE.Vector3());
        this.vertices.push({ index, point });
      }
      return point;
    };
    const add = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
      this.faces.push({ triangle: new THREE.Triangle(a, b, c), box: new THREE.Box3() });
    };
    for (const [a, b, c] of indices) add(vertex(a), vertex(b), vertex(c));
    if (nail) {
      const { attributes, index } = nail.geometry;
      this.nailPoints = Array.from({ length: attributes.position.count }, () => new THREE.Vector3());
      const point = (i: number) => this.nailPoints[index?.getX(i) ?? i];
      for (let i = 0; i < (index?.count ?? this.nailPoints.length); i += 3) add(point(i), point(i + 1), point(i + 2));
    }
  }

  update(mesh: THREE.SkinnedMesh) {
    const pose = sampleSkinPose(mesh);
    for (const { index, point } of this.vertices) pose.vertex(index, point).applyMatrix4(mesh.matrixWorld);
    if (this.nail) {
      const position = this.nail.geometry.attributes.position;
      for (let i = 0; i < this.nailPoints.length; i++)
        this.nailPoints[i].fromBufferAttribute(position, i).applyMatrix4(this.nail.matrixWorld);
    }
    if (this.root) refit(this.root);
    else {
      updateBoxes(this.faces);
      this.root = tree(this.faces);
    }
    return this;
  }

  crosses(other: LiveFingerSurface): boolean {
    return surfacesCross(this.root!, other.root!);
  }
}

function updateBoxes(faces: SkinTriangle[]) {
  for (const { triangle: t, box } of faces) {
    box.min.copy(t.a).min(t.b).min(t.c);
    box.max.copy(t.a).max(t.b).max(t.c);
  }
}

// Leaf bounds depend only on the unique vertices. Most leaves never meet
// the other finger, so defer individual triangle bounds until they do.
function refit(node: Node): THREE.Box3 {
  if (node.children) return node.box.copy(refit(node.children[0])).union(refit(node.children[1]));
  node.points ??= [...new Set(node.faces!.flatMap(({ triangle: t }) => [t.a, t.b, t.c]))];
  node.facesDirty = true;
  return node.box.setFromPoints(node.points);
}

function surfacesCross(a: Node, b: Node): boolean {
  if (!a.box.intersectsBox(b.box)) return false;
  if (a.children) return surfacesCross(b, a.children[0]) || surfacesCross(b, a.children[1]);
  if (b.children) return surfacesCross(a, b.children[0]) || surfacesCross(a, b.children[1]);
  if (a.facesDirty) { updateBoxes(a.faces!); a.facesDirty = false; }
  if (b.facesDirty) { updateBoxes(b.faces!); b.facesDirty = false; }
  for (const f of a.faces!) {
    if (!f.box.intersectsBox(b.box)) continue;
    for (const g of b.faces!) if (f.box.intersectsBox(g.box) && trianglesCross(f.triangle, g.triangle)) return true;
  }
  return false;
}

export class FingerObstacle {
  private root: Node;
  constructor(faces: SkinTriangle[]) { this.root = tree(faces); }
  /** Signed nearest-surface distance for calibration; open web boundaries mean
   * this is a search heuristic, not a replacement for surface-crossing checks. */
  clearance(points: THREE.Vector3[], margin = .5): { minimum: number; penalty: number } {
    let minimum = Infinity, penalty = 0;
    const closest = new THREE.Vector3(), normal = new THREE.Vector3(), delta = new THREE.Vector3();
    const barycentric = new THREE.Vector3();
    for (const p of points) {
      const outside = this.root.box.distanceToPoint(p);
      if (outside > margin) { minimum = Math.min(minimum, outside); continue; }
      let distance = Infinity, signed = Infinity;
      const visit = (node: Node) => {
        if (node.box.distanceToPoint(p) > distance) return;
        if (node.children) {
          const [a, b] = node.children;
          if (a.box.distanceToPoint(p) < b.box.distanceToPoint(p)) { visit(a); visit(b); }
          else { visit(b); visit(a); }
        } else for (const { triangle } of node.faces!) {
          triangle.closestPointToPoint(p, closest);
          const d = closest.distanceTo(p);
          if (d < distance) {
            distance = d;
            triangle.getBarycoord(closest, barycentric);
            const interior = Math.min(barycentric.x, barycentric.y, barycentric.z) > 1e-6;
            signed = interior && delta.subVectors(p, closest).dot(triangle.getNormal(normal)) < 0 ? -d : d;
          }
        }
      };
      visit(this.root);
      minimum = Math.min(minimum, signed);
      penalty += Math.max(0, margin - signed) ** 2;
    }
    return { minimum, penalty: penalty / Math.max(1, points.length) };
  }
  intersections(faces: SkinTriangle[], witness?: (a: THREE.Triangle, b: THREE.Triangle) => void): number {
    let count = 0;
    const visit = (face: SkinTriangle, node: Node) => {
      if (!face.box.intersectsBox(node.box)) return;
      if (node.children) { visit(face, node.children[0]); visit(face, node.children[1]); }
      else for (const other of node.faces!) if (face.box.intersectsBox(other.box) && trianglesCross(face.triangle, other.triangle)) {
        count++;
        witness?.(face.triangle, other.triangle);
      }
    };
    for (const face of faces) visit(face, this.root);
    return count;
  }
}
