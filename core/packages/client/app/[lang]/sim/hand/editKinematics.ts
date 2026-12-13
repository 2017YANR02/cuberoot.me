import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import type { FingerJoints, FingerName } from '../engine/hands/handModel';
import { strokeLimits } from '../engine/hands/distalContact';
import { neutral, type Adjustment, type Joint } from './editTrack';

const { degToRad: rad, clamp } = MathUtils;
const anglesOf = (q: Quaternion) => new Euler().setFromQuaternion(q, 'YZX');
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
const add = (p: Vector3, q: Quaternion, offset: Vector3) => offset.clone().applyQuaternion(q).add(p);

// Solve a small damped least squares step, eliminating each pivot from
// the remaining rows. Damping keeps the system positive at full extension.
function step(jacobian: number[][], error: number[], damping: number[]) {
  const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
  const rows = jacobian.map((a, i) => [...jacobian.map((b, j) =>
    dot(a, b) + (i === j ? damping[i] ** 2 : 0)), dot(a, error)]);
  for (let i = 0; i < rows.length; i++) {
    const pivot = rows[i][i];
    for (let j = i; j <= rows.length; j++) rows[i][j] /= pivot;
    for (let k = 0; k < rows.length; k++) {
      if (k === i) continue;
      const scale = rows[k][i];
      for (let j = i; j <= rows.length; j++) rows[k][j] -= scale * rows[i][j];
    }
  }
  return rows.map(row => row[rows.length]);
}

/** A snapshot of the original pose, independent of the live display.
 * Updates use only rotations, so even an unreachable drag preserves all
 * scanned lengths and the thumb's fixed CMC. */
export function captureFinger(f: FingerJoints, name: FingerName, front: boolean, contact?: Vector3) {
  const base = f.meta ?? f.root;
  base.updateWorldMatrix(true, true);
  const origin = base.getWorldPosition(new Vector3());
  const parent = base.parent!.getWorldQuaternion(new Quaternion());
  const scale = base.getWorldScale(new Vector3());
  const lengths = [f.root.position, f.mid.position, f.tip.position, f.tipOffset ?? new Vector3(f.segLens[2], 0, 0)]
    .map(p => p.clone().multiply(scale));
  const anchor = contact?.clone().multiply(scale) ?? lengths[3];
  const meta = f.meta?.quaternion.clone() ?? new Quaternion();
  const root = anglesOf(f.rootBase.clone().invert().multiply(f.root.quaternion));
  const mid = anglesOf(f.mid.quaternion), tip = anglesOf(f.tip.quaternion);
  const limits = strokeLimits(name, front);
  // A calibrated grasp can already be outside the free-motion envelope.
  // Keep zero an exact identity, allowing travel back towards the envelope.
  const range = (v: number, [lo, hi]: readonly number[]) => [Math.min(0, lo - v), Math.max(0, hi - v)];
  const swing = rad(f.meta ? 25 : 50), twist = rad(f.meta ? 18 : 55);
  const arch = f.meta ? rad(8) : 0;
  const bounds = [
    [-arch, arch], [-arch, arch], range(root.x, [-twist, twist]),
    range(-root.y, limits.knuckle ?? [rad(-55), rad(70)]), range(root.z, [-swing, swing]),
    range((f.restBend?.[0] ?? 0) - mid.y, limits.middle), range((f.restBend?.[1] ?? 0) - tip.y, limits.distal),
  ];
  function bound(d: Adjustment) {
    return d.map((x, i) => clamp(x, bounds[i][0], bounds[i][1])) as Adjustment;
  }
  function rotations(d: Adjustment) {
    return [
      meta.clone().multiply(new Quaternion().setFromEuler(new Euler(0, -d[0], d[1], 'YZX'))),
      f.rootBase.clone().multiply(new Quaternion().setFromEuler(new Euler(root.x + d[2], root.y - d[3], root.z + d[4], 'YZX'))),
      new Quaternion().setFromEuler(new Euler(mid.x, mid.y - d[5], mid.z, 'YZX')),
      new Quaternion().setFromEuler(new Euler(tip.x, tip.y - d[6], tip.z, 'YZX')),
    ];
  }
  function sample(d: Adjustment) {
    const [palm, proximal, middle, distal] = rotations(d);
    const frame = parent.clone().multiply(palm);
    const a = f.meta ? add(origin, frame, lengths[0]) : origin.clone();
    const q = frame.clone().multiply(proximal);
    const dorsal = new Vector3(0, 0, -1).applyQuaternion(q);
    const b = add(a, q, lengths[1]);
    const c = add(b, q.multiply(middle), lengths[2]);
    q.multiply(distal);
    const end = add(c, q, lengths[3]);
    const pin = add(c, q, anchor);
    return { root: a, mid: b, tip: c, end, pin, frame, dorsal };
  }
  function apply(d: Adjustment) {
    const q = rotations(d);
    f.meta?.quaternion.copy(q[0]);
    f.root.quaternion.copy(q[1]);
    f.mid.quaternion.copy(q[2]);
    f.tip.quaternion.copy(q[3]);
  }
  // Rotate the whole flexion plane about the root-to-contact chord.
  // No skin translation, hinge angle change or fingertip drift is needed.
  function swivel(d: Adjustment, radians: number, pinned: boolean) {
    const p = sample(d);
    const axis = (pinned ? p.pin : p.end).clone().sub(p.root).normalize();
    axis.applyQuaternion(p.frame.invert()).applyQuaternion(f.rootBase.clone().invert());
    const q = new Quaternion().setFromEuler(new Euler(root.x + d[2], root.y - d[3], root.z + d[4], 'YZX'));
    const trial = (theta: number) => {
      const e = anglesOf(new Quaternion().setFromAxisAngle(axis, theta).multiply(q));
      return [d[0], d[1], wrap(e.x - root.x), wrap(root.y - e.y), wrap(e.z - root.z), d[5], d[6]] as Adjustment;
    };
    let best = d, low = 0, high = 1;
    for (let k = 0; k < 14; k++) {
      const t = k ? (low + high) / 2 : 1;
      const candidate = trial(t * clamp(radians, -Math.PI / 2, Math.PI / 2));
      if (candidate.every((x, i) => x >= bounds[i][0] - 1e-8 && x <= bounds[i][1] + 1e-8)) {
        best = candidate;
        low = t;
        if (t === 1) break;
      } else high = t;
    }
    return { angles: best, limited: low < .999 || Math.abs(radians) > Math.PI / 2 };
  }
  // Reproject interpolated keys and clamped steps onto the contact
  // constraint. Near a limit, prefer moving the free joints.
  function anchorTo(d: Adjustment, pin: Vector3, fixed = -1) {
    const eps = 1e-5;
    let current = d;
    for (let pass = 0; pass < 8; pass++) {
      const position = sample(current).pin;
      const offset = pin.clone().sub(position);
      if (offset.lengthSq() < 1e-6) break;
      const jacobian = current.map((v, i) => {
        if (i === fixed || bounds[i][0] === bounds[i][1]) return [0, 0, 0];
        const trial = current.slice() as Adjustment;
        trial[i] = v + eps;
        return sample(trial).pin.sub(position).divideScalar(eps).toArray();
      });
      const repair = step(jacobian, offset.toArray(), [24, 24, 10, 4, 4, 4, 4]);
      current = bound(current.map((a, i) => a + repair[i]) as Adjustment);
    }
    return current;
  }
  const original = sample(neutral);
  function interpolate(d: Adjustment, pinned: boolean) {
    const angles = bound(d);
    if (!pinned) return angles;
    let scale = 1;
    for (let k = 0; k < 8; k++, scale *= .5) {
      const fixed = anchorTo(angles.map(x => x * scale) as Adjustment, original.pin);
      if (sample(fixed).pin.distanceTo(original.pin) < .12) return fixed;
    }
    return neutral;
  }
  // Root rotation has three channels. The two distal joints are hinges,
  // so their only editable axis is flexion (the local negative Y axis).
  function axesAt(d: Adjustment, joint: Joint) {
    const { frame } = sample(d);
    const [, proximal, middle] = rotations(d);
    const y = new Vector3(0, -1, 0);
    if (joint === 'root') {
      const flex = frame.clone().multiply(f.rootBase);
      const fan = flex.clone().multiply(new Quaternion().setFromAxisAngle(y, -root.y + d[3]));
      return [new Vector3(1, 0, 0).applyQuaternion(frame.multiply(proximal)),
        y.applyQuaternion(flex), new Vector3(0, 0, 1).applyQuaternion(fan)];
    }
    frame.multiply(proximal);
    if (joint !== 'mid') frame.multiply(middle);
    return [null, y.applyQuaternion(frame), null];
  }
  function rotate(d: Adjustment, joint: Joint, axis: number, radians: number, pinned: boolean) {
    const channel = rotationChannel(joint, axis);
    if (channel < 0) return { angles: d, limited: true };
    const pin = sample(d).pin;
    const target = d[channel] + radians;
    let low = 0, high = 1, best = d;
    // Back off to the nearest reachable rotation if the locked tip
    // leaves too few free channels to make the entire change.
    for (let i = 0; i < 10; i++) {
      const t = i === 0 ? 1 : (low + high) * .5;
      const next = d.slice() as Adjustment;
      next[channel] = clamp(d[channel] + radians * t, bounds[channel][0], bounds[channel][1]);
      const result = pinned ? anchorTo(next, pin, channel) : next;
      if (pinned && sample(result).pin.distanceTo(pin) > .12) high = t;
      else {
        best = result;
        low = t;
        if (low === 1) break;
      }
    }
    return { angles: best, limited: Math.abs(target - best[channel]) > 1e-4 };
  }
  // End-lock is a high-priority positional constraint, never a stretch.
  // Finite differences evaluate the actual local hinge axes, including the
  // thumb's opposition frame. Every trial starts from the pointer-down pose.
  function drag(d: Adjustment, joint: Joint, target: Vector3, pinned: boolean, depth?: Vector3) {
    const start = sample(d);
    if ((joint === 'end' && pinned) || (joint === 'root' && !f.meta)) return { angles: d, limited: true };
    // A screen drag constrains two coordinates. Permit motion along the
    // viewing ray so that a reachable projection isn't rejected in 3D.
    const residualOf = (point: Vector3) => {
      const offset = point.clone().sub(target);
      if (depth) offset.addScaledVector(depth, -offset.dot(depth));
      return offset;
    };
    const coords = (a: Adjustment) => {
      const p = sample(a);
      return [...residualOf(p[joint]).toArray(), ...(pinned ? p.pin.multiplyScalar(24).toArray() : [])];
    };
    const goal = [0, 0, 0, ...(pinned ? start.pin.clone().multiplyScalar(24).toArray() : [])];
    const damping = [joint === 'root' ? 4 : 86, joint === 'root' ? 4 : 86, 22, 9, 12, 8, 12];
    let current = d, best = d, distance = residualOf(start[joint]).length();
    const eps = 1e-5;
    for (let k = 0; k < 22 && distance > .015; k++) {
      const x = coords(current);
      const error = goal.map((v, i) => v - x[i]);
      const columns = current.map((v, i) => {
        const trial = current.slice() as Adjustment;
        trial[i] = v + eps;
        return coords(trial).map((y, j) => (y - x[j]) / eps);
      });
      // Active bounds must not keep absorbing the motion of free axes.
      let delta = step(columns, error, damping);
      for (let n = 0; n < 7; n++) {
        let blocked = false;
        delta.forEach((v, i) => {
          if ((v < 0 && current[i] <= bounds[i][0]) || (v > 0 && current[i] >= bounds[i][1])) {
            columns[i].fill(0);
            blocked = true;
          }
        });
        if (!blocked) break;
        delta = step(columns, error, damping);
      }
      const gain = Math.min(1, .085 / Math.max(...delta.map(Math.abs)));
      if (Math.hypot(...delta) < 1e-6) break;
      current = bound(current.map((a, i) => a + gain * delta[i]) as Adjustment);
      // At a limit, clamping one channel invalidates the linearized pin.
      // Reproject onto the contact constraint before evaluating this step.
      if (pinned) current = anchorTo(current, start.pin);
      const p = sample(current);
      const residual = residualOf(p[joint]).length();
      if (residual < distance && (!pinned || p.pin.distanceTo(start.pin) < .12)) {
        best = current;
        distance = residual;
      }
    }
    return { angles: best, limited: distance > 1.6 };
  }
  return { sample, apply, interpolate, drag, swivel, rotate, rotations, axesAt, original };
}

export function rotationChannel(joint: Joint, axis: number) {
  if (joint === 'root') return 2 + axis;
  return axis === 1 ? (joint === 'mid' ? 5 : 6) : -1;
}

export type FingerChain = ReturnType<typeof captureFinger>;
export type FingerPoints = ReturnType<FingerChain['sample']>;

export function bendPlane(points: FingerPoints, pinned: boolean) {
  const to = pinned ? points.pin : points.end;
  const axis = to.clone().sub(points.root).normalize();
  const center = points.root.clone().lerp(to, .5);
  const pole = points.mid.clone().sub(center);
  pole.addScaledVector(axis, -pole.dot(axis));
  // A fully straight finger has no unique plane. Use the dorsal direction.
  if (pole.lengthSq() < 1) {
    pole.copy(points.dorsal);
    if (Math.abs(pole.dot(axis)) > .99) pole.set(0, 1, 0).applyQuaternion(points.frame);
    pole.addScaledVector(axis, -pole.dot(axis));
  }
  pole.normalize();
  const normal = new Vector3().crossVectors(axis, pole).normalize();
  return { center, pole, normal, axis, to };
}
