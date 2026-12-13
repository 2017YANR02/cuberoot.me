import * as THREE from 'three';
import Cube from '../engine/nxn/cube';
import HandsRig from '../engine/hands/handsRig';
import { inspectHandSurface } from '../engine/hands/handSurface';
import { focusWeights } from './editSession';

// The studio and the sequence player use the same scale, skin and lighting.
export function handScene(camera: THREE.PerspectiveCamera) {
  const scene = new THREE.Scene();
  const cube = new Cube(3, false, { useStackKernel: false });
  const rig = new HandsRig();
  const { x, y, z } = cube.table.groups;
  rig.attachCube({ order: cube.order, instancedRenderer: cube.instancedRenderer, table: { groups: { x, y, z } } });
  rig.setEnabled(true);
  const key = new THREE.DirectionalLight(0xfff3e6, 2.15);
  const rim = new THREE.DirectionalLight(0xc4dcff, 1.4);
  camera.add(key, rim, key.target, rim.target);
  scene.add(rig, cube, camera, new THREE.HemisphereLight(0xfff8ef, 0xacbad0, 1.95));

  const shading = {
    lightRotation: new THREE.Matrix3(),
    focusDigit: { value: 0 },
    padWarmth: { value: 0 }, isolated: { value: true }, clay: { value: false },
  };
  const surfaces = new Set<THREE.MeshStandardMaterial>();

  function light(degrees: number) {
    const angle = THREE.MathUtils.degToRad(degrees);
    shading.lightRotation.setFromMatrix4(new THREE.Matrix4().makeRotationY(angle));
    key.position.set(-.62, .73, .52).applyMatrix3(shading.lightRotation);
    rim.position.set(.95, .38, -.46).applyMatrix3(shading.lightRotation);
  }
  function prepare() {
    const models = rig.inspectionModels;
    if (!models) return;
    for (const model of Object.values(models)) {
      focusWeights(model);
      for (const mat of [model.meshes[0].material, ...model.extraMats ?? []]) {
        if (mat instanceof THREE.MeshStandardMaterial) surfaces.add(mat);
      }
    }
    for (const mat of surfaces) inspectHandSurface(mat, shading);
    while (rig.tickFade(100)) { /* complete the simulator's entrance fade before framing */ }
  }
  return { scene, cube, rig, shading, surfaces, light, prepare };
}
