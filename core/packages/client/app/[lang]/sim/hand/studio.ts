import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { SIZE } from '../engine/define';
import Cube from '../engine/nxn/cube';
import HandsRig, { gripQuat, type HandsLoadState } from '../engine/hands/handsRig';
import { HAND_DIGITS, type HandModel } from '../engine/hands/handModel';
import { inspectHandSurface } from '../engine/hands/handSurface';
import type { StudyState } from './studyState';
import { editControls, type EditorEvents } from './editControls';
import { EditSession, focusWeights } from './editSession';
import { guideColors, layout, views } from './editViews';
import { cubeMm, horizontalFov, mirrorCm, monitorAspect, positionCm, slots, verticalFov, type CameraPlan, type MirrorSetup } from './cameraPlan';
import { turnPreview } from './turnPreview';

type StudioState = StudyState & { mirrorPose?: MirrorSetup };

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

export function mountStudio(canvas: HTMLCanvasElement, guides: HTMLCanvasElement, report: (phase: HandsLoadState['hands']) => void,
  saveView: (view: StudyState['view']) => void, events: EditorEvents & { unavailable(value: boolean): void }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, 1, 12000);
  const eye = new THREE.PerspectiveCamera(1, monitorAspect, 1, 12000);
  let mirror: ReturnType<typeof createMirror> | undefined;
  const orbit = new OrbitControls(camera, canvas);
  const controls = editControls(canvas, guides, events, invalidate);
  let session: EditSession | undefined;
  orbit.minDistance = 55;
  orbit.maxDistance = 6000;
  orbit.zoomToCursor = true;
  orbit.screenSpacePanning = true;
  const cube = new Cube(3, false, { useStackKernel: false });
  const front = cube.table.groups.z[2];
  const rig = new HandsRig();
  const preview = turnPreview(cube, rig);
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
  let state: StudioState | undefined;
  let frame = 0;
  let distance = 1;
  let ready = false;

  function draw() {
    frame = 0;
    if (!ready || !state) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (state.mode === 'shoot' && state.cams) {
      renderCameras(state.cams, state.material === 'wire', state.mirrorPose);
      return;
    }
    const panes = views(camera, w, h, session);
    if (session) session.ghost.material.color.setStyle(guideColors(guides).muted);
    renderer.setScissorTest(panes.length > 1);
    for (const pane of panes) {
      renderer.setViewport(pane.x, h - pane.y - pane.h, pane.w, pane.h);
      renderer.setScissor(pane.x, h - pane.y - pane.h, pane.w, pane.h);
      renderView(pane.camera, state.material === 'wire');
    }
    renderer.setScissorTest(false);
    controls.paint(session, panes);
  }
  // The mirror shares A's crop and depth buffer. Hands can obscure the glass.
  function createMirror(cm: number) {
    const plane = new THREE.PlaneGeometry(mirrorCm.width * cm, mirrorCm.height * cm);
    const glass = new Reflector(plane, { textureWidth: 1024, textureHeight: 576, multisample: 0,
      color: new THREE.Color().setScalar(.5) });
    const rim = new THREE.MeshBasicMaterial({ color: guideColors(guides).y });
    const frame = new THREE.Mesh(plane, rim);
    frame.position.z = -.05 * cm;
    frame.scale.set(1.025, 1.03, 1);
    glass.add(frame);
    scene.add(glass);
    return { glass, dispose() {
      scene.remove(glass);
      rim.dispose();
      glass.dispose();
      plane.dispose();
    } };
  }
  // The overlay owns the responsive 16:9 frames. Use their actual CSS bounds
  // so the hit areas and crops agree even when the side panel is being resized.
  function renderCameras(plan: CameraPlan, wire: boolean, setup?: MirrorSetup) {
    const bounds = canvas.getBoundingClientRect();
    const cm = SIZE * cube.order * 10 / cubeMm;
    renderer.clear();
    renderer.setScissorTest(true);
    const monitors = canvas.parentElement!.querySelectorAll<HTMLElement>('[data-monitor]');
    for (const monitor of monitors) {
      const i = slots.indexOf(monitor.dataset.monitor as typeof slots[number]);
      const box = monitor.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const x = box.left - bounds.left, y = bounds.bottom - box.bottom;
      renderer.setViewport(x, y, box.width, box.height);
      renderer.setScissor(x, y, box.width, box.height);
      eye.position.fromArray(positionCm(plan[i])).multiplyScalar(cm);
      const reflection = i === 0 ? setup : undefined;
      eye.fov = verticalFov(reflection?.fov ?? horizontalFov);
      eye.updateProjectionMatrix();
      if (reflection) {
        const { glass } = mirror ??= createMirror(cm);
        glass.position.copy(reflection.center).multiplyScalar(cm);
        glass.lookAt(glass.position.clone().add(reflection.normal));
        glass.visible = true;
        eye.up.copy(reflection.up);
        eye.lookAt(eye.position.clone().add(reflection.direction));
      } else {
        eye.up.set(0, 1, 0);
        eye.lookAt(0, 0, 0);
      }
      renderView(eye, wire);
      if (mirror) mirror.glass.visible = false;
    }
    renderer.setScissorTest(false);
  }
  function renderView(eye: THREE.Camera, wire: boolean) {
    if (!wire && !shading.focusDigit.value) {
      renderer.render(scene, eye);
      return;
    }
    // Fill the depth buffer with the same posed geometry first, so edges on
    // the far side of a bent finger don't show through its near surface.
    for (const m of surfaces) {
      m.colorWrite = false;
      m.polygonOffset = wire;
      m.polygonOffsetFactor = 1;
      m.polygonOffsetUnits = 1;
    }
    const ghost = session?.ghost;
    const visible = ghost?.visible;
    if (ghost) ghost.visible = false;
    renderer.render(scene, eye);
    if (ghost) ghost.visible = Boolean(visible);
    for (const m of surfaces) {
      m.colorWrite = true;
      m.polygonOffset = false;
      m.wireframe = wire;
    }
    renderer.autoClear = false;
    renderer.render(scene, eye);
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
    const turn = state.mode !== 'pose';
    const side = state.side === 'L' ? -1 : 1;
    const height = turn ? Math.max(485, 846 / camera.aspect) : Math.max(818, 665 / camera.aspect);
    distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    if (state.mode === 'shoot') {
      // Keep the studio lights in one fixed world frame across both cameras.
      orbit.target.set(0, 0, 0);
      camera.position.set(0, .75, 1).normalize();
    } else if (view) {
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
    const [main] = layout(width, height, !!state?.edit && state.multi && state.mode !== 'shoot');
    // OrbitControls normalizes cursor zoom against its whole DOM element.
    // Split views orbit the shared target instead of the adjacent viewport.
    orbit.zoomToCursor = main.w === width && main.h === height;
    camera.aspect = main.w / main.h;
    camera.updateProjectionMatrix();
    fit(state?.view ?? null);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  orbit.addEventListener('change', invalidate);
  orbit.addEventListener('end', () => saveView(currentView()));

  function update(next: StudioState) {
    const prev = state;
    state = next;
    const shoot = next.mode === 'shoot';
    orbit.enabled = !shoot;
    const switched = prev?.mode !== next.mode || prev.side !== next.side;
    if ((prev?.edit && prev.multi && prev.mode !== 'shoot') !== (next.edit && next.multi && !shoot)) resize();
    else if (switched || next.view !== prev.view) fit(next.view);
    const models = rig.inspectionModels;
    if (!models || !ready) return;
    const turn = next.mode !== 'pose';
    const changed = switched || (shoot && (prev.move !== next.move || prev.trick !== next.trick))
      || (turn ? prev.progress !== next.progress : HAND_DIGITS.some(d => prev[d] !== next[d]));
    const rebuild = changed || prev?.edit !== next.edit || (next.edit && (
      prev.hand !== next.hand || prev.finger !== next.finger || prev.joint !== next.joint || prev.frames !== next.frames ||
      prev.tool !== next.tool || prev.spin !== next.spin || prev.skeleton !== next.skeleton || prev.pin !== next.pin || prev.multi !== next.multi ||
      prev.ghost !== next.ghost || prev.dim !== next.dim));
    if (rebuild && session) {
      controls.set();
      session.dispose();
      session = undefined;
    }
    if (switched) {
      preview.release();
      if (!turn) rig.setGrips(gripQuat('home'), gripQuat('home'));
      for (const side of ['L', 'R'] as const) models[side].group.visible = turn || next.side === side;
    }
    if (changed) {
      const move = shoot ? next.move : next.side === 'L' ? "F'" : 'F';
      events.unavailable(turn && !preview.sample(move, shoot ? next.trick : 'auto', next.progress));
      if (!turn) poseHand(models[next.side], next);
    }
    if (!prev || prev.skeleton !== next.skeleton) {
      rig.setSkeletonVisible(next.skeleton);
      rig.setNailsVisible(!next.skeleton);
    }
    if (!prev || prev.tone !== next.tone) rig.setSkinTone(next.tone);
    if (shoot && next.edit && next.trick === 'auto' && (next.move === 'F' || next.move === "F'") && !session) {
      // Preview existing F/F' edits without enabling handles or writing keyframes.
      const side = next.move === 'F' ? 'R' : 'L';
      if (next.frames.some(f => f.track.startsWith('t' + side))) {
        session = new EditSession({ ...next, mode: 'turn', side, ghost: false }, models, front.angle);
      }
    } else if (!shoot && next.edit && !session) {
      session = new EditSession(next, models, turn ? front.angle : null);
      scene.add(session.ghost);
      controls.set(session);
    }
    const digit = !shoot && session && next.dim
      ? (HAND_DIGITS.indexOf(next.finger) + 1) * models[session.side].side : 0;
    if (digit && session && digit !== shading.focusDigit.value) {
      for (const model of Object.values(models)) focusWeights(model, model === models[session.side] ? next.finger : undefined);
    }
    shading.focusDigit.value = digit;
    for (const mat of surfaces) {
      if (mat.transparent !== !!shading.focusDigit.value) {
        mat.transparent = !!shading.focusDigit.value;
        mat.needsUpdate = true;
      }
    }
    cube.visible = shoot || (turn && next.cube);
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
      focusWeights(model);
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
    nudge: controls.nudge, key: controls.key,
    snapshot: () => session?.snapshot(),
    focusFinger() {
      if (!session) return;
      const { root, mid, tip, end } = session.points;
      const center = root.add(mid).add(tip).add(end).multiplyScalar(.25);
      const axis = camera.position.clone().sub(orbit.target).normalize();
      orbit.target.copy(center);
      camera.position.copy(center).addScaledVector(axis, Math.max(690, 700 / camera.aspect));
      orbit.update();
      saveView(currentView());
    },
    resetView() { fit(null); saveView(null); },
    dispose() {
      unsubscribe();
      observer.disconnect();
      controls.dispose();
      session?.dispose();
      orbit.dispose();
      cancelAnimationFrame(frame);
      preview.release();
      mirror?.dispose();
      rig.dispose();
      cube.dispose();
      renderer.dispose();
    },
  };
}
