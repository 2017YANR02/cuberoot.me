import { Box3, type Group, Matrix4, Mesh, type Object3D, Vector3 } from 'three';
import { SIZE } from './define';

/** Center a detached assembly around the orbit pivot. Work in local
 * coordinates so the camera, a rotated puzzle and the rear view all use
 * the same scale. Called on selection or separation, never on a hand turn. */
export function frameInspection(group: Group) {
  const bounds = new Box3(), box = new Box3();
  function collect(node: Object3D, parent: Matrix4) {
    if (!node.visible) return;
    if (node.matrixAutoUpdate) node.updateMatrix();
    const pose = new Matrix4().multiplyMatrices(parent, node.matrix);
    if (node instanceof Mesh) {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      bounds.union(box.copy(node.geometry.boundingBox).applyMatrix4(pose));
    }
    for (const child of node.children) collect(child, pose);
  }
  const orientation = new Matrix4().makeRotationFromQuaternion(group.quaternion);
  for (const child of group.children) collect(child, orientation);
  const span = bounds.getSize(new Vector3());
  const diameter = Math.max(span.x, span.y, span.z, span.length() * .82);
  if (diameter > 0) {
    const scale = 4.4 * SIZE / diameter;
    group.scale.setScalar(scale);
    bounds.getCenter(group.position).multiplyScalar(-scale);
  }
}
