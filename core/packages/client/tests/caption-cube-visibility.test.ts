import { expect, it, vi } from 'vitest';
import { createCaptionCube } from '@/lib/video-tools/caption-cube';
import { captionAss, editedCaptionCues, initialCaptionStyle, prepareCaptions } from '@/lib/video-tools/recon-captions';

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

it('keeps both passes of a repeated group timed in the cube and ASS after editing', async () => {
  vi.stubGlobal('document', { createElement: () => ({}) });
  try {
    const text = "(R U R' U')2";
    const plain = "R U R' U' R U R' U'";
    const marks = Array.from({ length: 8 }, (_, i) => ({ start: i + .25, end: i + .75 }));
    const edited = editedCaptionCues(text, [{ text: plain, start: 0, end: 8, marks }], 0);
    const captions = prepareCaptions(edited);
    expect(captions[0].turns.map(t => [t.from, t.to])).toEqual(marks.map(m => [m.start, m.end]));
    expect(editedCaptionCues(plain, edited, 0)[0].marks).toEqual(marks);
    const cube = await createCaptionCube('', text, captions, 'three', new AbortController().signal);
    cube.capture(7.5, 64);
    expect(animate).toHaveBeenLastCalledWith("U'", .5);
    cube.dispose();
    const ass = captionAss(captions, initialCaptionStyle, 'Test', 1920, 1080);
    expect(ass.split('\n').filter(line => line.startsWith('Dialogue: 1') && line.includes('\\1c'))).toHaveLength(8);
  } finally {
    vi.unstubAllGlobals();
  }
});
