import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import Cube from '../engine/nxn/cube';
import HandsRig, { gripQuat, type HandsLoadState } from '../engine/hands/handsRig';
import { HAND_DIGITS, type HandModel } from '../engine/hands/handModel';
import { inspectHandSurface } from '../engine/hands/handSurface';
import type { StudyState } from './studyState';

// Manual inspection uses the same local hinge axes, rest bends, corrective
// shapes and subdivided display mesh as a driven turn. No cube contact solve.
function poseHand(model: HandModel, state: StudyState) {
  const sign = model.side;
  model.group.position.set(0, 0, 0);
  model.group.rotation.set(0, 0, Math.PI / 2);
  if (model.forearm) model.forearm.bone.quaternion.copy(model.forearm.bindQuat);
  for (const name of HAND_DIGITS) {
    const f = model.fingers[name];
    const a = state[name] / 100;
    const [middle, distal] = f.restBend ?? [0, 0];
    // Close the metacarpal fan into a shallow arch, without translating
    // the joints or shortening the proximal bones.
    if (f.meta) {
      const cup = name === 'pinky' ? .085 : name === 'ring' ? .049 : 0;
      const fan = name === 'index' ? -.035 : name === 'ring' ? .052 : name === 'pinky' ? .09 : 0;
      f.meta.rotation.set(0, -cup * a, sign * fan * a);
    }
    // The converted hands have different rest splays (up to 34° at
    // the little finger). Set absolute angles in the aligned palm frame.
    // The carpal joint swings the thumb across the outside of the fist.
    const angles = {
      thumb: [51 + 32 * a, 4 + 53 * a, 49 - 17 * a, 10 + 33 * a, 5 + 45 * a],
      index: [a, 81 * a, 11 - 6 * a, 100 * a, 59 * a],
      middle: [0, 79 * a, 0, 97 * a, 61 * a],
      ring: [-9 * a, 77 * a, -6 + 2 * a, 96 * a, 61 * a],
      pinky: [7 * a, 76 * a, -16 + 12 * a, 93 * a, 58 * a],
    }[name];
    const [roll, bend, fan, pip, dip] = angles.map(THREE.MathUtils.degToRad);
    f.root.rotation.set(roll * sign, -bend, fan * sign, 'ZYX');
    f.mid.rotation.set(0, middle - pip, 0);
    f.tip.rotation.set(0, distal - dip * (.64 + .36 * a), 0);
  }
  model.group.updateMatrixWorld(true);
  model.poseCorrective?.();
  model.refreshFingerBones?.();
  model.updatePalmLinks?.();
}

export function mountStudio(canvas: HTMLCanvasElement, report: (phase: HandsLoadState['hands']) => void,
  saveView: (view: StudyState['view']) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, 1, 12000);
  const orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = 55;
  orbit.maxDistance = 6000;
  orbit.zoomToCursor = true;
  orbit.screenSpacePanning = true;
  const cube = new Cube(3, false, { useStackKernel: false });
  const front = cube.table.groups.z[2];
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
    padWarmth: { value: 0 }, isolated: { value: true }, clay: { value: false },
  };
  const surfaces = new Set<THREE.MeshStandardMaterial>();
  let state: StudyState | undefined;
  let frame = 0;
  let distance = 1;
  let ready = false;

  function draw() {
    frame = 0;
    if (!ready || !state) return;
    if (state.material !== 'wire') {
      renderer.render(scene, camera);
      return;
    }
    // Fill the depth buffer with the same posed geometry first, so edges on
    // the far side of a bent finger don't show through its near surface.
    for (const m of surfaces) {
      m.colorWrite = false;
      m.polygonOffset = true;
      m.polygonOffsetFactor = 1;
      m.polygonOffsetUnits = 1;
    }
    renderer.render(scene, camera);
    for (const m of surfaces) {
      m.colorWrite = true;
      m.polygonOffset = false;
      m.wireframe = true;
    }
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
    for (const m of surfaces) m.wireframe = false;
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function currentView() {
    return [...orbit.target.toArray(), ...camera.position.clone().sub(orbit.target).divideScalar(distance).toArray()];
  }
  function fit(view: StudyState['view']) {
    if (!state) return;
    const turn = state.mode === 'turn';
    const side = state.side === 'L' ? -1 : 1;
    const height = turn ? Math.max(485, 846 / camera.aspect) : Math.max(818, 665 / camera.aspect);
    distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    if (view) {
      orbit.target.fromArray(view);
      camera.position.fromArray(view, 3);
    } else {
      if (turn) {
        orbit.target.set(side * 48, 0, 0);
        camera.position.set(side * .54, .89, 1);
      } else {
        orbit.target.set(side * 20, 71, 35);
        camera.position.set(-side * .52, .31, 1);
      }
      camera.position.normalize();
    }
    camera.position.multiplyScalar(distance).add(orbit.target);
    orbit.update();
    invalidate();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fit(state?.view ?? null);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  orbit.addEventListener('change', invalidate);
  orbit.addEventListener('end', () => saveView(currentView()));

  function update(next: StudyState) {
    const prev = state;
    state = next;
    const switched = prev?.mode !== next.mode || prev.side !== next.side;
    if (switched || next.view !== prev.view) fit(next.view);
    const models = rig.inspectionModels;
    if (!models || !ready) return;
    const turn = next.mode === 'turn';
    const dir = next.side === 'L' ? -1 : 1;
    // A zero angle ends a gesture in the simulator. Re-seat the driver
    // before sampling zero, otherwise the previous press survives a rewind.
    if (switched || (turn && next.progress === 0 && prev.progress !== 0)) {
      if (front.isPreviewing) {
        front.angle = 0;
        front.drop();
      }
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      for (const side of ['L', 'R'] as const) models[side].group.visible = turn || next.side === side;
    }
    if (turn && (switched || prev.progress !== next.progress)) {
      // Keep the group in preview even at 90°. The real rig sees the
      // intended turn sign when scrubbing backwards or jumping to the end.
      if (!front.isPreviewing) {
        for (let i = 0; i < 60 && rig.prepareTwist('z', [2], dir, 1); i++) rig.tick(16, false, false);
        front.holdPreview(dir * Math.PI / 2);
      }
      front.angle = dir * Math.PI / 2 * (next.progress / 100);
      rig.tick(0, false, false);
    } else if (!turn && (switched || HAND_DIGITS.some(digit => next[digit] !== prev[digit]))) {
      poseHand(models[next.side], next);
    }
    if (!prev || prev.skeleton !== next.skeleton) {
      rig.setSkeletonVisible(next.skeleton);
      rig.setNailsVisible(!next.skeleton);
    }
    if (!prev || prev.tone !== next.tone) rig.setSkinTone(next.tone);
    cube.visible = turn && next.cube;
    shading.isolated.value = !cube.visible;
    shading.clay.value = next.material !== 'skin';
    shading.padWarmth.value = next.warmth / 100;
    const angle = THREE.MathUtils.degToRad(next.light);
    shading.lightRotation.setFromMatrix4(new THREE.Matrix4().makeRotationY(angle));
    key.position.set(-.62, .73, .52).applyMatrix3(shading.lightRotation);
    rim.position.set(.95, .38, -.46).applyMatrix3(shading.lightRotation);
    invalidate();
  }

  const unsubscribe = rig.subscribeLoadState(() => {
    const phase = rig.getLoadState().hands;
    report(phase);
    if (phase !== 'ready' || ready) return;
    const models = rig.inspectionModels;
    if (!models) return;
    for (const model of Object.values(models)) {
      for (const mat of [model.meshes[0].material, ...model.extraMats ?? []]) {
        if (mat instanceof THREE.MeshStandardMaterial) surfaces.add(mat);
      }
    }
    for (const mat of surfaces) inspectHandSurface(mat, shading);
    while (rig.tickFade(100)) { /* complete the simulator's entrance fade before framing */ }
    ready = true;
    const initial = state;
    state = undefined;
    if (initial) update(initial);
  });
  resize();
  return {
    update, currentView,
    resetView() { fit(null); saveView(null); },
    dispose() {
      unsubscribe();
      observer.disconnect();
      orbit.dispose();
      cancelAnimationFrame(frame);
      rig.dispose();
      cube.dispose();
      renderer.dispose();
    },
  };
}
