import * as THREE from 'three';
import { readConnectedGamepadInput } from '../space-input-controller';
import { SpaceSoundMixer } from '../space-sound-mixer';
import { travelKeys } from '../space-travel-settings';
import { spaceHidden, watchSpaceWindow } from '../space-window';
import { releaseVehicleBuffers, roadFactory, type RoadCar } from './assembly';
import { backingView, chaseHeading, mirrorGlance } from './driving-view';
import { specs, type FleetModel } from './kit';
import { TestRun } from './run';
import { coneStrike, slalomField } from './slalom-field';
import { stroke } from './t-controls-seat';
import { buildTrack, setTrackWet } from './track';
import { trackSky } from './track-sky';
import { TrialInput, type TrialCommand } from './trial-input';

const { clamp, damp, smoothstep } = THREE.MathUtils;

function cameraRig(car: RoadCar, run: TestRun) {
  car.root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || node.material.transparent) return;
    node.receiveShadow = true;
    if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    node.castShadow = node.geometry.boundingSphere.radius > .12;
  });
  const { body } = car.mounts!;
  const tractor = car.model === 'tractor', eye = specs[car.model].eye;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const camera = new THREE.PerspectiveCamera(46, 1, .08, 5000);
  const turn = new THREE.Euler(0, 0, 0, 'YXZ'), gaze = new THREE.Quaternion();
  let yaw = 0, pitch = 0, follow = 0, arm = 0, linger = 0;

  let backing = false, settling = false;
  function centre() {
    if (!run.pose.time) backing = false;
    follow = chaseHeading(run.yaw, run.pose.speed, run.pose.steer, reduced.matches);
    yaw = run.pose.exterior && !run.elapsed && !backing && !reduced.matches ? -.39 : 0;
    pitch = arm = linger = 0;
  }
  function look(dx: number, dy: number) {
    const orbit = run.pose.exterior;
    yaw += dx;
    yaw = orbit ? Math.atan2(Math.sin(yaw), Math.cos(yaw)) : clamp(yaw, -1.98, 1.98);
    pitch = clamp(pitch + dy, orbit ? -.38 : -.73, orbit ? .36 : .72);
    linger = 1.25;
  }
  function place(dt: number, dragging: boolean, wet: boolean) {
    const { drive, pose, x, z } = run;
    const quiet = reduced.matches;
    const speed = quiet ? 0 : smoothstep(Math.abs(pose.speed), 0, tractor ? 15 : 125);
    car.root.position.set(x, 0, z);
    car.root.rotation.y = run.yaw;
    const bodyPitch = drive.bodyPitch, bodyRoll = drive.bodyRoll;
    pose.surfaceWater = quiet ? 0 : Number(wet);
    car.pose(pose);
    const next = backingView(backing, pose.speed);
    if (next !== backing) {
      // A direction cut must not sweep the camera through the vehicle.
      // Re-probe the new side before rendering, even at a corner.
      if (!dragging && !linger) yaw = 0;
      arm = 0;
      backing = next;
    }
    settling = false;
    linger = Math.max(0, linger - dt);
    if (!dragging && !linger && Math.abs(pose.speed) > .3) {
      yaw = damp(yaw, 0, 4, dt);
      pitch = damp(pitch, 0, 4, dt);
    }
    const narrow = clamp(1 - camera.aspect, 0, .65);
    if (!pose.exterior) {
      camera.position.fromArray(eye);
      if (tractor && !quiet) camera.position.y += stroke(pose);
      body.localToWorld(camera.position);
      camera.rotation.set(quiet ? 0 : bodyPitch * .6, run.yaw, quiet ? 0 : bodyRoll * .5, 'YXZ');
      const down = backing ? .04 : tractor ? .314 : .246;
      const glance = backing ? mirrorGlance(tractor, camera.aspect, yaw) : 0;
      camera.quaternion.multiply(gaze.setFromEuler(turn.set(pitch - down, yaw - glance, 0)));
      camera.near = .035;
      camera.fov = 71 + 13 * narrow + 4 * speed;
    } else {
      const heading = chaseHeading(run.yaw, pose.speed, pose.steer, quiet);
      follow = quiet ? heading : damp(follow, heading, 10, dt);
      if (Math.abs(heading - follow) < .0001) follow = heading;
      const angle = follow + yaw + (backing ? Math.PI : 0), s = Math.sin(angle), c = Math.cos(angle);
      const distance = (tractor ? 8.62 : 7.25) + 1.6 * narrow + speed * .6;
      // Keep the whole boom inside the safety walls, below both gantries.
      // At a wall pull up and widen the lens instead of entering the body.
      const limitX = s ? ((s > 0 ? 15.8 : -15.8) - x) / s : Infinity;
      const limitZ = c ? ((c > 0 ? 99.8 : -12099.8) - z) / c : Infinity;
      const room = Math.min(distance, limitX, limitZ);
      arm = !arm || quiet ? room : Math.min(room, damp(arm, room, 7, dt));
      if (room - arm < .001) arm = room;
      settling = follow !== heading || arm !== room;
      const close = 1 - smoothstep(arm, 2.6, tractor ? 7 : 5.6);
      const focus = tractor ? 1.48 : .68;
      // Look over the 6R roof to see both cones in the next 30 m gate.
      const elevation = run.course && tractor ? .355 : .284;
      const height = clamp(focus + arm * Math.tan(elevation - pitch), .86, 5.04);
      const lift = THREE.MathUtils.lerp(height, 5.04, close);
      camera.position.set(x + s * arm, lift, z + c * arm);
      camera.rotation.set((1 - close) * .063 - Math.atan2(lift - focus, arm), angle, 0, 'YXZ');
      camera.near = .12;
      camera.fov = (tractor ? 50 : 47) + 30 * narrow + 6 * speed + 31 * close;
    }
    camera.updateProjectionMatrix();
  }
  centre();
  return { camera, centre, look, place, get backing() { return backing; }, get settling() { return settling; } };
}

// One rear-facing track pass supplies all three optics. The side lenses
// crop opposite parts of the same wide projection and reverse it in X.
function rearView(renderer: THREE.WebGLRenderer, scene: THREE.Scene, car: RoadCar) {
  const target = new THREE.WebGLRenderTarget(384, 192, { type: THREE.HalfFloatType });
  const camera = new THREE.PerspectiveCamera(55, 2, .12, 5000);
  const glass = new THREE.MeshBasicMaterial({ map: target.texture, fog: false });
  const lenses = new Map<THREE.Mesh, THREE.Material>();
  car.root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || !node.userData.fleetMirror) return;
    const side = node.userData.fleetMirror === 'centre' ? 0 : node.userData.fleetMirror === 'left' ? -1 : 1;
    const g = node.geometry, { position, uv } = g.attributes;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const w = max.x - min.x, h = max.y - min.y;
    const scale = Math.min((side ? .39 : .56) / w, .46 / h);
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, .5 - side * .17 - scale * (position.getX(i) - min.x - w / 2),
        .5 + 2 * scale * (position.getY(i) - min.y - h / 2));
    }
    lenses.set(node, node.material);
  });
  let stamp = -Infinity, reversed = false;
  return {
    draw(run: TestRun, refresh: boolean, backing: boolean) {
      const { exterior, time } = run.pose;
      for (const [lens, material] of lenses) lens.material = exterior ? material : glass;
      if (exterior || (!refresh && reversed === backing && time >= stamp && time - stamp < 1 / 30)) return;
      reversed = backing;
      stamp = time;
      camera.position.copy(car.root.position);
      camera.position.y = specs[car.model].eye[1];
      // Pitch down far enough for the cropped centre pane to show the
      // pavement immediately behind the bumper or the raised hitch.
      const down = backing ? (car.model === 'tractor' ? .53 : .29) : .124;
      camera.rotation.set(-down, run.yaw + Math.PI, 0, 'YXZ');
      const auto = renderer.shadowMap.autoUpdate;
      car.root.visible = false;
      renderer.shadowMap.autoUpdate = false;
      try {
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
        renderer.shadowMap.autoUpdate = auto;
        car.root.visible = true;
      }
    },
    resetBuffers() {
      stamp = -Infinity;
      glass.dispose();
      target.dispose();
      for (const material of lenses.values()) material.dispose();
    },
    dispose() {
      for (const [lens, material] of lenses) lens.material = material;
      target.dispose();
      glass.dispose();
    },
  };
}

export async function trial(canvas: HTMLCanvasElement, model: FleetModel, report: (run: TestRun) => void,
    signal: AbortSignal, rearWeight = false, handling = false) {
  signal.throwIfAborted();
  const factory = await roadFactory(model, true, rearWeight);
  signal.throwIfAborted();
  const run = new TestRun(model, rearWeight, handling);
  let liftTarget = 1;
  run.pose.lift = liftTarget;
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const events = new AbortController(), options = { signal: events.signal };
  const previousTouch = canvas.style.touchAction;
  const input = new TrialInput(), { physical, virtual } = input;
  let command: ((action: TrialCommand) => void) | undefined;
  let drag: { id: number; x: number; y: number } | undefined;
  let paused = false, volume = 0, wet = false, lost = false;
  // The Mac shell explicitly reports activity even when WKWebView has no
  // initial focus. A browser can lose focus while the vehicle loads.
  const embedded = process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1';
  let audioFocused = document.hasFocus();
  let suspended = !embedded && !audioFocused;
  let raf = 0, pausePoll = 0, previous = 0, presented = 0, reported = -Infinity, dirty = true;
  let mixer: SpaceSoundMixer | undefined;
  const disposeResources: (() => void)[] = [];
  function clearInput() {
    input.clear(readConnectedGamepadInput());
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    drag = undefined;
  }
  function dispose() {
    if (events.signal.aborted) return;
    events.abort();
    cancelAnimationFrame(raf);
    window.clearTimeout(pausePoll);
    command = undefined;
    clearInput();
    canvas.style.touchAction = previousTouch;
    mixer?.dispose();
    for (const release of disposeResources.reverse()) release();
    scene.clear();
    renderer.dispose();
    if (!canvas.isConnected) renderer.forceContextLoss();
  }
  try {
    const car = factory();
    disposeResources.push(() => car.dispose());
    const rig = cameraRig(car, run);
    // Keep the broken guides clear of every gate and the stopping bay.
    const guideX = run.course && Math.max(...run.course.cones.map(cone => Math.abs(cone.x))) + 1.25;
    const track = buildTrack(guideX);
    disposeResources.push(() => { releaseVehicleBuffers(track); track.clear(); });
    scene.add(track, car.root);
    const drawCones = run.course && slalomField(track, run.course);
    let movingCones = false;
    let sky = trackSky(renderer, scene);
    disposeResources.push(() => sky.dispose());
    const rear = rearView(renderer, scene, car);
    disposeResources.push(() => rear.dispose());
    function daylight() {
      const sun = scene.children.find(node => node instanceof THREE.DirectionalLight)!;
      const { shadow } = sun;
      sun.castShadow = true;
      shadow.mapSize.set(1024, 1024);
      Object.assign(shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 48, far: 118 });
      shadow.camera.updateProjectionMatrix();
      shadow.bias = -.00017;
      shadow.normalBias = .018;
      const offset = sun.position.clone();
      return () => {
        sun.target.position.copy(car.root.position);
        sun.position.copy(offset).add(sun.target.position);
      };
    }
    let light = daylight();
    const available = () => !suspended && !lost && !events.signal.aborted && !spaceHidden();
    const active = () => !paused && available();
    const outside = { gain: 1, pan: 0 };
    function mix() {
      if (!mixer || !audioFocused || !volume || !active() || mixer.ctx.state !== 'running') return;
      const { speed, brake, exterior } = run.pose;
      outside.gain = 1 / Math.hypot(1, rig.camera.position.distanceTo(car.root.position) / 11);
      mixer.fleet(run.drive, Math.abs(speed), brake, Number(wet), exterior ? outside : undefined);
    }
    function audio() {
      const level = audioFocused && active() ? volume : 0;
      if (level && !mixer && typeof AudioContext !== 'undefined') {
        try { mixer = new SpaceSoundMixer(mix); } catch { return; }
      }
      mixer?.level(level);
      mix();
    }
    function unlockAudio() {
      if (audioFocused && mixer) mixer.resume();
      else {
        // Retry construction on the gesture itself if async setup failed.
        audioFocused = true;
        audio();
      }
    }
    function draw(dt: number) {
      if (lost || events.signal.aborted || spaceHidden()) return;
      rig.place(dt, !!drag, wet);
      light();
      if (drawCones) movingCones = drawCones(run.pose.time);
      rear.draw(run, !dt, rig.backing);
      renderer.render(scene, rig.camera);
      mix();
      dirty = false;
    }
    function advance(now: number) {
      const dt = clamp((now - previous) / 1000, 0, .12);
      previous = now;
      const { dx, dy, throttle, steering, brake } = input.read();
      if (dx || dy) {
        const gain = 1.66 * dt / Math.max(1, Math.hypot(dx, dy));
        rig.look(dx * gain, dy * gain);
      }
      const { course } = run;
      const previousHit = course?.lastHit;
      run.step(dt, { throttle, steering, brake, wet: Number(wet) });
      const hit = course?.lastHit;
      if (hit && hit !== previousHit && audioFocused && volume && mixer?.ctx.state === 'running') {
        // Reversing and orbiting move the listener around the car.
        const local = rig.camera.worldToLocal(new THREE.Vector3(hit.x, .18, hit.z));
        const pan = .83 * local.x / Math.max(2, local.length());
        const energy = clamp(Math.abs(run.pose.speed) / 21, 0, 1);
        mixer.play(coneStrike, .42 + .36 * energy, .85 + energy * .22, pan, run.pose.exterior ? 5600 : 1350);
      }
      run.pose.lift += clamp(liftTarget - run.pose.lift, -.84 * dt, .84 * dt);
    }
    // Integrate to the event before replacing a command. A short touch
    // between two frames must still actuate the pedal for its actual duration.
    function hold(keys: Set<string>, code: string, down: boolean) {
      if (!active() || keys.has(code) === down) return;
      advance(performance.now());
      if (down) { keys.add(code); unlockAudio(); }
      else keys.delete(code);
      dirty = true;
    }
    function schedule() {
      if (!available()) return;
      // Keep Menu responsive without drawing frames or advancing the clock.
      if (!paused) raf = requestAnimationFrame(frame);
      else if (typeof navigator.getGamepads === 'function') pausePoll = window.setTimeout(frame, 50);
    }
    function frame() {
      if (!available()) return;
      schedule();
      const wasChanging = input.changing;
      const action = input.sample(readConnectedGamepadInput(), paused);
      if (action) command?.(action);
      if (paused || action === 'pause' || action === 'reset') return;
      const now = performance.now(), { drive, pose } = run;
      const changing = dirty || movingCones || rig.settling || wasChanging || input.changing || drag || pose.speed || car.pedalsMoving || pose.lift !== liftTarget ||
        Math.abs(pose.steer) + Math.abs(drive.pitch) + Math.abs(drive.roll) > .00001;
      // A parked electric car needs no redraws. The diesel engine keeps
      // turning at idle and a stopped run may still need the timing clock.
      if (!changing && !run.elapsed && model === 'u9x') { previous = now; return; }
      if (!changing && now - previous < 42) return;
      advance(now);
      if (changing || model === 'tractor') {
        draw(clamp((now - presented) / 1000, 0, .12));
        presented = now;
      }
      if (changing || now - reported >= 50) {
        reported = now;
        report(run);
      }
    }
    function resume() {
      cancelAnimationFrame(raf);
      window.clearTimeout(pausePoll);
      clearInput();
      dirty = true;
      audio();
      previous = presented = performance.now();
      schedule();
    }
    const size = new THREE.Vector2();
    function resize() {
      if (events.signal.aborted) return;
      const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
      const ratio = Math.min(1.8, window.devicePixelRatio, Math.sqrt(2_400_000 / (width * height)));
      if (size.x === width && size.y === height && renderer.getPixelRatio() === ratio) return;
      size.set(width, height);
      rig.camera.aspect = width / height;
      renderer.setDrawingBufferSize(width, height, ratio);
      draw(0);
    }
    const observer = new ResizeObserver(resize);
    disposeResources.push(() => observer.disconnect());
    observer.observe(canvas);
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => {
      if (!active() || drag || e.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      unlockAudio();
    }, options);
    canvas.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        drag = undefined;
        return;
      }
      const scale = 2.5 / Math.max(300, Math.min(canvas.clientWidth, canvas.clientHeight));
      rig.look((e.clientX - drag.x) * scale, (e.clientY - drag.y) * scale);
      dirty = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
    }, options);
    const release = (e: PointerEvent) => { if (drag?.id === e.pointerId) drag = undefined; };
    canvas.addEventListener('pointerup', release, options);
    canvas.addEventListener('pointercancel', release, options);
    canvas.addEventListener('lostpointercapture', release, options);
    // A system shortcut can consume the keyup, even without a window blur.
    function releaseKeyboard() {
      if (!physical.size) return;
      if (active()) advance(performance.now());
      physical.clear();
      dirty = true;
    }
    canvas.addEventListener('blur', releaseKeyboard, options);
    window.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey) releaseKeyboard();
      if (!active() || e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey ||
        (!travelKeys.has(e.code) && e.code !== 'Space')) return;
      const target = e.target;
      if (!(target instanceof HTMLElement) || target.isContentEditable ||
        (target !== document.body && target !== canvas.closest('dialog') && !canvas.parentElement?.contains(target)) ||
        target.closest('input,textarea,select,[role=slider]') || (e.code === 'Space' && target.closest('button'))) return;
      e.preventDefault();
      if (e.repeat) return;
      if (target !== canvas) canvas.focus({ preventScroll: true });
      hold(physical, e.code, true);
    }, options);
    window.addEventListener('keyup', e => {
      if (e.key === 'Meta' || e.key === 'Control') releaseKeyboard();
      else hold(physical, e.code, false);
    }, options);
    window.addEventListener('blur', () => { suspended = true; audioFocused = false; resume(); }, options);
    window.addEventListener('focus', () => { suspended = false; audioFocused = true; resume(); }, options);
    watchSpaceWindow(() => {
      // The host can restore a visible window without a DOM focus event.
      if (!spaceHidden() && (embedded || document.hasFocus())) {
        suspended = false;
        audioFocused = true;
      }
      resume();
      // A hidden resize or context restore cleared the drawing buffer.
      // A paused or unfocused session has no rendering loop to refill it.
      if (paused || suspended) draw(0);
    }, events.signal);
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      lost = true;
      resume();
      sky.dispose();
      rear.resetBuffers();
      releaseVehicleBuffers(scene);
    }, options);
    canvas.addEventListener('webglcontextrestored', () => {
      sky = trackSky(renderer, scene);
      light = daylight();
      lost = false;
      size.set(0, 0); // A paused trial still needs its first restored frame at the same size.
      resize();
      resume();
    }, options);
    signal.addEventListener('abort', dispose, { ...options, once: true });
    resize();
    resume();
    report(run);
    return {
      onCommand(listener?: (action: TrialCommand) => void) {
        command = listener;
      },
      reset() {
        if (events.signal.aborted) return;
        clearInput();
        run.reset();
        if (active()) canvas.focus({ preventScroll: true });
        liftTarget = run.pose.lift = 1;
        rig.centre();
        draw(0);
        previous = presented = performance.now();
        report(run);
      },
      view(chase: boolean) {
        if (events.signal.aborted) return;
        run.pose.exterior = chase;
        rig.centre();
        draw(0);
      },
      switchLimiter() {
        if (!run.course || events.signal.aborted) return;
        if (active()) advance(performance.now());
        run.course.limiter = !run.course.limiter;
        report(run);
      },
      wet(on: boolean) {
        if (events.signal.aborted || wet === on) return;
        if (active()) advance(performance.now());
        wet = run.pose.lights = on;
        setTrackWet(track, wet);
        if (run.course) {
          run.course.wet = wet;
          report(run);
        }
        draw(0);
      },
      lift(on: boolean) {
        if (!events.signal.aborted && model === 'tractor') liftTarget = Number(on);
      },
      pause(on: boolean) {
        if (events.signal.aborted || paused === on) return;
        paused = on;
        resume();
        if (active()) canvas.focus({ preventScroll: true });
        report(run);
      },
      sound(on: boolean, level = 65) {
        if (events.signal.aborted) return;
        volume = on && Number.isFinite(level) ? clamp(level / 100, 0, 1) ** 1.4 : 0;
        audio();
      },
      holds(code: string) { return virtual.has(code); },
      key(code: string, down: boolean) {
        hold(virtual, code, down);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
