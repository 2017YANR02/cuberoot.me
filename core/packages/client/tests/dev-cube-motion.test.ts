import { describe, expect, it } from 'vitest';
import { shortestAngleDelta, smoothDamp, smoothDampAngle } from '@/app/[lang]/dev/_net/cube-motion';
import { faceSlotOrder, WCA_FACE_META } from '@/app/[lang]/dev/_net/dev-catalog';

describe('dev unfolded cube motion & WCA face layout', () => {
  it('picks the shortest angular arc and resolves exact 180° opposite faces consistently', () => {
    expect(shortestAngleDelta(-26, -116)).toBe(-90);
    expect(shortestAngleDelta(-26, 64)).toBe(90);
    expect(shortestAngleDelta(154, -116)).toBe(90);
    expect(shortestAngleDelta(-116, 154)).toBe(-90);
    // Opposite faces F↔B and L↔R always break ties to +180° without sign flipping.
    expect(shortestAngleDelta(WCA_FACE_META.system.viewPose.y, WCA_FACE_META.ecosystem.viewPose.y)).toBe(180);
    expect(shortestAngleDelta(WCA_FACE_META.ecosystem.viewPose.y, WCA_FACE_META.system.viewPose.y)).toBe(180);
    expect(shortestAngleDelta(WCA_FACE_META.build.viewPose.y, WCA_FACE_META.design.viewPose.y)).toBe(180);
    expect(shortestAngleDelta(WCA_FACE_META.design.viewPose.y, WCA_FACE_META.build.viewPose.y)).toBe(180);
  });

  it('converges monotonically with zero overshoot or oscillation under smoothDampAngle', () => {
    let value = WCA_FACE_META.system.viewPose.y; // -26
    let velocity = 0;
    const target = WCA_FACE_META.ecosystem.viewPose.y; // 154 (+180° away)
    let prevRemaining = 180;
    for (let step = 0; step < 120; step++) {
      const next = smoothDampAngle(value, target, velocity, 0.22, 460, 1 / 60);
      const remaining = Math.abs(shortestAngleDelta(next.value, target));
      expect(remaining).toBeLessThanOrEqual(prevRemaining + 1e-6);
      prevRemaining = remaining;
      value = next.value;
      velocity = next.velocity;
    }
    expect(prevRemaining).toBeLessThan(0.1);
  });

  it('decelerates smoothly out of prior momentum when target reverses mid-flight', () => {
    let state = { value: 0, velocity: 0 };
    for (let i = 0; i < 12; i++) state = smoothDamp(state.value, 90, state.velocity, 0.28, 380, 1 / 60);
    expect(state.velocity).toBeGreaterThan(100);
    const next = smoothDamp(state.value, -90, state.velocity, 0.28, 380, 1 / 60);
    // Unlike exponential lerp, critically-damped motion does not snap direction in one frame.
    expect(next.velocity).toBeGreaterThan(0);
    expect(next.velocity).toBeLessThan(state.velocity);
    expect(next.value).toBeGreaterThan(state.value);
  });

  it('keeps center cell 4 reserved for the face cap across all entry counts', () => {
    for (const count of [3, 4, 5, 6, 8]) {
      const slots = faceSlotOrder(count);
      expect(slots).toHaveLength(count);
      expect(slots).not.toContain(4);
      expect(new Set(slots).size).toBe(count);
    }
  });
});
