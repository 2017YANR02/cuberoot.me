// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { QUAT_IDENTITY, SENSOR_BASES, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import ConnectedLesson from '@/app/[lang]/tutorial/lbl/smart-practice/ConnectedLesson';
import { lessonStart, PRACTICE_GRIP, type PracticeCubeMove } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-guide';
import { LessonRotationTracker } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-rotation';

vi.mock('@/components/AlgPlayer/AlgPlayer', () => ({
  default: ({ livePosition, liveOrientation }: {
    livePosition?: { pose: string; turns: string }; liveOrientation?: { current: Quat | null };
  }) => createElement('output', {
    'data-pose': livePosition?.pose, 'data-turns': livePosition?.turns, 'data-follow': !!liveOrientation,
  }),
}));

it('updates stickers in the fixed setup grip and enables gyro following when practice starts', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const tracker = new LessonRotationTracker();
  const moves = { current: null as PracticeCubeMove | null };
  const gyro = { current: null as ((quat: Quat) => void) | null };
  const render = (facelets: string) => act(async () => root.render(createElement(ConnectedLesson, {
    stage: 'daisy', facelets, moves, gyro, rotationTracker: tracker, calibrationRevision: 0, onNext: () => {},
  })));
  const cube = () => host.querySelector('output')?.dataset;
  try {
    await render(SOLVED_3X3);
    await act(async () => {
      tracker.observe(QUAT_IDENTITY, 0, undefined, 'gan-v4');
      for (const at of [100, 120, 140]) tracker.observe(SENSOR_BASES.rotX90, at, undefined, 'gan-v4');
      moves.current!("L'", 150, cubeMove(SOLVED_3X3, "L'"));
    });
    expect(tracker.takeGripUpdate()).toBe('turn');
    expect(cube()).toMatchObject({ pose: PRACTICE_GRIP, turns: "L'", follow: 'false' });

    const preset = lessonStart('daisy', 0);
    await act(async () => {
      let facelets = cubeMove(SOLVED_3X3, "L'");
      for (const [i, move] of ['L', ...preset.deviceAlg.split(' ')].entries()) {
        facelets = cubeMove(facelets, move);
        moves.current!(move, 200 + i * 50, facelets);
      }
    });
    await render(preset.facelets);

    const turned = cubeMove(preset.facelets, 'R');
    await act(async () => moves.current!('R', 2000, turned));
    await render(turned);
    await act(async () => moves.current!("R'", 2050, preset.facelets));
    await render(preset.facelets);

    expect(cube()?.follow).toBe('false');
    const start = host.querySelector<HTMLButtonElement>('button.lbl-smart-action--primary');
    expect(start?.disabled).toBe(false);
    await act(async () => start!.click());
    expect(cube()?.follow).toBe('true');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
