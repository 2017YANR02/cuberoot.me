import * as THREE from 'three';
import type { HandModel } from './handModel';

/**
 * Split each triangle into four for display. Each new vertex carries both
 * endpoints so the shader can evaluate a curved midpoint AFTER skinning.
 * Averaging bone weights before bending would pull the knuckle inwards.
 * Keep the contact sampler's indices, landmarks and pose buffers untouched.
 */
export function subdivideHand(model: HandModel) {
  const skin = model.meshes[0] as THREE.SkinnedMesh;
  const source = skin.geometry;
  const triangles = source.index;
  if (!triangles || !skin.isSkinnedMesh) return;
  const geometry = new THREE.BufferGeometry();
  const count = source.attributes.position.count;
  const edgeIds = new Map<number, number>();
  const first: number[] = [], second: number[] = [];
  function midpoint(a: number, b: number) {
    if (a > b) [a,b] = [b,a];
    const key = a*count+b;
    const existing = edgeIds.get(key);
    if (existing !== undefined) return existing;
    const vertex = count + first.length;
    edgeIds.set(key, vertex);
    first.push(a);
    second.push(b);
    return vertex;
  }
  const indices: number[] = [];
  for (let i = 0; i < triangles.count; i += 3) {
    const a = triangles.getX(i), b = triangles.getX(i+1), c = triangles.getX(i+2);
    const ab = midpoint(a,b), bc = midpoint(b,c), ca = midpoint(c,a);
    indices.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca);
  }
  geometry.setIndex(indices);
  const size = count + first.length;
  const starts = Uint32Array.from(first), ends = Uint32Array.from(second);
  const updates: (() => void)[] = [];
  for (const name of ['position','normal','skinIndex','skinWeight','color','uv','bindHand','fingerPad','ridgeFlow']) {
    const attr = source.getAttribute(name) as THREE.BufferAttribute;
    const n = attr.itemSize;
    const input = attr.array;
    const output = new Float32Array(size*n);
    const data = new THREE.BufferAttribute(output, n);
    geometry.setAttribute(name, data);
    if (name === 'position' || name === 'normal' || name === 'skinIndex' || name === 'skinWeight') {
      const other = new Float32Array(size*n);
      const end = new THREE.BufferAttribute(other, n);
      geometry.setAttribute('end' + name[0].toUpperCase() + name.slice(1), end);
      let version = -1;
      const copy = () => {
        if (attr.version === version) return;
        version = attr.version;
        output.set(input);
        for (let i = 0, dst = count*n; i < starts.length; i++) {
          const a = starts[i]*n, b = ends[i]*n;
          for (let k = 0; k < n; k++, dst++) {
            output[dst] = input[a+k];
            other[dst] = input[b+k];
          }
        }
        data.needsUpdate = end.needsUpdate = true;
      };
      copy();
      if (name === 'position' || name === 'normal') updates.push(copy);
    } else {
      output.set(input);
      for (let i = 0, dst = count*n; i < starts.length; i++) {
        for (let k = 0; k < n; k++, dst++)
          output[dst] = .5 * (input[starts[i]*n+k] + input[ends[i]*n+k]);
      }
    }
  }
  const display = new THREE.SkinnedMesh(geometry, skin.material);
  display.bind(skin.skeleton, skin.bindMatrix);
  display.frustumCulled = false;
  display.raycast = skin.raycast;
  display.name = skin.name + '-smooth';
  source.setDrawRange(0, 0);
  skin.add(display);
  model.meshes.push(display);
  // Pose and contact corrections can both update the source buffers. Copy
  // them once, after the final solver pass, including the first visible pose.
  const refresh = model.refreshFingerBones;
  model.refreshFingerBones = () => {
    refresh?.();
    for (const copy of updates) copy();
  };
}

export const edgeAttributes = /* glsl */`
  attribute vec3 endPosition;
  attribute vec3 endNormal;
  attribute vec4 endSkinIndex;
  attribute vec4 endSkinWeight;
`;

export const curveEdge = /* glsl */`
  if (dot(endSkinWeight, vec4(1.)) > .5) {
    mat4 endPose = endSkinWeight.x * getBoneMatrix(endSkinIndex.x)
      + endSkinWeight.y * getBoneMatrix(endSkinIndex.y)
      + endSkinWeight.z * getBoneMatrix(endSkinIndex.z)
      + endSkinWeight.w * getBoneMatrix(endSkinIndex.w);
    endPose = bindMatrixInverse * endPose * bindMatrix;
    vec3 delta = (endPose * vec4(endPosition, 1.)).xyz - transformed;
    vec3 a = normalize(objectNormal);
    vec3 b = normalize(mat3(endPose) * endNormal);
    transformed += .5 * delta;
    // Cubic Hermite midpoint with tangents in the endpoint tangent planes.
    // Keep the original plane near the cube and cap bulge at 0.28 mm.
    vec3 curve = .125 * (dot(delta,b)*b - dot(delta,a)*a);
    vec3 atRig = (viewToHandRig * modelViewMatrix * vec4(transformed, 1.)).xyz;
    float clearance = contactGap(atRig);
    transformed += curve * min(1., .00028 / max(length(curve), .000001))
      * smoothstep(2., 16., clearance);
    transformedNormal = normalMatrix * (a+b);
    vNormal = normalize(transformedNormal);
  }
`;
