import { expect, it } from 'vitest';
import { playbackTiming, ReviewPlaybackClock } from '@/lib/video-recon/engine/playback-timing';

it('uses irregular source timestamps at quarter speed while analysis keeps its 30 fps cadence', () => {
  const clock = new ReviewPlaybackClock();
  clock.start(2, .25, 100);
  expect(clock.delayUntil(2.02, 100)).toBeCloseTo(80);
  expect(clock.delayUntil(2.075, 180)).toBeCloseTo(220);
  expect(clock.time(116)).toBeCloseTo(2.004);
  expect(playbackTiming(50).frameIntervalMs).toBeCloseTo(1000 / 30);

  const changeAt = 200;
  const cursor = clock.time(changeAt);
  clock.start(cursor, 1, changeAt);
  expect(clock.time(changeAt + 16)).toBeCloseTo(2.041);
  expect(clock.delayUntil(2.075, changeAt + 16)).toBeCloseTo(34);
});

it('samples the installed players at the same video times as the website, including backwards seeks', async () => {
  const { measuredCubeSampler, capturedCubeSampler } = await import('@cuberoot/timer-ui/video/captured-cube-replay');
  const { axisAngle, layerTransition } = await import('@/lib/video-recon/engine/cube-motion');
  const { buildColorTimeline, stateAtFrame } = await import('@/lib/video-recon/engine/cube-colors');
  const { projectedCubeAtFrame } = await import('@/lib/video-recon/engine/projected-cube');
  const initial = stateAtFrame(buildColorTimeline("R U'", []), 0, true)!;
  const turned = stateAtFrame(buildColorTimeline("R U' F", []), 0, true)!;
  const measured = measuredCubeSampler("R U'");
  const rows: import('@/lib/video-recon/engine/projected-cube').ProjectedCubeFrame[] = [];
  for (const [index, frame] of [1200, 1233, 1310].entries()) {
    const rotation: [number, number, number] = [0, index * 0.21, 0.35];
    const angles: [number, number, number] = [0, 0, 24 - index * 8];
    measured.append(frame / 1000, {rotation_vector: rotation, angles, axis: index % 2});
    rows.push({frame, pose: {rotation: axisAngle(rotation), angles, axis: index % 2, state: initial}});
  }
  const expectPose = (actual: ReturnType<typeof measured.sample>, frame: number) => {
    const expected = projectedCubeAtFrame(rows, frame)!;
    expect(actual).toMatchObject({axis: expected.axis, rotation: expected.rotation, state: {moves: expected.state.moves}});
    expected.angles.forEach((angle, i) => expect(actual!.angles[i]).toBeCloseTo(angle, 10));
  };
  const times = [1150, 1200, 1216, 1233, 1291, 1400, 1260];
  for (const frame of times) expectPose(measured.sample(frame), frame);
  rows[2].pose.state = turned;
  const moves = [initial.moves, turned.moves].map(history => [...history]);
  const sample = capturedCubeSampler({moves, views: {}, rows: rows.map(({frame, pose}, i) => ({
    frame, pose: {...pose, state: i === 2 ? 1 : 0},
    phases: i === 0 ? [] : layerTransition(rows[i - 1].pose, pose).phases.map(phase => ({
      ...phase, state: moves.findIndex(history => history.join(' ') === phase.state.moves.join(' ')),
    })),
  }))});
  for (const frame of times) expectPose(sample(frame), frame);
});
