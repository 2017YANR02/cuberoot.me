import * as THREE from 'three';

// Three renders the entire opaque list again for even one transmissive pane.
// A few tiny windows in the far skyline used to multiply both the main view
// and the river's reflection pass. Keep real refraction near the building.
// World bounds and hysteresis keep the switch outside a close inspection.
export function shanghaiDistantGlass(scene:THREE.Object3D, owned:Set<THREE.Material>) {
  const proxies = new Map<THREE.MeshPhysicalMaterial, THREE.MeshPhysicalMaterial>();
  const panes: {
    mesh: THREE.Mesh; bounds: THREE.Box3; range: number; campus: boolean;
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
    // The campus curtain walls are visible across the whole park. At
    // that distance a pane occupies a few pixels, but refraction still
    // triggers a second city pass in both the river and fountain probes.
    const campus=String(o.userData.spaceId ?? '').startsWith('authored/alibaba-xuhui-');
    panes.push({mesh:o, near, far, bounds, campus, range:campus?78:400});
  });
  return (eye:THREE.Vector3, moving = false) => {
    for (const pane of panes) {
      const distance = pane.bounds.distanceToPoint(eye);
      // These long curtain walls use single sheets of glass. During travel
      // retain their tint, reflections and opacity without rendering the
      // entire city a second time. Stills recover the refractive material.
      if ((moving && pane.campus) || distance > pane.range*1.15) pane.mesh.material = pane.far;
      else if (distance < pane.range) pane.mesh.material = pane.near;
    }
  };
}
