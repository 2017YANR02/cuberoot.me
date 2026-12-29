import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStudio } from '../../sim/experience/studio';
import { fitViewport } from '../../sim/experience/framing';
import { buildCabinet, ledge, pitch, rise } from './cabinet';
import { specimen } from './exhibit';
import type { EditActions, Placement } from './arrangement';
import type { Entry } from './collection';

const { degToRad, smoothstep, lerp, clamp } = T.MathUtils;
// The six stable bases of a cubic puzzle. Yaw is independent of the base.
const faces = [[0, 0], [1, 0], [2, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) =>
  new T.Quaternion().setFromEuler(new T.Euler(x * Math.PI / 2, 0, z * Math.PI / 2)));
const vertical = new T.Vector3(0, 1, 0);

function pose(item: Entry, model: ReturnType<typeof specimen>) {
  const kind = item.product.event;
  const scale = kind === 'minx' || kind === 'fto' || kind === 'pyram' || kind === 'clock' ? 1.72 : 1.31;
  const root = model.root;
  root.scale.setScalar(scale);
  const radius = kind === 'clock' ? .6 : kind === 'pyram' ? .71 : kind === 'minx' || kind === 'fto' ? .63 : .87;
  return { item, model, root, radius, rest: root.quaternion.clone(), home: new T.Vector3() };
}

type Piece = ReturnType<typeof pose>;

export function mountGallery(host: HTMLElement, open: (item: Entry) => void, highlight: (item?: Entry) => void, onLoss: () => void) {
  const canvas = document.createElement('canvas');
  const studio = createStudio(canvas, false);
  const { camera, scene, renderer } = studio;
  const occluder = new T.MeshBasicMaterial({ colorWrite: false });
  const controls = new OrbitControls(camera, canvas);
  controls.rotateSpeed = .65;
  controls.zoomToCursor = true;
  controls.maxTargetRadius = 5;
  camera.fov = 20;
  camera.far = 150;
  const pieces = new Map<string, Piece>();
  let items: Entry[] = [];
  let editing: EditActions | undefined;
  let selected: Entry | undefined;
  let lifted: Entry | undefined;
  let drag: Piece | undefined;
  let flight: ((now: number) => boolean) | undefined;
  const previousView = { position: new T.Vector3(), target: new T.Vector3() };
  let casework: ReturnType<typeof buildCabinet> | undefined;
  let preparation = 0, frame = 0, columns = 0, lit = true;
  let inspection: ReturnType<typeof take> | undefined;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function draw() {
    frame = 0;
    if (flight) {
      if (flight(performance.now())) invalidate();
      else flight = undefined;
    }
    if (inspection) inspection.draw();
    else if (items.length) renderer.render(scene, camera);
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  controls.addEventListener('change', invalidate);
  function light(on: boolean) {
    lit = on;
    casework?.lighting(lit);
    // The simulator's custom mould shaders have their own exposure. Apply
    // the room's ambient brightness to the whole cabinet, including those.
    host.style.filter = lit ? '' : 'brightness(.56) saturate(.82)';
    invalidate();
  }
  function fit() {
    if (!casework || inspection) return;
    controls.target.set(0, -.09, 0);
    const span = Math.max((casework.width + 1.43) / camera.aspect, casework.height + 1.96);
    const distance = span / (2 * Math.tan(degToRad(camera.fov / 2))) + 1;
    controls.minDistance = distance * .36;
    controls.maxDistance = distance * 1.6;
    if (editing) camera.position.set(0, .12, 1).setLength(distance);
    else camera.position.set(.224, .183, 1).setLength(distance);
    controls.update();
    invalidate();
  }
  function columnCount() {
    if (host.clientWidth < 600 && items.length === 4) return 2;
    return Math.min(items.length, host.clientWidth < 600 ? 3 : 4);
  }
  function restPosition(piece: Piece) {
    piece.root.position.copy(piece.home);
    if (piece.item === lifted) {
      piece.root.position.z = 2.24;
      piece.root.position.y += .14;
    }
  }
  function settle() {
    flight = undefined;
    drag = undefined;
    pointer = undefined;
    casework?.target(-1);
    items.forEach(item => restPosition(pieces.get(item.serial)!));
  }
  function arrange() {
    settle();
    casework?.dispose();
    columns = columnCount();
    casework = buildCabinet(items, columns);
    scene.add(casework.root);
    pieces.forEach(piece => { piece.root.visible = false; });
    place();
    light(lit);
  }
  function place() {
    casework!.select(selected ? items.indexOf(selected) : -1);
    items.forEach((item, i) => {
      casework!.label(item, i);
      const piece = pieces.get(item.serial)!;
      const { x, y } = casework!.bays[i];
      piece.home.set(x, y + ledge + piece.root.scale.x * piece.model.baseOffset, .06);
      restPosition(piece);
      piece.root.visible = true;
    });
  }

  // Two separate paths in front of the cabinet keep exchanging puzzles apart.
  // Preserve the dragged model's last world position when the pointer releases.
  function exchange(starts: Map<Entry, T.Vector3>, nearest: Entry) {
    if (reduce.matches) return;
    const start = performance.now();
    flight = now => {
      const t = clamp((now - start) / 520, 0, 1);
      for (const [item, from] of starts) {
        const piece = pieces.get(item.serial)!;
        const front = item === nearest ? 4.55 : 2.3;
        const pos = piece.root.position.lerpVectors(from, piece.home, smoothstep(t, .22, .78));
        pos.z = lerp(lerp(from.z, front, smoothstep(t, 0, .22)), piece.home.z, smoothstep(t, .76, 1));
        pos.y += .11 * Math.sin(Math.PI * t);
      }
      return t < 1;
    };
  }

  function layout(positions: Placement[], active?: Entry, actions?: EditActions, swapping = false) {
    if (!casework || inspection) return;
    const changingMode = !!editing !== !!actions;
    if (changingMode) {
      settle();
      if (actions) {
        previousView.position.copy(camera.position);
        previousView.target.copy(controls.target);
      }
      controls.enabled = !actions;
    }
    editing = actions;
    selected = active;
    const previous = lifted;
    lifted = swapping ? active : undefined;
    const next = positions.filter(p => items.includes(p.item));
    const changed = next.filter((p, i) => p.item !== items[i]);
    const starts = new Map(changed.map(p => [p.item, pieces.get(p.item.serial)!.root.position.clone()]));
    if (changed.length || changingMode || previous !== lifted) {
      casework.target(-1);
      flight = undefined;
      items = next.map(p => p.item);
      place();
      if (!changingMode && active && changed.length === 2) exchange(starts, active);
    }
    for (const { item, angle, top } of next) {
      const piece = pieces.get(item.serial)!;
      piece.rest.setFromAxisAngle(vertical, degToRad(angle)).multiply(faces[top]);
      piece.root.quaternion.copy(piece.rest);
    }
    casework.select(active ? items.indexOf(active) : -1);
    if (changingMode && actions) fit();
    if (changingMode && !actions) {
      camera.position.copy(previousView.position);
      controls.target.copy(previousView.target);
      controls.update();
    }
    invalidate();
  }
  function resize() {
    if (!host.clientWidth || !host.clientHeight || !items.length) return;
    if (inspection) { inspection.resize(); return; }
    fitViewport(renderer, camera, host.clientWidth, host.clientHeight);
    if (columns !== columnCount()) arrange();
    fit();
  }

  // Pick the opening rather than raycasting several million mould triangles.
  // A ray must pass through both the front aperture and the occupied bay.
  const ray = new T.Raycaster();
  const front = new T.Vector3(), middle = new T.Vector3();
  function pick(e: PointerEvent) {
    if (!casework || inspection || camera.position.z <= 1.17) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera);
    if (ray.ray.direction.z >= 0) return;
    ray.ray.at((1.15 - camera.position.z) / ray.ray.direction.z, front);
    ray.ray.at(-camera.position.z / ray.ray.direction.z, middle);
    const index = casework.bays.findIndex(bay =>
      Math.abs(bay.x - front.x) < pitch / 2 - .06 && (
        Math.abs(bay.y - front.y) < .17 ||
        (front.y > bay.y + .17 && front.y < bay.y + rise - .17 &&
          Math.abs(middle.x - bay.x) < pitch / 2 && Math.abs(middle.y - bay.y - rise / 2) < rise / 2)));
    return items[index];
  }
  let pointer: { x: number; y: number; id: number; item?: Entry } | undefined;
  function down(e: PointerEvent) {
    if (editing && pointer) { cancelDrag(); return; }
    pointer = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId, item: pick(e) } : undefined;
    if (editing && pointer?.item) canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (pointer && pointer.id !== e.pointerId) return;
    if (pointer && !drag && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6) {
      if (editing && pointer.item) {
        const pressed = pointer;
        const source = pointer.item;
        settle();
        pointer = pressed;
        drag = pieces.get(source.serial);
      } else pointer = undefined;
    }
    const item = pick(e);
    if (drag && casework) {
      // pick() has already projected this pointer into the scene.
      const pos = drag.root.position;
      ray.ray.at((4.55 - camera.position.z) / ray.ray.direction.z, pos);
      pos.y += .12;
      casework.select(items.indexOf(drag.item));
      casework.target(item && item !== drag.item ? items.indexOf(item) : -1);
      invalidate();
    }
    if (!editing) highlight(e.buttons ? undefined : item);
    else if (lifted && !drag) {
      casework?.target(item && item !== lifted ? items.indexOf(item) : -1);
      invalidate();
    }
    canvas.style.cursor = e.buttons ? 'grabbing' : item ? (editing ? 'grab' : 'pointer') : editing ? 'default' : 'grab';
  }
  function cancelDrag() {
    settle();
    casework?.select(selected ? items.indexOf(selected) : -1);
    invalidate();
  }
  function up(e: PointerEvent) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const item = pick(e);
    const origin = pointer.item;
    pointer = undefined;
    if (drag && editing) {
      const source = drag.item;
      drag = undefined;
      casework?.target(-1);
      if (item && item !== source) editing.swap(source, item);
      else cancelDrag();
    } else if (item && item === origin) {
      if (editing) editing.pick(item);
      else open(item);
    }
  }

  // Pin a single frame of the empty shelf behind the native dialog. The same
  // WebGL canvas, camera projection and physical puzzle travel to the reader.
  function take(piece: Piece, layer: HTMLElement, target: HTMLElement) {
    const { root, rest, home, radius } = piece;
    const shelf = casework!;
    const frozen = document.createElement('canvas');
    frozen.width = canvas.width;
    frozen.height = canvas.height;
    controls.enabled = false;
    root.visible = false;
    renderer.render(scene, camera);
    frozen.getContext('2d')!.drawImage(canvas, 0, 0);
    host.appendChild(frozen);
    shelf.root.visible = false;
    pieces.forEach(other => { other.root.visible = other === piece; });
    layer.appendChild(canvas);
    const view = camera.clone();
    const kind = piece.item.product.event;
    const defaults = new T.Quaternion().setFromEuler(new T.Euler(kind === 'clock' ? .08 : .38, 0, 0)).multiply(rest);
    const orientation = defaults.clone();
    let progress = 0, last = performance.now();
    let finish: (() => void) | undefined;
    let stop = 0;
    let closed = false;
    const destination = new T.Vector3();
    const viewport = new T.Vector2();
    function size() {
      const rect = host.getBoundingClientRect();
      const area = layer.getBoundingClientRect();
      const focus = target.getBoundingClientRect();
      if (!rect.width || !rect.height || !area.width || !area.height || !focus.width || !focus.height) return;
      if (viewport.x !== area.width || viewport.y !== area.height) {
        viewport.set(area.width, area.height);
        fitViewport(renderer, view, area.width, area.height);
      }
      view.setViewOffset(rect.width, rect.height, area.left - rect.left, area.top - rect.top, area.width, area.height);
      const focal = rect.height / (2 * Math.tan(degToRad(view.fov / 2)));
      const depth = focal * radius * 2 * root.scale.x / Math.min(focus.width, focus.height);
      destination.set(
        (focus.left + focus.width / 2 - rect.left - rect.width / 2) * depth / focal,
        (rect.top + rect.height / 2 - focus.top - focus.height / 2) * depth / focal, -depth,
      );
      invalidate();
    }
    let prevX = 0, prevY = 0;
    function turn(e: PointerEvent) {
      if (!target.hasPointerCapture(e.pointerId) || finish) return;
      const speed = Math.PI / target.clientWidth;
      const delta = new T.Quaternion().setFromEuler(new T.Euler((e.clientY - prevY) * speed, (e.clientX - prevX) * speed, 0));
      prevX = e.clientX; prevY = e.clientY;
      orientation.premultiply(delta).normalize();
      invalidate();
    }
    function start(e: PointerEvent) {
      if (e.button !== 0 || !e.isPrimary) return;
      prevX = e.clientX; prevY = e.clientY;
      target.setPointerCapture(e.pointerId);
    }
    layer.addEventListener('scroll', size);
    target.addEventListener('pointerdown', start);
    target.addEventListener('pointermove', turn);
    const observer = new ResizeObserver(size);
    observer.observe(target);
    observer.observe(layer);
    size();

    function restore() {
      if (closed) return;
      closed = true;
      observer.disconnect();
      layer.removeEventListener('scroll', size);
      target.removeEventListener('pointerdown', start);
      target.removeEventListener('pointermove', turn);
      host.appendChild(canvas);
      frozen.remove();
      controls.enabled = true;
      shelf.root.visible = true;
      items.forEach(item => { pieces.get(item.serial)!.root.visible = true; });
      root.position.copy(home);
      root.quaternion.copy(rest);
      canvas.style.filter = '';
      inspection = undefined;
      fitViewport(renderer, camera, host.clientWidth, host.clientHeight);
      if (columns !== columnCount()) { arrange(); fit(); }
      renderer.render(scene, camera);
    }
    return {
      resize: size,
      reset() { orientation.copy(defaults); invalidate(); },
      leave(done: () => void, moving: boolean) {
        finish = done;
        stop = moving ? .36 : 0;
        last = performance.now();
        invalidate();
      },
      restore,
      draw() {
        const now = performance.now();
        const step = reduce.matches ? 1 : Math.min(80, now - last) / (finish ? 580 : 710);
        last = now;
        progress = clamp(progress + (finish ? -step : step), 0, 1);
        if (finish && progress <= stop) {
          restore();
          finish();
          return;
        }
        // Lift vertically first. Clear the front rail before moving sideways.
        // Interpolate reciprocal depth so the apparent size changes smoothly.
        const t = smoothstep(progress, .34, 1);
        const from = home.clone();
        from.y += .14 * smoothstep(progress, 0, .18);
        from.z += 2.18 * smoothstep(progress, .055, .38);
        from.applyMatrix4(camera.matrixWorldInverse);
        const z = 1 / lerp(1 / from.z, 1 / destination.z, t);
        root.position.copy(from).multiplyScalar((1 - t) * z / from.z)
          .addScaledVector(destination, t * z / destination.z);
        root.position.y += .35 * Math.sin(Math.PI * t);
        root.position.applyMatrix4(camera.matrixWorld);
        root.quaternion.slerpQuaternions(rest, camera.quaternion.clone().multiply(orientation), t);
        if (!lit) canvas.style.filter = `brightness(${lerp(.56, 1, t)}) saturate(${lerp(.82, 1, t)})`;
        layer.style.setProperty('--lift', String(smoothstep(progress, .17, .92)));
        if (progress < .38) {
          // Retain the depth of the cabinet dividers until the piece clears
          // the opening, even when viewed from an oblique angle.
          shelf.root.visible = true;
          root.visible = false;
          scene.overrideMaterial = occluder;
          renderer.render(scene, view);
          scene.overrideMaterial = null;
          root.visible = true;
          shelf.root.visible = false;
          renderer.autoClear = false;
        }
        renderer.render(scene, view);
        renderer.autoClear = true;
        if (progress < 1 || finish) invalidate();
      },
    };
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancelDrag);
  canvas.addEventListener('lostpointercapture', () => { if (drag) cancelDrag(); });
  canvas.addEventListener('pointerleave', () => {
    highlight();
    if (lifted && !drag) { casework?.target(-1); invalidate(); }
  });
  canvas.addEventListener('webglcontextlost', onLoss);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  return {
    prepare(entries: Entry[], ready: () => void) {
      // Yield between factory builds so the static cabinet stays usable.
      let i = 0;
      function next() {
        if (i === entries.length) { ready(); return; }
        const item = entries[i++];
        try {
          const piece = pose(item, specimen(item, invalidate));
          pieces.set(item.serial, piece);
          scene.add(piece.root);
          preparation = requestAnimationFrame(next);
        } catch { onLoss(); }
      }
      preparation = requestAnimationFrame(next);
    },
    setItems(next: Entry[]) {
      inspection?.restore();
      if (next.length === items.length && next.every(item => items.includes(item))) return;
      if (!canvas.parentNode) host.appendChild(canvas);
      items = next;
      arrange();
      resize();
    },
    layout, light, fit,
    zoom(factor: number) {
      if (inspection) return;
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
      controls.update();
    },
    inspect(item: Entry, layer: HTMLElement, target: HTMLElement) {
      inspection?.restore();
      inspection = take(pieces.get(item.serial)!, layer, target);
      return inspection;
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLoss);
      observer.disconnect();
      inspection?.restore();
      cancelAnimationFrame(preparation);
      cancelAnimationFrame(frame);
      controls.dispose();
      occluder.dispose();
      pieces.forEach(piece => piece.model.dispose());
      casework?.dispose();
      canvas.remove();
      studio.dispose();
    },
  };
}
