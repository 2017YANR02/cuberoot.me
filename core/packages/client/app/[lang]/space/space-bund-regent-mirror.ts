import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { guardPlanarReflection, interiorMirrorPlanes } from './space-planar-reflections';

// One planar pass per visible group, not one per mirror. The two guest
// washrooms face -Z in this frame, the suite faces +X. Derive
// each reflector from its actual exported faces, including the round edges.
export function installRegentMirror(root: THREE.Object3D, narrow: boolean) {
  const targets: { mesh: THREE.Mesh; suite: boolean }[] = [];
  root.traverse(item => {
    if (!(item instanceof THREE.Mesh)) return;
    const key = item.material.userData?.spaceShaderKey;
    if (key === 'bund-regent-vanity-v1' || key === 'bund-regent-spa-v1')
      targets.push({ mesh: item, suite: key === 'bund-regent-spa-v1' });
  });
  const groups = targets.flatMap(({ mesh, suite }) => {
    const reflection = vanityReflection(mesh, suite, narrow);
    return reflection ? [reflection] : [];
  });
  if (!groups.length) return;
  return {
    update(camera: THREE.Camera) { for (const group of groups) group.update(camera); },
    dispose() { for (const group of groups) group.dispose(); },
  };
}

function vanityReflection(mesh: THREE.Mesh, suite: boolean, narrow: boolean) {
  const geometry = mesh.geometry as THREE.BufferGeometry;
  geometry.computeBoundingBox();
  const centre = geometry.boundingBox!.getCenter(new THREE.Vector3());
  if (suite) centre.x = geometry.boundingBox!.max.x + 1;
  else centre.z = geometry.boundingBox!.min.z - 1;
  const planes = interiorMirrorPlanes(geometry, true, .25, centre);
  const plane = planes.sort((a, b) => b.area - a.area)[0];
  for (const other of planes.slice(1)) other.geometry.dispose();
  if (!plane) return;
  const size = narrow ? 512 : 1024;
  const mirror = new Reflector(plane.geometry, {
    textureWidth: size, textureHeight: size, multisample: 0, clipBias: .00012, color: 0x7b7b7a,
  });
  mirror.camera.layers.enable(4);
  mirror.name = suite ? 'Regent suite bath reflection' : 'Regent suspended vanity reflection';
  mirror.userData.spaceRuntime = 'interior-reflection';
  mirror.quaternion.copy(plane.rotation);
  mirror.position.copy(plane.origin);
  mirror.translateZ(.0018);
  mirror.visible = false;
  mesh.add(mirror);
  guardPlanarReflection(mirror, [mesh]);
  const render = mirror.onBeforeRender;
  const eye = new THREE.Vector3();
  const view = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  let active: THREE.Camera | undefined;
  let reflected = false;
  // In a transmission, water or another mirror pass, keep the silvering.
  mirror.onBeforeRender = (...args) => {
    if (args[2] !== active || reflected) return;
    reflected = true;
    render.apply(mirror, args);
  };
  plane.geometry.computeBoundingBox();
  const bounds = plane.geometry.boundingBox!;
  return {
    update(camera: THREE.Camera) {
      reflected = false;
      active = camera;
      camera.getWorldPosition(eye);
      mirror.updateWorldMatrix(true, false);
      inverse.copy(mirror.matrixWorld).invert();
      eye.applyMatrix4(inverse);
      camera.getWorldDirection(view);
      view.transformDirection(inverse);
      mirror.visible = eye.z > .012 && eye.z < (suite ? 5.4 : 3.5) && view.z < .5 &&
        eye.x > bounds.min.x - 1.72 && eye.x < bounds.max.x + 1.72 &&
        eye.y > bounds.min.y - 1.19 && eye.y < bounds.max.y + .36;
    },
    dispose() {
      mirror.removeFromParent();
      mirror.dispose();
      plane.geometry.dispose();
      active = undefined;
    },
  };
}
