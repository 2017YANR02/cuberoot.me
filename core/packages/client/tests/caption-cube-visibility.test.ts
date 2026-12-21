import { expect, it, vi } from 'vitest';
import { createCaptionCube } from '@/lib/video-tools/caption-cube';
import { prepareCaptions } from '@/lib/video-tools/recon-captions';

const { animate, commit } = vi.hoisted(() => ({ animate: vi.fn(), commit: vi.fn() }));
vi.mock('@cuberoot/puzzle-render-core/replay/mountReplayCube', () => ({
  mountReplayCube: () => ({ setup: vi.fn(), animate, commit, capture: () => ({}), dispose: vi.fn() }),
}));

it('uses the same one-second lead and tail for preview and exported source frames', async () => {
  vi.stubGlobal('document', { createElement: () => ({}) });
  try {
    const captions = prepareCaptions([{ text: 'R U', start: 0, end: 7,
      marks: [{ start: 2.25, end: 2.5 }, { start: 4, end: 4.5 }] }]);
    const cube = await createCaptionCube('', 'R U', captions, 'three', new AbortController().signal);
    const drawImage = vi.fn();
    const ctx = { drawImage } as unknown as CanvasRenderingContext2D;
    for (const [time, visible] of [[1.24, false], [1.25, true], [4.75, true], [5.5, false], [2.25, true]] as const) {
      expect(Boolean(cube.capture(time, 64))).toBe(visible);
      drawImage.mockClear();
      cube.draw(ctx, time, 640, 360);
      expect(drawImage).toHaveBeenCalledTimes(Number(visible));
    }
    cube.dispose();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('animates isolated and simultaneous commits before their source frame, including after seeking', async () => {
  vi.stubGlobal('document', { createElement: () => ({}) });
  try {
    const captions = prepareCaptions([{ text: 'R U F D', start: 0, end: 3,
      marks: [{ start: 1, commit: true }, { start: 1.5, commit: true }, { start: 1.5, commit: true },
        { start: 1.8, end: 2 }] }]);
    const cube = await createCaptionCube('', 'R U F D', captions, 'three', new AbortController().signal);
    for (const [time, move] of [[.955, 'R'], [1.365, 'U'], [1.455, 'F'], [1.9, 'D'], [.955, 'R']] as const) {
      cube.capture(time, 64);
      expect(animate).toHaveBeenLastCalledWith(move, expect.closeTo(.5));
    }
    commit.mockClear();
    cube.capture(1, 64);
    expect(commit).toHaveBeenCalledExactlyOnceWith('R');
    cube.capture(1.5, 64);
    expect(commit.mock.calls).toEqual([['R'], ['U'], ['F']]);
    expect(animate).toHaveBeenLastCalledWith('D', 0);
    cube.dispose();
  } finally {
    vi.unstubAllGlobals();
  }
});
