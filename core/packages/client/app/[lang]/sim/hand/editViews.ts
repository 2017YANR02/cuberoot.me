import { OrthographicCamera, Vector2, Vector3, type Camera } from 'three';
import { tr } from '@/i18n/tr';
import { bendPlane } from './editKinematics';
import { joints, type Joint } from './editTrack';
import type { EditSession } from './editSession';

export type Pane = { x: number; y: number; w: number; h: number; camera: Camera };
export const axes = ['x', 'y', 'z'] as const;
export type Axis = typeof axes[number];
export type Handle = { center: Vector2; joint: Joint; vector?: Vector2; axis?: Axis; pole?: boolean };
export const unit = (axis: Axis) => new Vector3().setComponent(axes.indexOf(axis), 1);

export function layout(w: number, h: number, multi: boolean) {
  const main = { x: 0, y: 0, w, h };
  if (!multi) return [main];
  if (w > 580 && w > h * .96) {
    const size = Math.round(Math.min(w * .32, h * .6));
    const top = { x: w - size, y: 0, w: size, h: Math.floor(h / 2) };
    return [{ ...main, w: top.x }, top, { ...top, y: top.h, h: h - top.h }];
  }
  const height = Math.round(Math.min(h * .33, w * .55));
  const left = { x: 0, y: h - height, w: Math.floor(w / 2), h: height };
  return [{ ...main, h: left.y }, left, { ...left, x: left.w, w: w - left.w }];
}

export function project(pane: Pane, point: Vector3) {
  const p = point.clone().project(pane.camera);
  return new Vector2(pane.x + (.5 + p.x / 2) * pane.w, pane.y + (.5 - p.y / 2) * pane.h);
}

export function views(camera: Camera, w: number, h: number, edit?: EditSession) {
  const rects = layout(w, h, Boolean(edit?.state.multi));
  const panes: Pane[] = [{ ...rects[0], camera }];
  if (!edit || rects.length === 1) return panes;
  const p = edit.chain.original;
  // Fix the secondary views to the unedited chain so dragging a joint
  // cannot move the camera underneath the pointer.
  const center = p.root.clone().add(p.mid).add(p.tip).add(p.end).multiplyScalar(.25);
  const radius = Math.max(...joints.map(j => center.distanceTo(p[j]))) + 52;
  for (const i of [1, 2]) {
    const rect = rects[i];
    const s = radius / Math.min(rect.w, rect.h);
    const cam = new OrthographicCamera(-rect.w * s, rect.w * s, rect.h * s, -rect.h * s, 1, 12000);
    cam.position.copy(center);
    if (i === 1) {
      cam.position.y += 1200;
      cam.up.set(0, 0, -1);
    } else cam.position.x += edit.side === 'L' ? -1200 : 1200;
    cam.lookAt(center);
    cam.updateMatrixWorld();
    panes.push({ ...rect, camera: cam });
  }
  return panes;
}

export function guideColors(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  const read = (name: string) => style.getPropertyValue('--' + name).trim();
  return { bg: read('background'), fg: read('foreground'), hot: read('accent'), muted: read('muted-foreground'),
    x: read('destructive'), y: read('signal-success'), z: read('signal-info') };
}

export function paintGuides(ctx: CanvasRenderingContext2D, pane: Pane, index: number, edit: EditSession,
  colors: ReturnType<typeof guideColors>, target?: Vector3) {
  const { state, points, joint } = edit;
  const { x, y, w, h } = pane;
  const compact = Math.min(w, h) < 300;
  const projectPoint = (p: Vector3) => project(pane, p);
  const handles: Handle[] = [];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.font = 'bold 12px system-ui';
  function line(pts: Vector2[], color: string, width = 2, dashed = false) {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [4, 5] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function dot(p: Vector2, r: number, color: string, edge: string) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }
  function text(label: string, p: Vector2, color: string) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = colors.bg;
    ctx.strokeText(label, p.x, p.y);
    ctx.fillStyle = color;
    ctx.fillText(label, p.x, p.y);
  }
  function arrow(a: Vector2, b: Vector2, color: string) {
    const v = b.clone().sub(a).normalize(), n = new Vector2(-v.y, v.x);
    const tip = (s: number) => b.clone().addScaledVector(v, -9).addScaledVector(n, s * 4);
    for (const [stroke, width] of [[colors.bg, 5], [color, 2.7]] as const) {
      line([a, b], stroke, width);
      line([tip(1), b, tip(-1)], stroke, width);
    }
  }
  if (index) {
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    text(index === 1 ? tr({ zh: '俯视', en: 'Top' }) : tr({ zh: '侧视', en: 'Side' }), new Vector2(x + 24, y + 18), colors.fg);
  }
  const chain = joints.map(j => projectPoint(points[j]));
  if (state.ghost && edit.angles.some(Boolean)) {
    const old = joints.map(j => projectPoint(edit.chain.original[j]));
    line(old, colors.bg, 4, true);
    line(old, colors.muted, 2, true);
    for (const p of old) dot(p, 3, colors.muted, colors.bg);
  }
  if (state.tool === 'pole') {
    const { center, pole, normal, to, axis } = bendPlane(points, state.pin);
    const a = projectPoint(points.root), b = projectPoint(to), c = projectPoint(center);
    const span = Math.min(w, h) * .24;
    const px = Math.max(.1, projectPoint(center.clone().add(pole)).distanceTo(c));
    const projected = chain.map(p => p.distanceTo(c));
    const radius = Math.max(center.distanceTo(points.mid) + 35, Math.min(185,
      Math.max(Math.min(94, span), projected[1] + 26) / px));
    const arc = (angle: number) => projectPoint(center.clone().addScaledVector(
      pole.clone().applyAxisAngle(axis, angle), radius));
    const ball = arc(0);
    const n = projectPoint(center.clone().addScaledVector(normal, radius * .78));
    ctx.beginPath();
    for (const p of [a, ball, b]) ctx.lineTo(p.x, p.y);
    ctx.fillStyle = colors.z;
    ctx.globalAlpha = .22;
    ctx.fill();
    ctx.globalAlpha = 1;
    line([a, b, ball, a], colors.z, 1.5, true);
    line(Array.from({ length: 33 }, (_, i) => arc((i - 16) * .055)), colors.fg, 1.4, true);
    line([c, ball], colors.hot, 2, true);
    if (n.distanceTo(c) > 8) arrow(c, n, colors.z);
    text('N', n.clone().addScaledVector(n.clone().sub(c).normalize(), 12), colors.z);
    const vector = arc(.05).sub(arc(-.05)).multiplyScalar(10);
    if (vector.length() < 15) vector.set(78, 0);
    handles.push({ center: ball, joint: 'mid', vector, pole: true });
  }
  if (state.tool === 'axes' && state.spin) {
    const pivot = points[joint === 'end' ? 'tip' : joint];
    const view = pane.camera.getWorldDirection(new Vector3());
    const center = projectPoint(pivot);
    edit.chain.axesAt(edit.angles, joint).forEach((vector, i) => {
      if (!vector) return;
      const axis = axes[i];
      const radial = new Vector3().crossVectors(vector, view);
      if (radial.lengthSq() < .001) radial.crossVectors(vector, new Vector3().setFromMatrixColumn(pane.camera.matrixWorld, 0));
      radial.normalize();
      const scale = projectPoint(pivot.clone().add(radial)).distanceTo(center);
      radial.multiplyScalar((compact ? 34 + i * 6 : 55 + i * 9) / Math.max(.01, scale));
      const ring = Array.from({ length: 65 }, (_, k) =>
        projectPoint(pivot.clone().add(radial.clone().applyAxisAngle(vector, k * Math.PI / 32))));
      line(ring, colors.bg, 4.2);
      line(ring, colors[axis], 2.2);
      for (let k = 0; k < 64; k++) {
        const tangent = ring[k + 1].clone().sub(ring[(k + 63) % 64]).multiplyScalar(16 / Math.PI);
        if (tangent.length() > 12) handles.push({ center: ring[k], joint, vector: tangent, axis });
      }
      text(axis.toUpperCase(), ring[0].clone().addScaledVector(ring[0].clone().sub(center).normalize(), 11), colors[axis]);
    });
  } else if (state.tool === 'axes' && !(joint === 'end' && state.pin)) {
    const p = points[joint], center = projectPoint(p);
    for (const axis of axes) {
      const v = projectPoint(p.clone().add(unit(axis))).sub(center);
      const length = compact ? 44 : 72;
      if (v.length() < .07) continue;
      const end = center.clone().addScaledVector(v, length / v.length());
      arrow(center, end, colors[axis]);
      const label = end.clone().addScaledVector(v, 12 / v.length());
      text(axis.toUpperCase(), label, colors[axis]);
      handles.push({ center: end, joint, vector: v, axis });
    }
  }
  line(chain, colors.bg, 5);
  line(chain, colors.fg, 2);
  joints.forEach((j, i) => {
    const active = j === joint;
    const center = chain[i];
    const r = (active ? 8 : 5.5) * (compact ? .82 : 1);
    if (active) dot(center, r + 3, colors.bg, colors.fg);
    dot(center, r, active ? colors.hot : colors.fg, colors.bg);
    handles.unshift({ center, joint: j });
  });
  if (state.pin) {
    const pin = projectPoint(points.pin);
    if (pin.distanceTo(chain[3]) > 5) line([chain[3], pin], colors.y, 2, true);
    dot(pin, compact ? 5 : 7, colors.y, colors.bg);
    dot(pin, 1.7, colors.fg, colors.y);
  }
  const ball = handles.find(handle => handle.pole);
  if (ball) {
    dot(ball.center, compact ? 9 : 12, colors.hot, colors.bg);
    dot(ball.center, 5, colors.hot, colors.fg);
  }
  if (target && edit.limited) {
    const end = projectPoint(target);
    line([projectPoint(points[joint]), end], colors.x, 1.5, true);
    dot(end, 4, colors.bg, colors.x);
  }
  ctx.restore();
  return handles;
}
