import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createVessel, vesselSpecs, type Section, type VesselKind, type VesselModel } from './vessels';

export type VesselView = {
  section: Section | '';
  selected: string | null;
  removed: ReadonlySet<string>;
  spread: number;
  open: boolean;
  running: boolean;
  night: boolean;
};

function angleFor(section: VesselView['section'], aspect: number) {
  // Both models face -Z. Approach the propellers from the stern and look
  // down into holds and cabins. A steeper diagonal suits portrait screens.
  if (section === 'machinery') return new THREE.Vector3(.9, .25, .8);
  if (section === 'cargo' || section === 'interior') return new THREE.Vector3(1, .85, -.35);
  if (section === 'decks') return new THREE.Vector3(1, .72, -.53);
  return aspect < 1 ? new THREE.Vector3(.78, .58, -1) : new THREE.Vector3(1, .39, -.64);
}

const rudderLimit = .32;

// The piston stroke and crank throw can extend past the rest pose in an
// isolated view. Sample a revolution once, including the geared input, so
// the camera and shadow floor remain still while the mechanism moves.
function motionBounds(vessel: VesselModel) {
  const bounds = new Map<THREE.Group, THREE.Box3>();
  for (const { node, motions, sectionKey } of vessel.parts) {
    if (sectionKey === 'machinery' && (motions.includes('shaft') || motions.includes('rudder'))) bounds.set(node, new THREE.Box3());
  }
  const samples = Math.max(24, vesselSpecs[vessel.kind].reduction * 12);
  for (let i = 0; i < samples; i++) {
    const phase = 2 * Math.PI * i / samples;
    vessel.pose(phase, rudderLimit * Math.sin(phase));
    for (const [node, box] of bounds) box.expandByObject(node, true);
  }
  vessel.pose(0, 0);
  return bounds;
}

// Solve the four perspective frustum inequalities over the visible parts.
// A sphere wastes most of the stage for a long hull. Centering the projected
// limits also leaves equal margins at the near bow and the more distant stern.
function framing(boxes: THREE.Box3[], direction: THREE.Vector3, camera: THREE.PerspectiveCamera) {
  const back = direction.normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, back).normalize();
  const up = new THREE.Vector3().crossVectors(back, right);
  const ky = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * .89;
  const kx = ky * camera.aspect;
  const point = new THREE.Vector3();
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const { min, max } of boxes) {
    for (let i = 0; i < 8; i++) {
      point.set(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, i & 4 ? min.z : max.z);
      const x = point.dot(right), y = point.dot(up), z = point.dot(back);
      x0 = Math.min(x0, x - kx * z);
      x1 = Math.max(x1, x + kx * z);
      y0 = Math.min(y0, y - ky * z);
      y1 = Math.max(y1, y + ky * z);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
  }
  const center = right.multiplyScalar((x1 + x0) / 2).addScaledVector(up, (y1 + y0) / 2);
  const depth = Math.max((x1 - x0) / (2 * kx), (y1 - y0) / (2 * ky), z1 + .08);
  return {
    position: center.clone().addScaledVector(back, depth),
    target: center.addScaledVector(back, (z1 + z0) / 2),
  };
}

export function vesselInspection(canvas: HTMLCanvasElement, inspect: (id: string) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(room);
  room.dispose();
  generator.dispose();
  scene.environment = environment.texture;
  const sky = new THREE.HemisphereLight(0xfffbf3, 0x9eb3cb, .68);
  const sun = new THREE.DirectionalLight(0xfff2df, 2);
  const rim = new THREE.DirectionalLight(0xc6e5ff, 1);
  rim.position.set(-3, 1.8, 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -.00018;
  sun.shadow.radius = 3;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShadowMaterial({ depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor, sun, sun.target, rim, sky);

  const camera = new THREE.PerspectiveCamera(28);
  camera.position.set(1, .4, -.6);
  const controls = new OrbitControls(camera, canvas);
  controls.zoomToCursor = true;
  controls.rotateSpeed = .72;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let vessel: VesselModel | undefined;
  let moving: ReturnType<typeof motionBounds>;
  let view: VesselView | undefined;
  let destination: ReturnType<typeof framing> | undefined;
  let assembly: (ReturnType<typeof framing> & { aspect: number; open: boolean }) | undefined;
  let frame = 0, last = 0, shaft = 0, spread = 0, open = 0, night = 0, floorY = 0;
  let disposed = false;

  function request() {
    if (!disposed && view && !frame) frame = requestAnimationFrame(draw);
  }

  function pose(amount: number, opening: number) {
    if (!vessel) return;
    vessel.explode(amount);
    vessel.pose(shaft, Math.sin(shaft * .33) * rudderLimit, opening);
    // In the studio the helm demonstrates a gentle turn, with speed in m/s
    // and heading in radians. Pausing freezes the repeaters with the rudder.
    const seconds = shaft / 2;
    const speed = vesselSpecs[vessel.kind].ahead * Math.min(seconds, 1) * (.8 + .15 * Math.sin(seconds * .45));
    vessel.navigate(.15 * (1 - Math.cos(shaft * .33)), speed, seconds);
    renderer.shadowMap.needsUpdate = true;
  }

  function fit(resetAngle: boolean, immediate = false, closeUp = false) {
    if (!vessel || !view || !canvas.clientWidth || !canvas.clientHeight) return;
    const chosen = vessel.parts.find(p => p.id === view!.selected);
    pose(chosen ? 0 : view.spread, Number(view.open));
    const bounds = new THREE.Box3();
    const boxes: THREE.Box3[] = [];
    vessel.root.updateMatrixWorld(true);
    const collect = (node: THREE.Object3D) => {
      if (!(node instanceof THREE.Mesh)) return;
      const source = node instanceof THREE.InstancedMesh ? node : node.geometry;
      if (!source.boundingBox) source.computeBoundingBox();
      const box: THREE.Box3 = source.boundingBox.clone().applyMatrix4(node.matrixWorld);
      if (!box.isEmpty()) boxes.push(box);
    };
    for (const { node } of vessel.parts) {
      if (!node.visible) continue;
      const sweep = moving.get(node);
      if (sweep) boxes.push(sweep.clone().translate(node.position));
      else node.traverseVisible(collect);
    }
    for (const box of boxes) bounds.union(box);
    if (bounds.isEmpty()) return;
    const direction = resetAngle
      ? chosen?.instruments ? new THREE.Vector3(.18, .52, 1) : angleFor(chosen?.sectionKey ?? view.section, camera.aspect)
      : camera.position.clone().sub(controls.target);
    // Show the outside of a port-side fitting or plate first.
    if (resetAngle && chosen && bounds.min.x < 0 && bounds.max.x <= .01) direction.x *= -1;
    destination = framing(boxes, direction, camera);
    const distance = destination.position.distanceTo(destination.target);
    controls.minDistance = Math.min(.18, distance / 25);
    controls.maxDistance = Math.max(distance * 3, vesselSpecs[vessel.kind].length * 2);
    // Keep the shadow texel density useful when going from a 225 m hull
    // to a single fitting. Cache this map while the camera alone is moving.
    const radius = Math.max(.1, bounds.getSize(new THREE.Vector3()).length() * .56);
    bounds.getCenter(sun.target.position);
    sun.position.set(1.45, 3, -1.15).multiplyScalar(radius).add(sun.target.position);
    Object.assign(sun.shadow.camera, {
      left: -radius, right: radius, top: radius, bottom: -radius, near: .01, far: radius * 6,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = radius * .0006;
    floor.scale.setScalar(radius * 5);
    floor.position.x = sun.target.position.x;
    floor.position.z = sun.target.position.z;
    floorY = bounds.min.y - .003 * radius;
    if (immediate || reduced.matches) {
      floor.position.y = floorY;
      camera.position.copy(destination.position);
      controls.target.copy(destination.target);
      if (closeUp && !reduced.matches) camera.position.lerp(destination.target, -.075);
      else destination = undefined;
      controls.update();
    }
    pose(spread, open);
    request();
  }

  function draw(now: number) {
    frame = 0;
    if (!view || !vessel || disposed) return;
    const dt = last ? THREE.MathUtils.clamp((now - last) / 1000, 0, .05) : 1 / 60;
    last = now;
    const ease = reduced.matches ? 1 : 1 - Math.exp(-13 * dt);
    const move = (a: number, b: number) => Math.abs(b - a) < .0005 ? b : THREE.MathUtils.lerp(a, b, ease);
    const targetSpread = view.selected ? 0 : view.spread;
    if (view.running || spread !== targetSpread || open !== Number(view.open)) {
      if (view.running) shaft += dt * 2;
      spread = move(spread, targetSpread);
      open = move(open, Number(view.open));
      pose(spread, open);
    }
    if (night !== Number(view.night)) {
      night = move(night, Number(view.night));
      vessel.setNight(night);
    }
    scene.environmentIntensity = .79 - .65 * night;
    sky.intensity = .56 - .37 * night;
    sun.intensity = 2.03 - 1.77 * night;
    rim.intensity = .84 - .16 * night;
    floor.material.opacity = .16 - .06 * night;
    floor.position.y = move(floor.position.y, floorY);
    if (destination) {
      camera.position.lerp(destination.position, ease);
      controls.target.lerp(destination.target, ease);
      if (camera.position.distanceToSquared(destination.position) + controls.target.distanceToSquared(destination.target) < .000001) {
        camera.position.copy(destination.position);
        controls.target.copy(destination.target);
        destination = undefined;
      }
      controls.update();
    }
    camera.near = THREE.MathUtils.clamp(controls.getDistance() * .001, .002, .25);
    camera.far = controls.getDistance() + vesselSpecs[vessel.kind].length * 5;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (destination || view.running || spread !== targetSpread || open !== Number(view.open)
      || night !== Number(view.night) || floor.position.y !== floorY) request();
    else last = 0;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(2_800_000 / (width * height)));
    if (canvas.width === Math.floor(width * ratio) && canvas.height === Math.floor(height * ratio)
      && camera.aspect === width / height) return;
    renderer.setDrawingBufferSize(width, height, ratio);
    camera.aspect = width / height;
    fit(false, true);
    // Resizing clears the drawing buffer after RAF. Paint before compositing.
    cancelAnimationFrame(frame);
    draw(performance.now());
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  controls.addEventListener('change', request);
  controls.addEventListener('start', () => { destination = undefined; });
  const events = new AbortController(), signal = events.signal;
  canvas.addEventListener('webglcontextlost', () => {
    view = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
  }, { signal });
  const ray = new THREE.Raycaster();
  let press: PointerEvent | undefined;
  canvas.addEventListener('pointerdown', e => {
    press = e.isPrimary && e.button === 0 ? e : undefined;
  }, { signal });
  canvas.addEventListener('pointercancel', () => { press = undefined; }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (press && Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) > 5) press = undefined;
  }, { signal });
  canvas.addEventListener('pointerup', e => {
    const start = press;
    press = undefined;
    if (!vessel || start?.pointerId !== e.pointerId || Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 5) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - rect.left) * 2 / rect.width - 1, 1 - (e.clientY - rect.top) * 2 / rect.height), camera);
    const meshes: THREE.Mesh[] = [];
    vessel.root.traverseVisible(node => { if (node instanceof THREE.Mesh) meshes.push(node); });
    let hit: THREE.Object3D | null = ray.intersectObjects(meshes, false)[0]?.object;
    while (hit && !hit.userData.partId) hit = hit.parent;
    if (hit) inspect(hit.userData.partId);
  }, { signal });
  canvas.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const angle = Math.PI / 18;
    switch (e.key) {
      case 'ArrowLeft': controls.rotateLeft(angle); break;
      case 'ArrowRight': controls.rotateLeft(-angle); break;
      case 'ArrowUp': controls.rotateUp(angle); break;
      case 'ArrowDown': controls.rotateUp(-angle); break;
      case '+': case '=': controls.dollyIn(.83); break;
      case '-': controls.dollyOut(.83); break;
      case 'Home': fit(true, true); break;
      default: return;
    }
    destination = undefined;
    e.preventDefault();
  }, { signal });

  return {
    load(kind: VesselKind) {
      vessel?.dispose();
      view = destination = assembly = undefined;
      shaft = spread = open = night = last = 0;
      vessel = createVessel(kind);
      moving = motionBounds(vessel);
      scene.add(vessel.root);
      const parts = vessel.parts.map(({ id, label, section, sectionKey, motions, instruments }) =>
        ({ id, label, section, sectionKey, motions, instruments }));
      return { kind, parts };
    },
    update(next: VesselView, reset = false) {
      if (!vessel) return;
      const previous = view;
      view = next;
      const change = !previous || previous.section !== next.section || previous.selected !== next.selected;
      if (reset) shaft = 0;
      if (previous && !previous.selected && next.selected) {
        assembly = {
          position: (destination?.position ?? camera.position).clone(),
          target: (destination?.target ?? controls.target).clone(),
          aspect: camera.aspect, open: previous.open,
        };
      }
      if (change || reset) {
        spread = next.selected ? 0 : next.spread;
        open = Number(next.open);
      }
      if (change || reset || previous.removed !== next.removed) {
        for (const part of vessel.parts) {
          part.node.visible = next.selected ? next.selected === part.id
            : (!next.section || next.section === part.sectionKey) && !next.removed.has(part.id);
        }
      }
      if (change || reset || previous.removed !== next.removed || previous.spread !== next.spread || previous.open !== next.open) {
        fit(change || reset, change || reset, change && !!next.selected);
      }
      // Return to the user's orbit and zoom after an individual inspection.
      // A resize, removal, hatch movement or section switch needs a fresh fit.
      if (!next.selected && assembly) {
        if (!reset && previous?.section === next.section && previous.removed === next.removed
          && assembly.aspect === camera.aspect && assembly.open === next.open) {
          camera.position.copy(assembly.position);
          controls.target.copy(assembly.target);
          controls.update();
        }
        assembly = undefined;
      }
      request();
    },
    recenter() { fit(true, true); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
      controls.dispose();
      vessel?.dispose();
      floor.material.dispose();
      floor.geometry.dispose();
      sun.shadow.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
