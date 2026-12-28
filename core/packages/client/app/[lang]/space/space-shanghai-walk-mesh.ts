import { Group, Mesh, type Object3D } from 'three';

export function siteKey(group: Object3D): string | undefined {
  return group.userData.spaceBundSite ?? group.userData.spacePudongSite;
}

// Both the streaming gate and the collision index must recognise the same
// primitives. GLTFLoader wraps a multi-material mesh such as Shipyard 1862
// in a group. Other child sites and runtime mirrors have separate lifetimes.
export function forEachWalkMesh(group: Object3D, visit: (mesh: Mesh) => void) {
  for (const child of group.children) {
    if (child instanceof Mesh) visit(child);
    else if (child instanceof Group && child.userData.spaceId && !siteKey(child)) {
      for (const primitive of child.children) if (primitive instanceof Mesh) visit(primitive);
    }
  }
}
