import { expect, it } from 'vitest';
import { quatAngleTo, quatMul, quatSlerp, QUAT_IDENTITY, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import { notationQuaternion } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { LessonLiveGrip } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-live-grip';

const RAD = Math.PI / 180;
const yaw = (degrees: number): Quat => ({ w: Math.cos(degrees * RAD / 2), x: 0, y: Math.sin(degrees * RAD / 2), z: 0 });
const tilt = (axis: 'x' | 'z', degrees: number): Quat => ({ ...yaw(degrees), y: 0, [axis]: Math.sin(degrees * RAD / 2) });

it.each(['x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'])(
  'recognizes %s by its axis while the wrist tilt changes at the endpoint', token => {
    const grip = new LessonLiveGrip();
    const home = notationQuaternion("z2 y'");
    const target = quatMul(notationQuaternion(token), home);
    grip.reset({ quat: home, at: 0 });
    for (const [index, angle] of [29, 38, 32].entries()) {
      const wrist = token.startsWith('x') ? tilt('z', angle) : tilt('x', angle);
      grip.observe({ quat: quatMul(wrist, target), at: 100 + 20 * index });
    }
    expect(quatAngleTo(grip.orientation.current!, target)).toBeCloseTo(0);
    expect(grip.settle(280)).toBeUndefined();
  },
);

it.each(['x', 'z'] as const)('does not turn the display on a held 68° %s inspection', axis => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  for (const [at, degrees] of [[40, 35], [80, 60], [120, 68], [160, 68], [300, 68], [400, 0]]) {
    expect(grip.observe({ quat: tilt(axis, degrees), at })).toBeUndefined();
    expect(quatAngleTo(grip.orientation.current!, QUAT_IDENTITY)).toBeCloseTo(0);
  }
});

it('does not stop at a quarter turn on the way through to a half turn', () => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  let at = 0;
  for (const angle of [30, 60, 79, 83, 87, 91, 95, 99, 103, 130, 150]) {
    expect(grip.observe({ quat: tilt('x', angle), at: at += 40 })).toBeUndefined();
    expect(grip.settle(at + 39)).toBeUndefined();
  }
  const target = tilt('x', 180);
  for (let i = 0; i < 3; i++) grip.observe({ quat: target, at: at += 20 });
  expect(quatAngleTo(grip.orientation.current!, target)).toBeCloseTo(0);
});

it('keeps the display still until each turn settles and preserves the axes through consecutive rotations', () => {
  const grip = new LessonLiveGrip();
  let pose = notationQuaternion("z2 y'");
  grip.reset({ quat: pose, at: 0 });
  let at = 0;
  for (const token of ['x', "y'", 'y2', 'z', 'x2', 'y']) {
    const next = quatMul(notationQuaternion(token), pose);
    for (const fraction of [.25, .5, .75, 1, 1]) {
      const intermediate = quatSlerp(pose, next, fraction);
      expect(grip.observe({ quat: intermediate, at: at += 50 })).toBeUndefined();
      expect(quatAngleTo(grip.orientation.current!, pose)).toBeCloseTo(0);
    }
    expect(grip.settle(at += 90)).toBe('turn');
    expect(quatAngleTo(grip.orientation.current!, next)).toBeCloseTo(0);
    expect(grip.settle(at)).toBeUndefined();
    pose = next;
  }
});

it('keeps the calibrated front after interruption and ignores small movements from the resumed pose', () => {
  const grip = new LessonLiveGrip();
  const pose = notationQuaternion("z2 y'");
  grip.reset({ quat: pose, at: 0 });
  grip.interrupt();
  const afterGap = quatMul(yaw(90), pose);
  expect(grip.observe({ quat: afterGap, at: 450 })).toBeUndefined();
  expect(grip.observe({ quat: afterGap, at: 510 })).toBe('resumed');
  const inspection = quatMul(yaw(82), pose);
  expect(grip.observe({ quat: inspection, at: 560 })).toBeUndefined();
  expect(grip.observe({ quat: inspection, at: 620 })).toBeUndefined();
  expect(grip.settle(710)).toBeUndefined();
  expect(quatAngleTo(grip.orientation.current!, pose)).toBeCloseTo(0);

  grip.observe({ quat: pose, at: 750 });
  const next = quatMul(notationQuaternion('z'), pose);
  for (const [index, fraction] of [.25, .5, .75, 1, 1].entries()) {
    grip.observe({ quat: quatSlerp(pose, next, fraction), at: 800 + index * 50 });
  }
  expect(grip.settle(1090)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, next)).toBeCloseTo(0);
});

it('rejects an isolated endpoint without a sampled approach', () => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  grip.observe({ quat: yaw(45), at: 50 });
  grip.observe({ quat: yaw(90), at: 100 });
  expect(grip.settle(450)).toBeUndefined();
  expect(quatAngleTo(grip.orientation.current!, QUAT_IDENTITY)).toBeCloseTo(0);
});

it.each(['x', 'z'] as const)('follows a sampled %s turn when packets stop at its first endpoint', axis => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  for (const [at, degrees] of [[25, 34], [50, 65], [75, 89]]) {
    expect(grip.observe({ quat: tilt(axis, degrees), at })).toBeUndefined();
  }
  expect(grip.settle(214)).toBeUndefined();
  expect(grip.settle(215)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, tilt(axis, 90))).toBeCloseTo(0);
});

it('confirms a fast turn when the two ending packets arrive in one Bluetooth burst', () => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  expect(grip.observe({ quat: yaw(-80), at: 600 })).toBeUndefined();
  expect(grip.observe({ quat: yaw(-90), at: 620 })).toBeUndefined();
  expect(grip.settle(739)).toBeUndefined();
  expect(grip.settle(740)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, yaw(-90))).toBeCloseTo(0);
});

it('detects a y turn while pitch and roll skew the projected front', () => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  const endpoint = quatMul(yaw(90), quatMul(tilt('z', 30), tilt('x', -40)));
  expect(grip.observe({ quat: endpoint, at: 80 })).toBeUndefined();
  expect(grip.observe({ quat: endpoint, at: 140 })).toBeUndefined();
  expect(grip.settle(220)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, yaw(90))).toBeCloseTo(0);
});

it.each([1, -1])('uses measured quarter turns in direction %s to recover from offset without accepting a 45-degree turn', direction => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  let at = 0;
  const hold = (heading: number) => {
    grip.observe({ quat: yaw(direction * heading), at: at += 50 });
    grip.observe({ quat: yaw(direction * heading), at: at += 60 });
    return grip.settle(at += 80);
  };
  expect(hold(100)).toBe('turn');
  expect(hold(201)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, yaw(direction * 180))).toBeCloseTo(0);
  expect(hold(246)).toBeUndefined();
  expect(quatAngleTo(grip.orientation.current!, yaw(direction * 180))).toBeCloseTo(0);
  expect(hold(299)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, yaw(direction * 270))).toBeCloseTo(0);
  expect(hold(351)).toBeUndefined();
  expect(quatAngleTo(grip.orientation.current!, yaw(direction * 270))).toBeCloseTo(0);
  expect(hold(389)).toBe('turn');
  expect(quatAngleTo(grip.orientation.current!, yaw(direction * 360))).toBeCloseTo(0);
});

it('tracks through several rotations without pauses and discards an isolated false jump afterward', () => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  for (let turn = 1; turn <= 12; turn++) {
    expect(grip.observe({ quat: yaw(turn * 22.5), at: turn * 30 })).toBeUndefined();
    expect(quatAngleTo(grip.orientation.current!, QUAT_IDENTITY)).toBeCloseTo(0);
  }
  grip.observe({ quat: yaw(270), at: 420 });
  expect(grip.settle(500)).toBe('turn');
  expect(grip.observe({ quat: yaw(380), at: 510 })).toBeUndefined();
  expect(grip.observe({ quat: yaw(270), at: 550 })).toBeUndefined();
  expect(grip.observe({ quat: yaw(270), at: 600 })).toBeUndefined();
  expect(quatAngleTo(grip.orientation.current!, yaw(270))).toBeCloseTo(0);
});

it('keeps the same yaw grid across repeated inspections and imprecise quarter turns', () => {
  const grip = new LessonLiveGrip();
  grip.reset({ quat: QUAT_IDENTITY, at: 0 });
  let at = 0;
  const hold = (heading: number) => {
    grip.observe({ quat: yaw(heading), at: at += 50 });
    grip.observe({ quat: yaw(heading), at: at += 60 });
    return grip.settle(at += 80);
  };
  let front = 0;
  let measuredFront = front;
  for (const direction of [1, 1, 1, 1, -1, -1, -1, -1]) {
    for (const angle of [15, 30, -45, -55, 25, 45, 55]) {
      expect(hold(measuredFront + direction * angle)).toBeUndefined();
      expect(quatAngleTo(grip.orientation.current!, yaw(front))).toBeCloseTo(0);
    }
    measuredFront = front + direction * 80;
    expect(hold(measuredFront)).toBe('turn');
    front += direction * 90;
    expect(quatAngleTo(grip.orientation.current!, yaw(front))).toBeCloseTo(0);
  }
});
