import * as THREE from 'three';
import { LEAF_KEY } from './space-shanghai-planting';
import { releaseProxyAfterUpload, trackShanghaiGeometry, releaseShanghaiBuffer } from './space-shanghai-buffer';

type Crown = {
  mesh: THREE.Mesh;
  source: THREE.BufferGeometry;
  reduced: THREE.BufferGeometry;
  bounds: THREE.Box3;
  distant: boolean;
};

// The surveyed trees have hundreds of overlapping leaf sprays per crown.
// Group only independent four-corner cards in the same small volume. Keep the
// original cutout, normal and depth testing. Sparse branches stay intact.
function clusterSprays(g: THREE.BufferGeometry, step: number) {
  const { position, normal, uv } = g.attributes;
  const ix = g.index?.array;
  if (!ix || ix.length < 96 || ix.length % 6 || !normal || !uv ||
      !position || position.count * 3 !== ix.length * 2 ||
      g.groups.length || g.drawRange.count !== Infinity || g.drawRange.start ||
      Object.keys(g.attributes).some(k => k !== 'position' && k !== 'normal' && k !== 'uv')) return;
  const bins = new Map<number, number>();
  const cards = ix.length / 6;
  const representative = new Uint32Array(cards), count = new Uint8Array(cards);
  const centre = new Float32Array(cards * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const mid = new THREE.Vector3();
  let size = 0;
  for (let i = 0; i < ix.length; i += 6) {
    // Arbitrary meshes and meshopt-reordered triangles need their source order.
    const base = i/6*4;
    let corners = 0;
    for (let k = 0; k < 6; k++) {
      const corner = ix[i+k] - base;
      if (corner < 0 || corner >= 4) return;
      corners |= 1 << corner;
    }
    if (corners !== 15) return;
    a.fromBufferAttribute(position, base);
    b.fromBufferAttribute(position, base+1);
    c.fromBufferAttribute(position, base+2);
    d.fromBufferAttribute(position, base+3);
    mid.copy(a).add(b).add(c).add(d).multiplyScalar(.25);
    const key = Math.floor(mid.x / step) + 65536 * (Math.floor(mid.z / step) + 65536 * Math.floor(mid.y / step));
    let j = bins.get(key);
    if (j === undefined || count[j] === 4) {
      j = size++;
      bins.set(key, j);
      representative[j] = i;
    }
    count[j]++;
    centre[3*j] += mid.x;
    centre[3*j+1] += mid.y;
    centre[3*j+2] += mid.z;
  }
  if (size > cards * .75) return;

  const positions = new Float32Array(size*12), normals = new Int8Array(size*12);
  const coords = new Float32Array(size*8);
  const index = size*4 < 65535 ? new Uint16Array(size*6) : new Uint32Array(size*6);
  for (let j = 0; j < size; j++) {
    const base = representative[j], source = base/6*4;
    mid.setScalar(0);
    for (let k = 0; k < 4; k++) mid.add(a.fromBufferAttribute(position, source+k));
    mid.multiplyScalar(.25);
    c.fromArray(centre, j*3).multiplyScalar(1/count[j]);
    // Conserve projected leaf area while keeping each stem at the measured
    // cluster centre. Do not expand isolated cards.
    const scale = Math.sqrt(count[j]);
    for (let k = 0; k < 4; k++) {
      const dst = j*4+k;
      a.fromBufferAttribute(position, source+k).sub(mid).multiplyScalar(scale).add(c).toArray(positions, dst*3);
      b.fromBufferAttribute(normal, source+k).normalize().multiplyScalar(127).round().toArray(normals, dst*3);
      coords[dst*2] = uv.getX(source+k);
      coords[dst*2+1] = uv.getY(source+k);
    }
    for (let k = 0; k < 6; k++) index[j*6+k] = ix[base+k] - source + j*4;
  }
  const result = new THREE.BufferGeometry();
  result.setIndex(new THREE.BufferAttribute(index, 1));
  result.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  result.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true));
  result.setAttribute('uv', new THREE.BufferAttribute(coords, 2));
  result.computeBoundingBox();
  result.computeBoundingSphere();
  releaseProxyAfterUpload(result);
  return result;
}

export class ShanghaiCanopy {
  private crowns: Crown[] = [];
  private active: Crown[] = [];

  constructor(nodes: Map<string, THREE.Object3D>) {
    for (const mesh of nodes.values()) {
      if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh ||
          mesh instanceof THREE.SkinnedMesh || mesh.material?.userData?.spaceShaderKey !== LEAF_KEY) continue;
      const source = mesh.geometry;
      const scale = mesh.matrixWorld.getMaxScaleOnAxis();
      if (!scale) continue;
      const reduced = clusterSprays(source, 2.2 / scale);
      if (!reduced) continue;
      if (!source.boundingBox) source.computeBoundingBox();
      const bounds = source.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
      this.crowns.push({ mesh, source, reduced, bounds, distant: false });
    }
  }

  select(eye: THREE.Vector3, lens: number) {
    for (const c of this.crowns) {
      c.distant = c.bounds.distanceToPoint(eye) > (c.distant ? 760 : 890) * lens;
    }
  }

  begin() {
    for (const c of this.crowns) {
      if (!c.distant || !c.mesh.visible || c.mesh.geometry !== c.source) continue;
      c.mesh.geometry = c.reduced;
      this.active.push(c);
    }
  }

  end() {
    for (const c of this.active) c.mesh.geometry = c.source;
    this.active.length = 0;
  }

  dispose() {
    const buffers = new Set<ArrayBuffer>();
    for (const c of this.crowns) {
      c.reduced.dispose();
      trackShanghaiGeometry(buffers, c.reduced);
    }
    buffers.forEach(releaseShanghaiBuffer);
    this.crowns.length = 0;
  }
}
