export interface CubePose {
  x: number;
  y: number;
}

export interface SpringState {
  value: number;
  velocity: number;
}

/**
 * Signed shortest angular difference in degrees within (-180, 180].
 * Breaks exact 180° half-turn ambiguity consistently to +180° so opposite-face
 * transitions (F↔B, L↔R) always turn smoothly in one turntable direction instead
 * of flipping signs on floating-point noise.
 */
export function shortestAngleDelta(currentDeg: number, targetDeg: number): number {
  let diff = ((targetDeg - currentDeg + 180) % 360 + 360) % 360 - 180;
  if (Math.abs(diff + 180) < 1e-4) diff = 180;
  return diff;
}

/**
 * Critically damped spring (Game Programming Gems 4).
 * Produces C¹-continuous velocity with zero overshoot or oscillation even when
 * the target changes mid-flight.
 */
export function smoothDamp(
  current: number,
  target: number,
  velocity: number,
  smoothTime: number,
  maxSpeed: number,
  dt: number,
): SpringState {
  if (dt <= 0) return { value: current, velocity };
  const safeSmooth = Math.max(0.0001, smoothTime);
  const omega = 2 / safeSmooth;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);

  let change = current - target;
  const maxChange = maxSpeed * safeSmooth;
  change = Math.max(-maxChange, Math.min(maxChange, change));
  const clampedTarget = current - change;

  const temp = (velocity + omega * change) * dt;
  let nextVelocity = (velocity - omega * temp) * exp;
  let nextValue = clampedTarget + (change + temp) * exp;

  // Prevent overshooting the original target on large dt steps.
  if ((target - current > 0) === (nextValue > target)) {
    nextValue = target;
    nextVelocity = 0;
  }
  return { value: nextValue, velocity: nextVelocity };
}

/** Smooth critically-damped step for an angle in degrees along the shortest arc. */
export function smoothDampAngle(
  currentDeg: number,
  targetDeg: number,
  velocityDeg: number,
  smoothTime: number,
  maxSpeedDeg: number,
  dt: number,
): SpringState {
  const delta = shortestAngleDelta(currentDeg, targetDeg);
  return smoothDamp(currentDeg, currentDeg + delta, velocityDeg, smoothTime, maxSpeedDeg, dt);
}
