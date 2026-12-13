import { Vector2, Vector3 } from 'three';
import { HAND_DIGITS, type FingerName } from '../engine/hands/handModel';
import { axes, guideColors, paintGuides, project, unit, type Axis, type Handle, type Pane } from './editViews';
import type { EditSession, Reading } from './editSession';
import { joints, type Adjustment, type Joint } from './editTrack';
import type { StudyState } from './studyState';

export type EditorEvents = {
  change(patch: Partial<StudyState>): void;
  read(data: Reading): void;
};
type Drag = { pointer: number; pane: Pane; handle: Handle; from: Vector2; seed: Adjustment;
  moved: boolean; target?: Vector3 };

function pickFinger(pane: Pane, at: Vector2, edit: EditSession) {
  const right = new Vector3().setFromMatrixColumn(pane.camera.matrixWorld, 0);
  let best = Infinity;
  let pick: { hand: 'L' | 'R'; finger: FingerName; joint: Joint } | undefined;
  for (const hand of ['L', 'R'] as const) {
    const model = edit.models[hand];
    if (!model.group.visible) continue;
    for (const finger of HAND_DIGITS) {
      const f = model.fingers[finger];
      const points = [f.root, f.mid, f.tip].map(j => j.getWorldPosition(new Vector3()));
      points.push((f.tipOffset?.clone() ?? new Vector3(f.segLens[2], 0, 0)).applyMatrix4(f.tip.matrixWorld));
      for (let i = 0; i < 3; i++) {
        const a = project(pane, points[i]), b = project(pane, points[i + 1]);
        const line = b.clone().sub(a);
        const t = Math.min(1, Math.max(0, at.clone().sub(a).dot(line) / Math.max(.001, line.lengthSq())));
        const distance = a.lerp(b, t).distanceTo(at);
        const p = points[i].clone().lerp(points[i + 1], t);
        const radius = project(pane, p.clone().addScaledVector(right, (finger === 'thumb' ? 10 : 8) * edit.mm))
          .distanceTo(project(pane, p));
        if (distance > Math.max(8, radius)) continue;
        const score = distance / Math.max(1, radius) + .002 * p.distanceTo(pane.camera.position);
        if (score >= best) continue;
        best = score;
        pick = { hand, finger, joint: joints[i + (t >= .5 ? 1 : 0)] };
      }
    }
  }
  return pick;
}

export function editControls(canvas: HTMLCanvasElement, guides: HTMLCanvasElement, events: EditorEvents, draw: () => void) {
  const ctx = guides.getContext('2d')!;
  let edit: EditSession | undefined, drag: Drag | undefined;
  let lastReading = '';
  let targets: { pane: Pane; handles: Handle[] }[] = [];
  function paint(session: EditSession | undefined, panes: Pane[]) {
    if (guides.width !== canvas.width || guides.height !== canvas.height) {
      guides.width = canvas.width;
      guides.height = canvas.height;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, guides.width, guides.height);
    targets = [];
    if (!session) return;
    // Publish at most one reading per drawn frame. In particular, never
    // schedule a second React update from the playback effect itself.
    const data = session.reading();
    const signature = [data.contact, data.limited, ...[...data.delta, ...data.rotation].map(n => n.toFixed(1))].join();
    if (signature !== lastReading) {
      lastReading = signature;
      events.read(data);
    }
    ctx.scale(guides.width / canvas.clientWidth, guides.height / canvas.clientHeight);
    const colors = guideColors(guides);
    for (const [i, pane] of panes.entries()) {
      targets.push({ pane, handles: paintGuides(ctx, pane, i, session, colors, drag?.target) });
    }
  }
  const pos = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return new Vector2(e.clientX - rect.left, e.clientY - rect.top);
  };
  function hit(at: Vector2) {
    const view = targets.find(({ pane: p }) => at.x >= p.x && at.y >= p.y && at.x < p.x + p.w && at.y < p.y + p.h);
    if (!view) return;
    let best = 16;
    let handle: Handle | undefined;
    for (const candidate of view.handles) {
      const score = at.distanceTo(candidate.center) - (candidate.pole ? 6 : 0);
      if (score < best) { handle = candidate; best = score; }
    }
    return { pane: view.pane, handle };
  }
  function consume(e: Event) {
    e.stopImmediatePropagation();
    e.preventDefault();
  }
  function down(e: PointerEvent) {
    if (!edit || e.button || e.shiftKey || e.metaKey || e.ctrlKey) return;
    if (drag) { consume(e); return; }
    const from = pos(e), hitView = hit(from);
    if (!hitView) return;
    const { pane } = hitView;
    let { handle } = hitView;
    if (!handle) {
      const pick = pickFinger(pane, from, edit);
      if (!pick) {
        if (pane !== targets[0].pane) consume(e);
        return;
      }
      consume(e);
      if (pick.hand !== edit.side || pick.finger !== edit.state.finger) {
        events.change({ ...pick, joint: edit.state.pin && pick.joint === 'end' ? 'tip' : pick.joint });
        return;
      }
      const joint = edit.state.pin && pick.joint === 'end' ? 'tip' : pick.joint;
      handle = { center: project(pane, edit.points[joint]), joint };
    }
    consume(e);
    canvas.setPointerCapture(e.pointerId);
    drag = { pane, handle, pointer: e.pointerId, from, seed: edit.angles, moved: false };
    edit.joint = handle.joint;
    edit.limited = false;
    draw();
  }
  function move(e: PointerEvent) {
    if (!edit) return;
    if (!drag) {
      if (!e.buttons) canvas.style.cursor = hit(pos(e))?.handle ? 'move' : '';
      return;
    }
    consume(e);
    if (e.pointerId !== drag.pointer) return;
    const { pane, handle, seed, from } = drag;
    const diff = pos(e).sub(from);
    if (!drag.moved && diff.lengthSq() < 4) return;
    drag.moved = true;
    const { vector, axis, joint } = handle;
    const amount = vector ? diff.dot(vector) / vector.lengthSq() : 0;
    if (handle.pole) {
      edit.preview(edit.chain.swivel(seed, amount, edit.state.pin));
    } else if (axis && edit.state.spin) {
      edit.preview(edit.chain.rotate(seed, joint, axes.indexOf(axis), amount, edit.state.pin));
    } else {
      const p = edit.chain.sample(seed)[joint];
      let depth: Vector3 | undefined;
      if (axis) p.addScaledVector(unit(axis), amount);
      else {
        p.project(pane.camera);
        p.x += 2 * diff.x / pane.w;
        p.y -= 2 * diff.y / pane.h;
        p.unproject(pane.camera);
        depth = pane.camera.type === 'PerspectiveCamera' ? p.clone().sub(pane.camera.position).normalize()
          : pane.camera.getWorldDirection(new Vector3());
      }
      drag.target = p;
      edit.preview(edit.chain.drag(seed, joint, p, edit.state.pin, depth));
    }
    draw();
  }
  function finish(cancel: boolean) {
    if (!drag || !edit) return;
    const { seed, pointer, moved } = drag;
    drag = undefined;
    if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    if (cancel) {
      edit.joint = edit.state.joint;
      edit.preview({ angles: seed, limited: false });
    } else {
      const changed = moved && seed.some((x, i) => Math.abs(edit!.angles[i] - x) > 1e-6);
      events.change({ joint: edit.joint, ...(changed ? { frames: edit.keyed() } : {}) });
    }
    draw();
  }
  function up(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId) return;
    consume(e);
    finish(e.type !== 'pointerup');
  }
  function escape(e: KeyboardEvent) {
    if (drag && e.key === 'Escape') { consume(e); finish(true); }
  }
  const controller = new AbortController();
  const opts = { capture: true, signal: controller.signal };
  canvas.addEventListener('pointerdown', down, opts);
  canvas.addEventListener('pointermove', move, opts);
  canvas.addEventListener('pointerup', up, opts);
  canvas.addEventListener('lostpointercapture', up, opts);
  canvas.addEventListener('pointercancel', up, opts);
  window.addEventListener('keydown', escape, opts);

  return {
    paint,
    set(session?: EditSession) {
      if (drag) finish(true);
      edit = session;
      canvas.style.cursor = '';
    },
    nudge(axis: Axis | 'pole', amount: number) {
      if (!edit) return;
      const result = axis === 'pole' ? edit.chain.swivel(edit.angles, amount * Math.PI / 180, edit.state.pin)
        : edit.state.spin ? edit.chain.rotate(edit.angles, edit.joint, axes.indexOf(axis), amount * Math.PI / 180, edit.state.pin)
          : edit.chain.drag(edit.angles, edit.joint, edit.points[edit.joint].addScaledVector(unit(axis), amount * edit.mm), edit.state.pin);
      if (result.angles.every((x, i) => Math.abs(edit!.angles[i] - x) < 1e-6)) {
        edit.limited = true;
        draw();
        return;
      }
      events.change({ frames: edit.keyed(result.angles) });
    },
    key() {
      if (edit) events.change({ frames: edit.keyed() });
    },
    dispose() { controller.abort(); },
  };
}
