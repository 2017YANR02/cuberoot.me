import * as THREE from 'three';

// Three renders the entire opaque list again for even one transmissive pane.
// A few tiny windows in the far skyline used to multiply both the main view
// and the river's reflection pass. Keep real refraction near the building.
// World bounds and hysteresis keep the switch outside a close inspection.
export function shanghaiDistantGlass(scene:THREE.Object3D, owned:Set<THREE.Material>) {
  const proxies = new Map<THREE.MeshPhysicalMaterial, THREE.MeshPhysicalMaterial>();
  const panes: {
    mesh: THREE.Mesh; bounds: THREE.Box3;
    near: THREE.MeshPhysicalMaterial; far: THREE.MeshPhysicalMaterial;
  }[] = [];
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshPhysicalMaterial) || !o.material.transmission) return;
    const near = o.material;
    let far = proxies.get(near);
    if (!far) {
      far = near.clone();
      far.onBeforeCompile = near.onBeforeCompile;
      far.customProgramCacheKey = near.customProgramCacheKey;
      far.transmission = 0;
      far.transparent = true;
      far.forceSinglePass = true;
      far.depthWrite = false;
      far.opacity = 1 - .8 * near.transmission;
      proxies.set(near, far);
      owned.add(far);
    }
    o.updateWorldMatrix(true, false);
    const bounds = new THREE.Box3().setFromObject(o);
    panes.push({mesh:o, near, far, bounds});
  });
  return (eye:THREE.Vector3) => {
    for (const pane of panes) {
      const distance = pane.bounds.distanceToPoint(eye);
      if (distance > 460) pane.mesh.material = pane.far;
      else if (distance < 400) pane.mesh.material = pane.near;
    }
  };
}
